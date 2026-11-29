// Verifies every project's physical layout closes exactly the intended circuit, on every board.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS, projectBoards } from '../src/catalog/projects.js';
import { buildLayout, splitRef } from '../src/catalog/layout.js';
import { holeNode, parseHole } from '../src/catalog/bbgeom.js';
import { PARTS_META } from '../src/catalog/parts-meta.js';
import { BOARDS, allocatePins } from '../src/catalog/boards.js';
import { matchProjects } from '../src/catalog/match.js';

class UF {
  constructor() { this.p = new Map(); }
  find(x) { if (!this.p.has(x)) this.p.set(x, x); let r = x; while (this.p.get(r) !== r) r = this.p.get(r); this.p.set(x, r); return r; }
  union(a, b) { this.p.set(this.find(a), this.find(b)); }
}

function nodeOf(L, ref) {
  const [pid, pin] = splitRef(ref);
  if (pid === 'bb') return holeNode(pin);
  return ref;
}

function checkLayout(project, boardId) {
  const L = buildLayout(project, boardId);
  const uf = new UF();
  const types = Object.fromEntries(L.parts.map((p) => [p.id, p.type]));
  const occupied = new Map();
  // part pins exist + internal nets
  for (const p of L.parts) {
    const meta = PARTS_META[p.type];
    assert.ok(meta, `peça desconhecida ${p.type}`);
    for (const g of meta.nets || []) for (let i = 1; i < g.length; i++) uf.union(`${p.id}.${g[0]}`, `${p.id}.${g[i]}`);
    if (p.holes) {
      for (const [pin, hole] of Object.entries(p.holes)) {
        assert.ok(meta.pins.includes(pin), `${p.type} não tem pino ${pin}`);
        assert.ok(parseHole(hole), `furo inválido ${hole}`);
        assert.ok(!occupied.has(hole), `${project.id}/${boardId}: furo ${hole} usado por ${occupied.get(hole)} e ${p.id}`);
        occupied.set(hole, p.id);
        uf.union(`${p.id}.${pin}`, holeNode(hole));
      }
    }
  }
  const usedPins = new Map();
  for (const w of L.wires) {
    for (const ref of [w.a, w.b]) {
      const [pid, pin] = splitRef(ref);
      if (pid === 'bb') {
        assert.ok(parseHole(pin), `furo inválido ${pin}`);
        assert.ok(!occupied.has(pin), `${project.id}/${boardId}: fio em furo ocupado ${pin} (${occupied.get(pin)})`);
        occupied.set(pin, 'fio');
      } else {
        const meta = PARTS_META[types[pid]];
        assert.ok(meta, `${project.id}: referência a peça inexistente ${pid}`);
        assert.ok(meta.pins.includes(pin), `${project.id}: ${types[pid]} não tem pino ${pin}`);
        if (!(meta.multi || []).includes(pin)) {
          assert.ok(!usedPins.has(ref), `${project.id}/${boardId}: pino ${ref} recebe dois fios`);
          usedPins.set(ref, true);
        }
      }
    }
    uf.union(nodeOf(L, w.a), nodeOf(L, w.b));
  }
  // every expected connection is made
  const exp = new UF();
  for (const [a, b] of L.expected) {
    assert.equal(uf.find(a), uf.find(b), `${project.id}/${boardId}: ${a} deveria ligar em ${b}`);
    exp.union(a, b);
  }
  // no shorts between different intended nets
  const pinsInPlay = [...new Set(L.expected.flat())];
  for (let i = 0; i < pinsInPlay.length; i++) for (let j = i + 1; j < pinsInPlay.length; j++) {
    const a = pinsInPlay[i], b = pinsInPlay[j];
    if (exp.find(a) !== exp.find(b)) assert.notEqual(uf.find(a), uf.find(b), `${project.id}/${boardId}: curto entre ${a} e ${b}`);
  }
  // pin allocation sanity
  const B = BOARDS[boardId];
  for (const pin of Object.values(L.pinMap)) {
    if (boardId === 'esp32') assert.ok(!['D0', 'D1', 'D2', 'D3', 'D5', 'D12', 'D15', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11'].includes(pin), `ESP32 pino proibido ${pin}`);
    else assert.ok(!['D0', 'D1'].includes(pin), `pino serial ${pin}`);
  }
  return L;
}

for (const p of PROJECTS) {
  for (const b of projectBoards(p)) {
    test(`${p.id} em ${b}`, () => {
      const L = checkLayout(p, b);
      const code = p.code(Object.fromEntries(Object.entries(L.pinMap).map(([k, v]) => [k, BOARDS[b].code(v)])), { ...BOARDS[b], esp: !!BOARDS[b].esp });
      assert.ok(!code.includes('undefined'), `${p.id}/${b}: código com pino indefinido`);
      assert.ok(L.steps.length > 3);
    });
  }
}

test('ESP32: analógico só em ADC1, botões fora dos pinos só-entrada', () => {
  const m = allocatePins('esp32', [{ sig: 'A', role: 'ain' }, { sig: 'B', role: 'in' }, { sig: 'C', role: 'pwm' }]);
  assert.ok(['D34', 'D35', 'VP', 'VN', 'D32', 'D33'].includes(m.A));
  assert.ok(!['D34', 'D35', 'VP', 'VN'].includes(m.B));
});

test('Uno: com servo, PWM evita D9/D10', () => {
  const m = allocatePins('uno', [{ sig: 'S', role: 'servo' }, { sig: 'L1', role: 'pwm' }, { sig: 'L2', role: 'pwm' }, { sig: 'L3', role: 'pwm' }, { sig: 'L4', role: 'pwm' }], { servo: true });
  assert.equal(m.S, 'D9');
  for (const k of ['L1', 'L2', 'L3', 'L4']) assert.ok(!['D9', 'D10'].includes(m[k]));
});

test('matcher: com Uno + LED + resistor + protoboard dá para piscar', () => {
  const r = matchProjects({ uno: 1, led: 3, resistor: 10, breadboard: 1 });
  const pisca = r.find((x) => x.project.id === 'pisca');
  const sem = r.find((x) => x.project.id === 'semaforo');
  assert.equal(pisca.ready, true);
  assert.equal(sem.ready, true);
  const wifi = r.find((x) => x.project.id === 'led_wifi');
  assert.equal(wifi.ready, false);
  assert.equal(wifi.missing[0].id, 'esp32');
});
