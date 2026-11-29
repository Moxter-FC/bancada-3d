import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY, markTerms } from '../src/catalog/glossary.js';
import { PROJECTS, projectBoards } from '../src/catalog/projects.js';
import { buildLayout } from '../src/catalog/layout.js';

const strip = (h) => h.replace(/<span class="gl"[^>]*>([^<]*)<\/span>/g, '$1');

test('glossário: todo termo tem definição curta', () => {
  for (const g of GLOSSARY) { assert.ok(g.def.length > 20 && g.def.length < 200, g.term); assert.ok(g.match.length, g.term); }
});

test('marcar termos não altera o texto e marca cada termo uma vez só', () => {
  const seen = new Set();
  for (const p of PROJECTS) for (const b of projectBoards(p)) for (const s of buildLayout(p, b).steps) {
    const esc = s.text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const out = markTerms(esc, new Set());
    assert.equal(strip(out), esc);
  }
  const once = markTerms('GND aqui e GND ali', seen);
  assert.equal((once.match(/class="gl"/g) || []).length, 1);
  assert.match(markTerms('Resistor de 220 Ω', new Set()), /data-g/);
  assert.doesNotMatch(markTerms('agnd', new Set()), /data-g/); // only whole words
});

test('o passo a passo do pisca-pisca tem termos do glossário', () => {
  const seen = new Set();
  const all = buildLayout(PROJECTS.find((p) => p.id === 'pisca'), 'uno').steps.map((s) => markTerms(s.text, seen)).join(' ');
  assert.ok(seen.size >= 5, `só ${seen.size}`);
  assert.match(all, /data-g/);
});
