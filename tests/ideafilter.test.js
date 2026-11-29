import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterIdeas, projectThemes, THEMES, fold, hasFilters } from '../src/catalog/ideafilter.js';
import { PROJECTS } from '../src/catalog/projects.js';

const M = PROJECTS.map((project) => ({ project }));
const ids = (f) => filterIdeas(M, f).map((m) => m.project.id);

test('todo projeto tem pelo menos um tema', () => {
  for (const p of PROJECTS) assert.ok(projectThemes(p).length, p.id);
});

test('todo tema tem projetos', () => {
  for (const t of THEMES) assert.ok(ids({ theme: t.id }).length > 0, t.id);
});

test('busca ignora acentos e maiúsculas', () => {
  assert.equal(fold('Termômetro LCD'), 'termometro lcd');
  assert.deepEqual(ids({ q: 'termometro' }), ids({ q: 'TERMÔMETRO' }));
  assert.ok(ids({ q: 'termometro' }).length > 0);
});

test('busca pelo nome da peça', () => {
  const r = ids({ q: 'servo' });
  for (const id of r) assert.ok(JSON.stringify(PROJECTS.find((p) => p.id === id).blocks).includes('servo') || /servo/i.test(JSON.stringify(PROJECTS.find((p) => p.id === id))), id);
  assert.ok(r.includes('servo_pot'));
});

test('várias palavras: todas precisam bater', () => {
  const both = ids({ q: 'led botão' });
  assert.ok(both.length > 0);
  for (const id of both) assert.ok(ids({ q: 'led' }).includes(id) && ids({ q: 'botão' }).includes(id));
});

test('filtros combinam', () => {
  const r = filterIdeas(M, { theme: 'wifi', level: 1 });
  for (const m of r) assert.equal(m.project.level, 1);
  assert.ok(ids({ theme: 'jogos' }).includes('genius'));
  assert.ok(ids({ theme: 'wifi' }).every((id) => ids({ q: 'esp32' }).includes(id)));
  assert.deepEqual(ids({ q: 'xyzabc' }), []);
});

test('hasFilters', () => {
  assert.equal(hasFilters({ q: '  ' }), false);
  assert.equal(hasFilters({ level: 2 }), true);
});
