// Nothing on the breadboard may sit on top of a jumper plug or another part (it would not fit on a real board).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findClashes } from '../src/catalog/clearance.js';
import { buildLayout } from '../src/catalog/layout.js';
import { PROJECTS, projectBoards } from '../src/catalog/projects.js';

for (const p of PROJECTS) for (const b of projectBoards(p)) {
  test(`sem peças encostando: ${p.id} / ${b}`, () => {
    assert.deepEqual(findClashes(buildLayout(p, b)).map((c) => c.text), []);
  });
}

test('o verificador pega o caso do LED com o fio no furo vizinho', () => {
  const L = {
    parts: [{ id: 'led1', type: 'led', label: 'LED', holes: { A: 'b9', K: 'b10' } }],
    wires: [{ a: 'bb.a10', b: 'bb.t-5', color: 'black' }],
  };
  assert.equal(findClashes(L).length, 1);
  L.wires[0].a = 'bb.d10';
  assert.equal(findClashes(L).length, 0);
});

test('buzzer cobre os furos em volta dele', () => {
  const L = { parts: [{ id: 'bz', type: 'buzzer', holes: { '+': 'h9', '-': 'h12' } }], wires: [{ a: 'bb.j9', b: 'mcu.D8', color: 'green' }] };
  assert.equal(findClashes(L).length, 1);
});
