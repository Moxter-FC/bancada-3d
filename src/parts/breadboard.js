import * as THREE from 'three';
import { M, rbox, mesh, box, decal, V, silkFont } from '../scene/kit.js';
import { makePart } from './core.js';
import { P, COLS, BB_W, BB_D, BB_H, ROWS_TOP, ROWS_BOT, RAILS, RAIL_HOLES, colX, rowZ, railZ, railCol, holeXZ } from '../catalog/bbgeom.js';

export const breadboard = {
  id: 'breadboard', name: 'Protoboard 830 furos', short: 'Protoboard', category: 'Montagem',
  desc: 'Base para montar circuitos sem solda. Colunas de 5 furos conectados e trilhos de alimentação nas bordas.',
  build() {
    const g = new THREE.Group();
    const body = M.plastic('#e4dfd3');
    // main body with a center channel: two halves + thin bottom bridge
    const half = (BB_D - 0.3) / 2;
    mesh(rbox(BB_W, BB_H, half, 0.06), body, 0, BB_H / 2, -(0.15 + half / 2), g);
    mesh(rbox(BB_W, BB_H, half, 0.06), body, 0, BB_H / 2, (0.15 + half / 2), g);
    box(BB_W - 0.1, BB_H - 0.35, 0.32, M.plastic('#d9d3c6'), 0, 0, 0, g);
    // underside adhesive foam
    box(BB_W - 0.1, 0.03, BB_D - 0.1, M.plastic('#f7f5ef'), 0, -0.02, 0, g);

    // printed top: holes, rail stripes, numbers, letters
    decal(BB_W, BB_D, (ctx, s) => {
      const cx = BB_W / 2, cz = BB_D / 2;
      const X = (x) => (x + cx) * s, Z = (z) => (z + cz) * s;
      const hs = 0.1 * s;
      const hole = (x, z) => {
        const g2 = ctx.createLinearGradient(0, Z(z) - hs / 2, 0, Z(z) + hs / 2);
        g2.addColorStop(0, '#1b1a18'); g2.addColorStop(1, '#4a4741');
        ctx.fillStyle = g2;
        ctx.fillRect(X(x) - hs / 2, Z(z) - hs / 2, hs, hs);
        ctx.fillStyle = 'rgba(120,110,95,0.35)';
        ctx.fillRect(X(x) - hs / 2 - 1, Z(z) - hs / 2 - 1, hs + 2, 1.5);
      };
      for (let c = 1; c <= COLS; c++) for (const r of [...ROWS_TOP, ...ROWS_BOT]) hole(colX(c), rowZ(r));
      for (const r of RAILS) for (let k = 1; k <= RAIL_HOLES; k++) hole(colX(railCol(k)), railZ(r));
      // rail stripes
      const stripe = (z, color) => { ctx.fillStyle = color; ctx.fillRect(X(colX(2)), Z(z) - 0.012 * s, (colX(62) - colX(2)) * s, 0.024 * s); };
      stripe(-10 * P, '#2f6fd6'); stripe(-7 * P, '#d8343a'); stripe(7 * P, '#d8343a'); stripe(10 * P, '#2f6fd6');
      ctx.font = silkFont(0.15 * s, 700);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const sign = (z, t, color) => { ctx.fillStyle = color; ctx.fillText(t, X(colX(1)) - 0.05 * s, Z(z)); ctx.fillText(t, X(colX(63)) + 0.05 * s, Z(z)); };
      sign(-9 * P, '−', '#2f6fd6'); sign(-8 * P, '+', '#d8343a'); sign(8 * P, '+', '#d8343a'); sign(9 * P, '−', '#2f6fd6');
      ctx.fillStyle = '#6f6a60';
      ctx.font = silkFont(0.1 * s, 600);
      for (let c = 1; c <= COLS; c++) {
        if (c === 1 || c % 5 === 0) {
          ctx.fillText(String(c), X(colX(c)), Z(-6.6 * P));
          ctx.fillText(String(c), X(colX(c)), Z(6.6 * P));
        }
      }
      for (const r of [...ROWS_TOP, ...ROWS_BOT]) {
        ctx.fillText(r, X(colX(1)) - 0.22 * s, Z(rowZ(r)));
        ctx.fillText(r, X(colX(63)) + 0.22 * s, Z(rowZ(r)));
      }
    }, BB_H + 0.002, g, { ppcm: 220 });

    const pins = {};
    const up = V(0, 1, 0);
    for (let c = 1; c <= COLS; c++) for (const r of [...ROWS_TOP, ...ROWS_BOT]) {
      pins[r + c] = { pos: V(colX(c), BB_H, rowZ(r)), dir: up, kind: 'hole', label: `${r.toUpperCase()}${c}` };
    }
    for (const r of RAILS) for (let k = 1; k <= RAIL_HOLES; k++) {
      pins[r + k] = { pos: V(colX(railCol(k)), BB_H, railZ(r)), dir: up, kind: 'hole', label: `Trilho ${r.startsWith('t') ? 'superior' : 'inferior'} ${r.endsWith('+') ? '+' : '−'}` };
    }
    return makePart(this, g, pins, { noProxies: true, isBreadboard: true, holeLocal: (n) => { const { x, z } = holeXZ(n); return V(x, BB_H, z); } });
  },
};
