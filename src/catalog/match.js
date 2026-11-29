// Inventory x projects matching (pure).
import { PROJECTS, projectBoards } from './projects.js';
import { projectNeeds } from './layout.js';
import { projectVariants, variantShortage } from './variants.js';

// inventory: { partId: qty }. detail (optional): { led: { red: 2 }, resistor: { '220': 10 }, buzzer: { passive: 1 } }
export function matchProjects(inventory, projects = PROJECTS, detail = {}) {
  const have = (id) => inventory[id] || 0;
  const out = [];
  for (const p of projects) {
    const boards = projectBoards(p);
    const ownedBoards = boards.filter((b) => have(b) > 0);
    // parts depend a little on the board (ESP32 extras): judge with the owned board that leaves the least missing
    let best = null;
    for (const b of ownedBoards.length ? ownedBoards : boards) {
      const need = projectNeeds(p, b), missing = [];
      for (const [id, n] of Object.entries(need)) if (have(id) < n) missing.push({ id, n: n - have(id) });
      // enough pieces in total, but maybe not the right colour/value (only once the user filled in details)
      const pv = projectVariants(p, b);
      for (const id of Object.keys(pv)) {
        if (!detail[id] || have(id) < (need[id] || 0)) continue;
        for (const v of variantShortage(pv[id], detail[id], have(id))) missing.push({ id, n: v.n, ...(v.variant === '*' ? {} : { variant: v.variant }) });
      }
      const cnt = missing.reduce((s, m) => s + m.n, 0);
      if (!best || cnt < best.cnt) best = { board: b, need, missing, cnt };
    }
    const { need, missing } = best;
    if (!ownedBoards.length) missing.unshift({ id: boards.length === 1 ? boards[0] : 'mcu', n: 1, options: boards });
    const missingCount = missing.reduce((s, m) => s + m.n, 0);
    out.push({ project: p, boards, ownedBoards, bestBoard: best.board, need, missing, missingCount, ready: missingCount === 0 });
  }
  out.sort((a, b) => a.missingCount - b.missingCount || a.project.level - b.project.level);
  return out;
}
