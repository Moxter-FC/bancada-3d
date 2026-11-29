// Physical clearance on the breadboard: does a part body sit on top of a jumper plug or another part?
// Pure (testable in Node). Footprints are top-down (x/z, cm) and match the 3D models in src/parts,
// which follow real part sizes (5 mm LED flange 5.8 mm, 12 mm buzzer, Dupont housing 2.5 mm square).
import { holeXZ, P } from './bbgeom.js';

const HOUSING = 0.125; // half side of a Dupont plug housing
const EPS = 0.01;      // touching is fine, overlapping by more than 0.1 mm is not

const circle = (x, z, r) => ({ kind: 'c', x, z, r });
const rect = (cx, cz, hx, hz) => ({ kind: 'r', x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz });

function overlap(a, b) {
  if (a.kind === 'c' && b.kind === 'c') return Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r - EPS;
  if (a.kind === 'r' && b.kind === 'r') return a.x0 < b.x1 - EPS && b.x0 < a.x1 - EPS && a.z0 < b.z1 - EPS && b.z0 < a.z1 - EPS;
  const [c, r] = a.kind === 'c' ? [a, b] : [b, a];
  const dx = Math.max(r.x0 - c.x, 0, c.x - r.x1), dz = Math.max(r.z0 - c.z, 0, c.z - r.z1);
  return Math.hypot(dx, dz) < c.r - EPS;
}

const xz = (hole) => { const p = holeXZ(hole); return { x: p.x, z: p.z }; };
const mid = (a, b) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });

// body footprint of a part plugged into the breadboard (null = no body worth checking, e.g. wires only)
export function partFootprint(p) {
  const H = Object.fromEntries(Object.entries(p.holes || {}).map(([k, v]) => [k, xz(v)]));
  switch (p.type) {
    case 'led': { const m = mid(H.A, H.K); return circle(m.x, m.z, 0.29); }
    case 'rgb_led': { const m = mid(H.R, H.B); return circle(m.x, m.z, 0.29); }
    case 'ldr': { const m = mid(H[1], H[2]); return circle(m.x, m.z, 0.25); }
    case 'buzzer': { const m = mid(H['+'], H['-']); return circle(m.x, m.z, 0.6); }
    case 'resistor': {
      const m = mid(H[1], H[2]);
      const alongX = Math.abs(H[1].x - H[2].x) > Math.abs(H[1].z - H[2].z);
      return alongX ? rect(m.x, m.z, 0.31, 0.11) : rect(m.x, m.z, 0.11, 0.31);
    }
    case 'button': {
      const xs = [H['1a'].x, H['2a'].x], zs = [H['1a'].z, H['1b'].z];
      return rect((xs[0] + xs[1]) / 2, (zs[0] + zs[1]) / 2, Math.abs(xs[1] - xs[0]) / 2 + 0.1, Math.abs(zs[1] - zs[0]) / 2 - 0.1);
    }
    case 'pot': {
      // 10 × 9.5 mm body, pushed 3 mm off the leg line towards the centre channel
      const m = mid(H[1], H[2]);
      const toward = m.z < 0 ? 1 : -1;
      return rect(m.x, m.z + 0.3 * toward, 0.5, 0.475);
    }
    default: return null;
  }
}

// L: layout from buildLayout. Returns [{ a, b, text }] for every clash.
export function findClashes(L) {
  const things = [];
  for (const p of L.parts) {
    if (!p.holes || p.type === 'breadboard') continue;
    const f = partFootprint(p);
    if (f) things.push({ id: p.id, what: p.label || p.type, f, holes: new Set(Object.values(p.holes)) });
  }
  L.wires.forEach((w, i) => {
    for (const end of [w.a, w.b]) {
      if (!end.startsWith('bb.')) continue;
      const hole = end.slice(3);
      const c = xz(hole);
      things.push({ id: `w${i}:${hole}`, what: `fio ${w.color} em ${hole.toUpperCase()}`, f: rect(c.x, c.z, HOUSING, HOUSING), holes: new Set([hole]), wire: true });
    }
  });
  const out = [];
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) {
    const a = things[i], b = things[j];
    if (a.wire && b.wire) continue; // plugs side by side in neighbouring holes are normal
    if (overlap(a.f, b.f)) out.push({ a: a.id, b: b.id, text: `${a.what} encosta em ${b.what}` });
  }
  return out;
}

export { P };
