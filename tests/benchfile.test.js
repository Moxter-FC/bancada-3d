// Saved free-mode benches: validation must reject foreign files and drop broken pieces instead of crashing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateBench } from '../src/catalog/benchfile.js';

const TYPES = new Set(['breadboard', 'uno', 'led']);
const PINS = { breadboard: ['a1', 'j10'], uno: ['D2', 'GND'], led: ['A', 'K'] };
const pinsOf = (t) => PINS[t];
const base = () => ({
  app: 'bancada-3d', v: 1,
  parts: [
    { uid: 'led_2', type: 'led', opts: { color: 'red' }, on: 'bb', p: [0, 0.8, 0], ry: 0 },
    { uid: 'bb', type: 'breadboard', p: [0, 0, 0], ry: 0 },
    { uid: 'uno_1', type: 'uno', p: [-12, 0, 0], ry: 1.57 },
  ],
  wires: [{ a: ['uno_1', 'D2'], b: ['bb', 'a1'], color: 'orange', bow: 0.1 }],
});

test('valid bench passes and puts breadboards before plugged parts', () => {
  const b = validateBench(base(), TYPES, pinsOf);
  assert.equal(b.parts.length, 3);
  assert.equal(b.wires.length, 1);
  assert.ok(b.parts.findIndex((p) => p.uid === 'bb') < b.parts.findIndex((p) => p.uid === 'led_2'));
});

test('foreign or wrong-version files are rejected with a message', () => {
  assert.throws(() => validateBench(null, TYPES), /inválido/);
  assert.throws(() => validateBench({ app: 'outro', v: 1, parts: [], wires: [] }, TYPES), /não é uma bancada/);
  assert.throws(() => validateBench({ ...base(), v: 99 }, TYPES), /Versão/);
  assert.throws(() => validateBench({ app: 'bancada-3d', v: 1 }, TYPES), /incompleto/);
});

test('unknown parts, bad positions and dangling wires are dropped', () => {
  const o = base();
  o.parts.push({ uid: 'x_1', type: 'foguete', p: [0, 0, 0] });
  o.parts.push({ uid: 'led_9', type: 'led', p: [0, 'a', 0] });
  o.parts.push({ uid: 'led_2', type: 'led', p: [1, 0, 1] }); // duplicate uid
  o.wires.push({ a: ['x_1', 'A'], b: ['bb', 'a1'] });
  o.wires.push({ a: ['uno_1', 'D99'], b: ['bb', 'a1'] });
  o.wires.push({ a: ['bb', 'a1'], b: ['bb', 'a1'] });
  const b = validateBench(o, TYPES, pinsOf);
  assert.equal(b.parts.length, 3);
  assert.deepEqual(b.skipped.sort(), ['foguete', 'led', 'led']);
  assert.equal(b.wires.length, 1);
});

test('a part plugged into a missing breadboard becomes loose', () => {
  const o = base();
  o.parts = o.parts.filter((p) => p.uid !== 'bb');
  const b = validateBench(o, TYPES, pinsOf);
  assert.equal(b.parts.find((p) => p.uid === 'led_2').on, undefined);
});
