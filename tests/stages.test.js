import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildStages, stageView } from '../src/catalog/stages.js';
import { buildLayout } from '../src/catalog/layout.js';
import { PROJECTS, projectBoards } from '../src/catalog/projects.js';

test('etapas: cada peça e cada fio aparecem exatamente uma vez, e a última etapa mostra tudo', () => {
  for (const p of PROJECTS) for (const b of projectBoards(p)) {
    const L = buildLayout(p, b);
    const S = buildStages(L);
    const parts = S.flatMap((s) => s.parts), wires = S.flatMap((s) => s.wires);
    assert.deepEqual([...parts].sort(), L.parts.map((q) => q.id).sort(), `${p.id}/${b} peças`);
    assert.deepEqual([...wires].sort((x, y) => x - y), L.wires.map((_, i) => i), `${p.id}/${b} fios`);
    const all = stageView(S, S.length - 1);
    assert.equal(all.parts.size, L.parts.length);
    assert.equal(all.wires.size, L.wires.length);
    assert.ok(S[S.length - 1].final);
    // a wire never shows up before the parts it plugs into
    S.forEach((s, k) => {
      const v = stageView(S, k);
      for (const wi of s.wires) for (const ref of [L.wires[wi].a, L.wires[wi].b]) {
        const pid = ref.slice(0, ref.indexOf('.'));
        assert.ok(v.parts.has(pid), `${p.id}/${b}: fio da etapa ${k} liga em ${pid}, que ainda não apareceu`);
      }
    });
  }
});

test('pisca-pisca: placa e protoboard primeiro, depois um item por página', () => {
  const S = buildStages(buildLayout(PROJECTS.find((p) => p.id === 'pisca'), 'uno'));
  assert.deepEqual(S[0].parts, ['bb', 'mcu']);
  assert.ok(S.slice(1, -1).every((s) => s.parts.length + s.wires.length === 1));
});
