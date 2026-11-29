import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRAIL, trailProgress, nextAfter, trailIndex } from '../src/catalog/trail.js';
import { PROJECTS, projectBoards } from '../src/catalog/projects.js';

test('trilha tem 12 projetos que existem, sem repetir, e todos rodam no Uno', () => {
  assert.equal(TRAIL.length, 12);
  assert.equal(new Set(TRAIL.map((t) => t.id)).size, 12);
  for (const t of TRAIL) {
    const p = PROJECTS.find((x) => x.id === t.id);
    assert.ok(p, t.id);
    assert.ok(projectBoards(p).includes('uno'), t.id);
    assert.ok(t.lesson.length > 10, t.id);
  }
});

test('trilha começa fácil e o nível nunca pula de 1 para 3', () => {
  const lv = TRAIL.map((t) => PROJECTS.find((x) => x.id === t.id).level);
  assert.equal(lv[0], 1);
  for (let i = 1; i < lv.length; i++) assert.ok(lv[i] - lv[i - 1] <= 1, `${TRAIL[i].id}: ${lv[i - 1]} -> ${lv[i]}`);
});

test('progresso e próximo passo', () => {
  let p = trailProgress([]);
  assert.equal(p.doneCount, 0); assert.equal(p.next.id, 'pisca'); assert.equal(p.finished, false);
  p = trailProgress(['pisca', 'semaforo', 'outro_projeto']);
  assert.equal(p.doneCount, 2); assert.equal(p.next.id, 'morse');
  p = trailProgress(TRAIL.map((t) => t.id));
  assert.equal(p.finished, true); assert.equal(p.next, null);
});

test('nextAfter pula os já feitos e volta para o começo', () => {
  assert.equal(nextAfter('pisca', []).id, 'semaforo');
  assert.equal(nextAfter('pisca', ['semaforo']).id, 'morse');
  assert.equal(nextAfter('genius', []).id, 'pisca');
  assert.equal(nextAfter('genius', TRAIL.map((t) => t.id).filter((id) => id !== 'genius')), null);
  assert.equal(trailIndex('morse'), 3); assert.equal(trailIndex('trena'), 0);
});
