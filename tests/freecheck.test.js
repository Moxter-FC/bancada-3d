// Free-mode live check: no false alarms on any verified project layout, and the classic beginner mistakes are caught.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkBench } from '../src/catalog/freecheck.js';
import { troubleshoot } from '../src/catalog/troubleshoot.js';
import { PROJECTS, projectBoards, projectLibs } from '../src/catalog/projects.js';
import { buildLayout, splitRef } from '../src/catalog/layout.js';
import { BOARDS } from '../src/catalog/boards.js';

function benchFromLayout(L) {
  const parts = L.parts.map((p) => ({ uid: p.id, type: p.type, board: p.holes || null }));
  const wires = L.wires.map((w) => ({ a: splitRef(w.a), b: splitRef(w.b) }));
  return { parts, wires };
}

for (const p of PROJECTS) for (const b of projectBoards(p)) {
  test(`sem alarme falso: ${p.id} / ${b}`, () => {
    const L = buildLayout(p, b);
    const { parts, wires } = benchFromLayout(L);
    assert.deepEqual(checkBench(parts, wires).map((i) => i.msg), []);
  });
}

const W = (a, b) => ({ a: a.split('.'), b: b.split('.') });

test('curto 5V-GND', () => {
  const r = checkBench([{ uid: 'u', type: 'uno' }, { uid: 'bb', type: 'breadboard' }], [W('u.5V', 'bb.t+1'), W('u.GND', 'bb.t+5')]);
  assert.equal(r[0].level, 'erro'); assert.match(r[0].msg, /Curto/);
});

test('LED sem resistor e LED invertido', () => {
  const parts = [{ uid: 'u', type: 'uno' }, { uid: 'bb', type: 'breadboard' }, { uid: 'l', type: 'led', board: { A: 'a10', K: 'a11' } }];
  let r = checkBench(parts, [W('u.D2', 'bb.c10'), W('u.GND', 'bb.c11')]);
  assert.ok(r.some((i) => /sem resistor/.test(i.msg)));
  r = checkBench(parts, [W('u.GND', 'bb.c10'), W('u.D2', 'bb.c11')]);
  assert.ok(r.some((i) => /invertido/.test(i.msg)));
  // with a resistor in series: no LED warning
  parts.push({ uid: 'r', type: 'resistor', board: { 1: 'd11', 2: 'g11' } });
  r = checkBench(parts, [W('u.D2', 'bb.c10'), W('u.GND', 'bb.j11')]);
  assert.deepEqual(r, []);
});

test('pernas na mesma coluna', () => {
  const r = checkBench([{ uid: 'bb', type: 'breadboard' }, { uid: 'l', type: 'led', board: { A: 'a10', K: 'b10' } }], []);
  assert.match(r[0].msg, /mesma fileira/);
});

test('módulo sem alimentação, invertido e 5V no ESP32', () => {
  const base = [{ uid: 'e', type: 'esp32' }, { uid: 's', type: 'servo' }];
  assert.match(checkBench(base, [W('e.D13', 's.SIG')])[0].msg, /sem alimentação/);
  assert.match(checkBench(base, [W('e.D13', 's.SIG'), W('e.GND', 's.VCC'), W('e.VIN', 's.GND')]).map((i) => i.msg).join(), /ao contrário/);
  assert.match(checkBench(base, [W('e.VIN', 'e.D13')])[0].msg, /ESP32/);
});

test('ECHO do HC-SR04 direto no ESP32 (sem divisor)', () => {
  const parts = [{ uid: 'e', type: 'esp32' }, { uid: 'h', type: 'hcsr04' }];
  const base = [W('e.VIN', 'h.VCC'), W('e.GND', 'h.GND'), W('e.D5', 'h.Trig')];
  assert.match(checkBench(parts, [...base, W('e.D18', 'h.Echo')]).map((i) => i.msg).join(), /divisor/);
  // no Uno the 5 V echo is fine
  assert.deepEqual(checkBench([{ uid: 'u', type: 'uno' }, { uid: 'h', type: 'hcsr04' }], [W('u.5V', 'h.VCC'), W('u.GND', 'h.GND'), W('u.D5', 'h.Trig'), W('u.D6', 'h.Echo')]), []);
});

test('montagens do ESP32 com HC-SR04 trazem o divisor 1k + 2k', () => {
  for (const p of PROJECTS.filter((q) => projectBoards(q).includes('esp32') && JSON.stringify(q.blocks).includes('hcsr04'))) {
    const ohms = buildLayout(p, 'esp32').parts.filter((x) => x.divider).map((x) => x.opts.ohms).sort();
    assert.deepEqual(ohms, [1000, 2000], p.id);
    assert.equal(buildLayout(p, 'uno').parts.filter((x) => x.divider).length, 0, p.id);
  }
});

test('motor direto no pino', () => {
  assert.match(checkBench([{ uid: 'u', type: 'uno' }, { uid: 'm', type: 'dc_motor' }], [W('u.D9', 'm.+'), W('u.GND', 'm.-')])[0].msg, /ponte H/);
});

