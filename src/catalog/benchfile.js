// Validation of saved free-mode benches (localStorage autosave and exported .json files). Pure, testable in Node.
export const BENCH_VERSION = 1;

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const str = (v) => typeof v === 'string' && v.length > 0 && v.length < 80;

// Returns a cleaned copy or throws an Error with a PT-BR message.
// knownTypes: Set of part type ids; pinsOf(type, opts) -> array of pin names (to drop wires to pins that don't exist).
export function validateBench(obj, knownTypes, pinsOf) {
  if (!obj || typeof obj !== 'object') throw new Error('Arquivo vazio ou inválido.');
  if (obj.app !== 'bancada-3d') throw new Error('Este arquivo não é uma bancada salva por este app.');
  if (obj.v !== BENCH_VERSION) throw new Error(`Versão de arquivo não suportada (${obj.v}).`);
  if (!Array.isArray(obj.parts) || !Array.isArray(obj.wires)) throw new Error('Arquivo incompleto: faltam peças ou fios.');
  if (obj.parts.length > 400 || obj.wires.length > 1000) throw new Error('Arquivo grande demais.');
  const parts = [];
  const pins = new Map();
  const skipped = [];
  for (const e of obj.parts) {
    if (!e || !str(e.uid) || !str(e.type) || pins.has(e.uid)) { skipped.push(e?.type || '?'); continue; }
    if (!knownTypes.has(e.type)) { skipped.push(e.type); continue; }
    if (!Array.isArray(e.p) || e.p.length !== 3 || !e.p.every(num) || e.p.some((v) => Math.abs(v) > 500)) { skipped.push(e.type); continue; }
    const opts = e.opts && typeof e.opts === 'object' && !Array.isArray(e.opts) ? e.opts : {};
    const clean = { uid: e.uid, type: e.type, opts, label: typeof e.label === 'string' ? e.label.slice(0, 80) : null, p: [...e.p], ry: num(e.ry) ? e.ry : 0 };
    if (e.on != null) clean.on = String(e.on);
    parts.push(clean);
    pins.set(e.uid, new Set(pinsOf ? pinsOf(e.type, opts) : []));
  }
  // a part plugged into something that isn't a known breadboard falls back to loose on the bench
  const boards = new Set(parts.filter((p) => p.type === 'breadboard').map((p) => p.uid));
  for (const p of parts) if (p.on && !boards.has(p.on)) delete p.on;
  parts.sort((a, b) => (a.on ? 1 : 0) - (b.on ? 1 : 0));
  const wires = [];
  for (const w of obj.wires) {
    if (!w || !Array.isArray(w.a) || !Array.isArray(w.b)) continue;
    const [ua, pa] = w.a, [ub, pb] = w.b;
    if (!pins.has(ua) || !pins.has(ub)) continue;
    if (pinsOf && (!pins.get(ua).has(pa) || !pins.get(ub).has(pb))) continue;
    if (ua === ub && pa === pb) continue;
    wires.push({ a: [ua, pa], b: [ub, pb], color: str(w.color) ? w.color : 'blue', bow: num(w.bow) ? Math.max(-2, Math.min(2, w.bow)) : 0 });
  }
  return { app: 'bancada-3d', v: BENCH_VERSION, parts, wires, skipped };
}
