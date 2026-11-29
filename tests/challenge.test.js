// "Monte você e eu confiro": the full layout passes, no wires fails, a missing or swapped wire is pointed out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareBench } from '../src/catalog/challenge.js';
import { PROJECTS, projectBoards } from '../src/catalog/projects.js';
import { buildLayout, splitRef } from '../src/catalog/layout.js';

const bench = (L, wires = L.wires) => ({
  parts: L.parts.map((p) => ({ uid: p.id, type: p.type, board: p.holes || null })),
  wires: wires.map((w) => ({ a: splitRef(w.a), b: splitRef(w.b) })),
});

for (const p of PROJECTS) for (const b of projectBoards(p)) {
  test(`desafio: ${p.id} / ${b}`, () => {
    const L = buildLayout(p, b);
    const full = bench(L);
    const r = compareBench(L, full.parts, full.wires);
    assert.equal(r.done, true, JSON.stringify([r.missing.slice(0, 2), r.wrong.slice(0, 2)]));
    const none = bench(L, []);
    const r0 = compareBench(L, none.parts, none.wires);
    assert.equal(r0.done, false);
    assert.ok(r0.missing.length > 0);
    // drop one signal wire: exactly that connection is reported missing
    const i = L.wires.findIndex((w) => w.kind === 'signal');
    if (i >= 0) {
      const one = bench(L, L.wires.filter((_, k) => k !== i));
      const r1 = compareBench(L, one.parts, one.wires);
      assert.equal(r1.done, false);
      assert.ok(r1.missing.length >= 1);
      for (const m of r1.missing) assert.match(m.text, /^Ligar: /);
    }
  });
}

test('fio no pino errado: aponta o que falta e o que está misturado', () => {
  const L = buildLayout(PROJECTS.find((q) => q.id === 'semaforo'), 'uno');
  const sig = L.wires.filter((w) => w.kind === 'signal' && w.a.startsWith('mcu.'));
  assert.ok(sig.length >= 2);
  // swap: first signal wire goes to the second wire's breadboard hole too
  const wires = L.wires.map((w) => (w === sig[0] ? { ...w, b: sig[1].b } : w));
  const { parts, wires: ww } = bench(L, wires);
  const r = compareBench(L, parts, ww);
  assert.equal(r.done, false);
  assert.ok(r.missing.length >= 1);
  assert.ok(r.wrong.length >= 1, 'two LED signals joined should be flagged');
  assert.match(r.wrong[0].text, /não deveriam/);
});

test('ligações que a peça já faz no furo não contam; peça fora do lugar aparece', () => {
  const L = buildLayout(PROJECTS.find((q) => q.id === 'pisca'), 'uno');
  const { parts } = bench(L, []);
  const r0 = compareBench(L, parts, []);
  assert.equal(r0.okCount, 0);
  // LED moved out of its holes: the LED/resistor connection is now reported
  const moved = parts.map((p) => (p.type === 'led' ? { ...p, board: { A: 'a40', K: 'a41' } } : p));
  const { wires } = bench(L);
  const r = compareBench(L, moved, wires);
  assert.equal(r.done, false);
  assert.ok(r.missing.some((m) => /fora do lugar/.test(m.text)));
});
