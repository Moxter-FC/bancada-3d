// "Montagem em etapas" (like a LEGO manual): the assembly steps turned into pages, each adding one thing to the bench.
// Pure (testable in Node). Page 0 = board + breadboard; one page per part / wire; last page = "pronto, agora programe".
export function buildStages(L) {
  const stages = [];
  const prep = L.steps.filter((s) => s.phase === 'Preparação');
  stages.push({ phase: 'Preparação', text: prep.map((s) => s.text).join(' '), parts: ['bb', 'mcu'], wires: [], step: 0 });
  L.steps.forEach((s, i) => {
    if (s.part) stages.push({ phase: s.phase, text: s.text, parts: [s.part], wires: [], step: i });
    else if (s.wire) stages.push({ phase: s.phase, text: s.text, parts: [], wires: [L.wires.indexOf(s.wire)], step: i });
  });
  const last = L.steps[L.steps.length - 1];
  stages.push({ phase: 'Pronto!', text: 'Montagem completa. ' + last.text, parts: [], wires: [], step: L.steps.length - 1, final: true });
  return stages;
}

// what is on the bench at page k: { parts: Set(ids), wires: Set(indexes), newParts, newWires }
export function stageView(stages, k) {
  const parts = new Set(), wires = new Set();
  for (let i = 0; i <= k; i++) { stages[i].parts.forEach((p) => parts.add(p)); stages[i].wires.forEach((w) => wires.add(w)); }
  return { parts, wires, newParts: stages[k].parts, newWires: stages[k].wires };
}