test('"Não funcionou?" cobre todas as peças de todo projeto', () => {
  for (const p of PROJECTS) {
    const b = projectBoards(p)[0];
    const L = buildLayout(p, b);
    const B = BOARDS[b];
    const pins = Object.fromEntries(Object.entries(L.pinMap).map(([k, v]) => [k, B.code(v)]));
    const code = p.code(pins, { ...B, esp: !!B.esp });
    const g = troubleshoot(p, L, b, code, projectLibs(p, { ...B, esp: !!B.esp }));
    const items = g.flatMap((x) => x.items);
    assert.ok(g[0].title === 'Nas peças deste projeto', p.id);
    for (const it of items) if (it.part) assert.ok(L.parts.some((q) => q.id === it.part), `${p.id}: peça ${it.part}`);
    const kinds = new Set(p.blocks.map((bl) => bl.type === 'module' ? bl.part : bl.type));
    assert.ok(items.length >= kinds.size, p.id);
  }
});

test('ESP32 com HC-SR04 pede 2 resistores a mais; no Uno não', async () => {
  const { projectNeeds } = await import('../src/catalog/layout.js');
  const { matchProjects } = await import('../src/catalog/match.js');
  const p = PROJECTS.find((q) => q.id === 'trena');
  assert.equal((projectNeeds(p, 'esp32').resistor || 0) - (projectNeeds(p, 'uno').resistor || 0), 2);
  const inv = { esp32: 1, breadboard: 1, hcsr04: 1, oled: 1 };
  const m = matchProjects(inv).find((x) => x.project.id === 'trena');
  assert.equal(m.ready, false); assert.ok(m.missing.some((x) => x.id === 'resistor' && x.n === 2));
  assert.equal(matchProjects({ ...inv, resistor: 2 }).find((x) => x.project.id === 'trena').ready, true);
});

test('tela I2C: SDA/SCL no pino errado e trocados', () => {
  const parts = [{ uid: 'u', type: 'uno' }, { uid: 'o', type: 'oled' }];
  const pw = [W('u.5V', 'o.VCC'), W('u.GND', 'o.GND')];
  assert.deepEqual(checkBench(parts, [...pw, W('u.A4', 'o.SDA'), W('u.A5', 'o.SCL')]), []);
  assert.deepEqual(checkBench(parts, [...pw, W('u.SDA', 'o.SDA'), W('u.SCL', 'o.SCL')]), []);
  assert.match(checkBench(parts, [...pw, W('u.A5', 'o.SDA'), W('u.A4', 'o.SCL')]).map((i) => i.msg).join(), /trocados/);
  assert.match(checkBench(parts, [...pw, W('u.D2', 'o.SDA'), W('u.A5', 'o.SCL')]).map((i) => i.msg).join(), /só conversa pelo pino A4/);
  const esp = [{ uid: 'e', type: 'esp32' }, { uid: 'o', type: 'oled' }];
  assert.match(checkBench(esp, [W('e.3V3', 'o.VCC'), W('e.GND', 'o.GND'), W('e.D4', 'o.SDA'), W('e.D22', 'o.SCL')]).map((i) => i.msg).join(), /D21/);
});

test('potenciômetro com o sinal numa perna da ponta', () => {
  const parts = [{ uid: 'u', type: 'uno' }, { uid: 'p', type: 'pot' }];
  assert.deepEqual(checkBench(parts, [W('u.5V', 'p.1'), W('u.GND', 'p.2'), W('u.A0', 'p.W')]), []);
  assert.match(checkBench(parts, [W('u.5V', 'p.W'), W('u.GND', 'p.2'), W('u.A0', 'p.1')]).map((i) => i.msg).join(), /perna do meio/);
});

test('botão ligado no 5V em vez do GND', () => {
  const parts = [{ uid: 'u', type: 'uno' }, { uid: 'bt', type: 'button' }];
  assert.deepEqual(checkBench(parts, [W('u.D2', 'bt.1a'), W('u.GND', 'bt.2b')]), []);
  assert.match(checkBench(parts, [W('u.D2', 'bt.1a'), W('u.5V', 'bt.2b')]).map((i) => i.msg).join(), /INPUT_PULLUP/);
});

test('sensor analógico num pino que não lê analógico', () => {
  const pot = [{ uid: 'u', type: 'uno' }, { uid: 'p', type: 'pot' }];
  assert.match(checkBench(pot, [W('u.5V', 'p.1'), W('u.GND', 'p.2'), W('u.D7', 'p.W')]).map((i) => i.msg).join(), /A0 a A5/);
  const soil = [{ uid: 'e', type: 'esp32' }, { uid: 's', type: 'soil' }];
  assert.deepEqual(checkBench(soil, [W('e.3V3', 's.VCC'), W('e.GND', 's.GND'), W('e.D34', 's.AOUT')]), []);
  assert.match(checkBench(soil, [W('e.3V3', 's.VCC'), W('e.GND', 's.GND'), W('e.D18', 's.AOUT')]).map((i) => i.msg).join(), /D32 a D35/);
});
