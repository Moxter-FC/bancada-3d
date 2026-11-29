// "Monte você e eu confiro": compare the wires the user placed with what the project needs. Pure (testable in Node).
// The bench keeps the layout's part ids as uids (mcu, bb, led1, r2…), so refs map directly.
import { buildNets } from './freecheck.js';
import { refLabel, splitRef } from './layout.js';
import { PARTS_META } from './parts-meta.js';

const PIN_PT = {
  led: { A: 'perna + (comprida)', K: 'perna − (curta)' },
  resistor: { 1: 'ponta 1', 2: 'ponta 2' },
  ldr: { 1: 'perna 1', 2: 'perna 2' },
  pot: { 1: 'perna da ponta (+)', 2: 'perna da ponta (−)', W: 'perna do meio' },
  buzzer: { '+': 'perna +', '-': 'perna −' },
  button: { '1a': 'perna 1', '1b': 'perna 1', '2a': 'perna 2', '2b': 'perna 2' },
};

// friendlier names than the assembly steps use, for "what is missing" messages
export function refName(L, ref) {
  const [pid, pin] = splitRef(ref);
  const part = L.parts.find((p) => p.id === pid);
  if (!part || pid === 'mcu' || pid === 'bb') return refLabel(L, ref);
  const nice = PIN_PT[part.type]?.[pin];
  const label = part.label || (part.type === 'resistor' ? `resistor de ${part.opts.ohms >= 1000 ? part.opts.ohms / 1000 + ' kΩ' : part.opts.ohms + ' Ω'}` : PARTS_META[part.type].short);
  return nice ? `${nice} do ${label}` : `pino ${pin.replace('-', '−')} do ${label}`;
}

// L: layout (buildLayout). parts/wires: bench in checkBench format.
// Returns { total, okCount, missing: [{ a, b, text, uids }], wrong: [{ text, uids }], done }
export function compareBench(L, parts, wires) {
  const nets = buildNets(parts, wires);
  const present = new Set(parts.map((p) => p.uid));
  const ref = (r) => splitRef(r);

  // expected groups: union of the expected pairs (what must end up connected together)
  const groupOf = new Map();
  const find = (r) => { while (groupOf.get(r) !== r) r = groupOf.get(r); return r; };
  const add = (r) => { if (!groupOf.has(r)) groupOf.set(r, r); };
  for (const [a, b] of L.expected) { add(a); add(b); groupOf.set(find(a), find(b)); }

  // connections the parts already make just by sitting in their holes are not "wiring": leave them out of the count
  // (unless a part was moved away and broke one — then it shows up as missing)
  const placed = buildNets(L.parts.map((p) => ({ uid: p.id, type: p.type, board: p.holes || null })), []);
  const missing = [];
  let okCount = 0, total = 0;
  for (const [a, b] of L.expected) {
    const ok = present.has(ref(a)[0]) && present.has(ref(b)[0]) && nets.same(ref(a), ref(b));
    const byPlacement = placed.same(ref(a), ref(b));
    if (byPlacement && ok) continue;
    total++;
    if (ok) okCount++;
    else missing.push({ a, b, text: byPlacement ? `Peça fora do lugar: ${refName(L, a)} e ${refName(L, b)} precisam ficar na mesma fileira` : `Ligar: ${refName(L, a)} ↔ ${refName(L, b)}`, uids: [ref(a)[0], ref(b)[0]] });
  }

  // wrong: two points that must stay apart (different expected groups) ended up in the same physical net
  const byNet = new Map();
  for (const r of groupOf.keys()) {
    if (!present.has(ref(r)[0])) continue;
    const n = nets.root(ref(r));
    if (!byNet.has(n)) byNet.set(n, []);
    byNet.get(n).push(r);
  }
  const wrong = [];
  const seenPairs = new Set();
  for (const refs of byNet.values()) {
    const groups = new Map();
    for (const r of refs) { const g = find(r); if (!groups.has(g)) groups.set(g, r); }
    if (groups.size < 2) continue;
    const reps = [...groups.values()];
    for (let i = 1; i < reps.length; i++) {
      const key = [find(reps[0]), find(reps[i])].sort().join('|');
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      wrong.push({ text: `${cap(refName(L, reps[0]))} está ligado a ${refName(L, reps[i])}, mas eles não deveriam se encontrar`, uids: [ref(reps[0])[0], ref(reps[i])[0]] });
    }
  }
  return { total, okCount, missing, wrong, done: okCount === total && !wrong.length };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
