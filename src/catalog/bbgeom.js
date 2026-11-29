// Pure geometry + connectivity of an 830-point breadboard (no three.js; used by tests too).
// Units: cm. Columns 1..63 along +x. Rows (back -> front, along +z):
//   t-  t+  |  a b c d e  | gap |  f g h i j  |  b+  b-
export const P = 0.254;
export const COLS = 63;
export const BB_W = 16.5, BB_D = 5.5, BB_H = 0.85;
export const ROWS_TOP = ['a', 'b', 'c', 'd', 'e'];
export const ROWS_BOT = ['f', 'g', 'h', 'i', 'j'];
const ROW_Z = { a: -5.5, b: -4.5, c: -3.5, d: -2.5, e: -1.5, f: 1.5, g: 2.5, h: 3.5, i: 4.5, j: 5.5 };
export const RAILS = ['t-', 't+', 'b+', 'b-'];
const RAIL_Z = { 't-': -9, 't+': -8, 'b+': 8, 'b-': 9 };
export const RAIL_HOLES = 50;

export function colX(c) { return (c - 32) * P; }
export function rowZ(r) { return ROW_Z[r] * P; }
export function railZ(r) { return RAIL_Z[r] * P; }
// rail hole k (1..50) sits above this column: groups of five with a one-hole gap
export function railCol(k) { return 3 + (k - 1) + Math.floor((k - 1) / 5); }

export function parseHole(name) {
  let m = /^([a-j])(\d{1,2})$/.exec(name);
  if (m) {
    const col = +m[2];
    if (col < 1 || col > COLS) return null;
    return { type: 'main', row: m[1], col };
  }
  m = /^([tb][+-])(\d{1,2})$/.exec(name);
  if (m) {
    const k = +m[2];
    if (k < 1 || k > RAIL_HOLES) return null;
    return { type: 'rail', rail: m[1], k, col: railCol(k) };
  }
  return null;
}

export function holeXZ(name) {
  const h = parseHole(name);
  if (!h) throw new Error('furo inválido: ' + name);
  if (h.type === 'main') return { x: colX(h.col), z: rowZ(h.row) };
  return { x: colX(h.col), z: railZ(h.rail) };
}

// Electrical node of a hole: each column has a top strip (a–e) and a bottom strip (f–j); rails run full length.
export function holeNode(name) {
  const h = parseHole(name);
  if (!h) throw new Error('furo inválido: ' + name);
  if (h.type === 'rail') return 'rail:' + h.rail;
  return `col${h.col}:${ROWS_TOP.includes(h.row) ? 'T' : 'B'}`;
}

export function allHoles() {
  const out = [];
  for (let c = 1; c <= COLS; c++) for (const r of [...ROWS_TOP, ...ROWS_BOT]) out.push(r + c);
  for (const r of RAILS) for (let k = 1; k <= RAIL_HOLES; k++) out.push(r + k);
  return out;
}

// Nearest hole to a local (x, z) point, or null if too far.
export function nearestHole(x, z, maxDist = P * 0.7) {
  let best = null, bd = Infinity;
  const c = Math.round(x / P + 32);
  for (let cc = c - 1; cc <= c + 1; cc++) {
    if (cc < 1 || cc > COLS) continue;
    for (const r of [...ROWS_TOP, ...ROWS_BOT]) {
      const d = Math.hypot(colX(cc) - x, rowZ(r) - z);
      if (d < bd) { bd = d; best = r + cc; }
    }
  }
  for (const r of RAILS) for (let k = 1; k <= RAIL_HOLES; k++) {
    const d = Math.hypot(colX(railCol(k)) - x, railZ(r) - z);
    if (d < bd) { bd = d; best = r + k; }
  }
  return bd <= maxDist ? best : null;
}

// Pick the free rail hole closest to a column.
export function railHoleNear(rail, col, used) {
  let best = null, bd = Infinity;
  for (let k = 1; k <= RAIL_HOLES; k++) {
    const n = rail + k;
    if (used && used.has(n)) continue;
    const d = Math.abs(railCol(k) - col);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
