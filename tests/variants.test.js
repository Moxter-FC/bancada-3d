import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectVariants, variantShortage, VARIANTS } from '../src/catalog/variants.js';
import { matchProjects } from '../src/catalog/match.js';
import { projectNeeds } from '../src/catalog/layout.js';
import { PROJECTS, projectBoards } from '../src/catalog/projects.js';

test('variantes batem com a contagem total de peças', () => {
  for (const p of PROJECTS) for (const b of projectBoards(p)) {
    const v = projectVariants(p, b), n = projectNeeds(p, b);
    for (const id of Object.keys(VARIANTS)) {
      const sum = Object.values(v[id]).reduce((a, x) => a + x, 0);
      assert.equal(sum, n[id] || 0, `${p.id}/${b}/${id}`);
    }
  }
});

test('peças sem detalhe valem como coringa', () => {
  assert.deepEqual(variantShortage({ red: 1, green: 1 }, {}, 2), []);
  assert.deepEqual(variantShortage({ red: 1, green: 1 }, { red: 2 }, 2), [{ variant: 'green', n: 1 }]);
  assert.deepEqual(variantShortage({ red: 1, green: 1 }, { red: 2 }, 3), []);
  assert.deepEqual(variantShortage({ '10000': 1 }, { '220': 5 }, 5), [{ variant: '10000', n: 1 }]);
});

test('semáforo: só LEDs vermelhos não basta quando a pessoa detalhou as cores', () => {
  const inv = { uno: 1, breadboard: 1, led: 3, resistor: 3 };
  const sem = (d) => matchProjects(inv, PROJECTS, d).find((m) => m.project.id === 'semaforo');
  assert.equal(sem({}).ready, true);
  const r = sem({ led: { red: 3 } });
  assert.equal(r.ready, false);
  assert.deepEqual(r.missing.filter((m) => m.variant).map((m) => m.variant).sort(), ['green', 'yellow']);
  assert.equal(sem({ led: { red: 1, yellow: 1, green: 1 } }).ready, true);
});

test('buzzer ativo não serve para os projetos com tone()', () => {
  const inv = { uno: 1, breadboard: 1, buzzer: 1, button: 4, led: 5, resistor: 10 };
  const sir = (d) => matchProjects(inv, PROJECTS, d).find((m) => m.project.id === 'sirene');
  assert.equal(sir({ buzzer: { active: 1 } }).ready, false);
  assert.equal(sir({ buzzer: { passive: 1 } }).ready, sir({}).ready);
});

test('pisca-pisca aceita LED de qualquer cor; projeto com cores misturadas confere a cor', () => {
  const inv = { uno: 1, breadboard: 1, led: 1, resistor: 1 };
  const m = (id, d) => matchProjects(inv, PROJECTS, d).find((x) => x.project.id === id);
  assert.equal(m('pisca', { led: { blue: 1 } }).ready, true);
  assert.equal(m('pisca', { led: { white: 1 }, resistor: { '220': 1 } }).ready, true);
  assert.equal(m('pisca', { resistor: { '10000': 1 } }).ready, false); // resistor value still matters
  assert.deepEqual(variantShortage({ '*': 2 }, { red: 1, '220': 0 }, 2), []);
  assert.deepEqual(variantShortage({ red: 1, '*': 1 }, { red: 2 }, 2), []);
  assert.deepEqual(variantShortage({ red: 2, '*': 1 }, { red: 1, green: 2 }, 3), [{ variant: 'red', n: 1 }]);
});
