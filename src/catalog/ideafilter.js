// Search and filters for the ideas list. Pure (testable in Node).
import { projectBoards } from './projects.js';
import { projectNeeds } from './layout.js';
import { PARTS_META } from './parts-meta.js';

// Themes a beginner thinks in. A project belongs to a theme by its tags OR by the parts it uses.
export const THEMES = [
  { id: 'luz', label: 'Luz', tags: ['LEDs', 'primeiro projeto', 'RGB', 'NeoPixel', 'sensor de luz', 'PWM', 'cores', 'efeitos'], parts: ['rgb_led', 'ws2812'] },
  { id: 'som', label: 'Som', tags: ['som', 'música'], parts: ['buzzer'] },
  { id: 'movimento', label: 'Movimento', tags: ['servo', 'motor'], parts: ['servo', 'dc_motor'] },
  { id: 'sensores', label: 'Sensores', tags: ['distância', 'presença', 'clima', 'sensor', 'sensor de luz', 'analógico'], parts: ['hcsr04', 'pir', 'dht11', 'soil', 'ldr'] },
  { id: 'telas', label: 'Telas', tags: ['display', 'LCD'], parts: ['lcd', 'oled'] },
  { id: 'jogos', label: 'Jogos', tags: ['jogo'], parts: [] },
  { id: 'casa', label: 'Casa', tags: ['casa', 'segurança', 'relé', 'automação', 'pets', 'jardim'], parts: ['relay'] },
  { id: 'wifi', label: 'Wi-Fi', tags: ['Wi-Fi', 'IoT'], parts: [] },
];

export const LEVELS = { 1: 'Fácil', 2: 'Médio', 3: 'Difícil' };

// lowercase, no accents: "Termômetro" matches "termometro"
export const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const cache = new WeakMap();
function info(p) {
  if (!cache.has(p)) {
    const need = Object.keys(projectNeeds(p));
    const boards = projectBoards(p);
    const tags = p.tags || [];
    const themes = new Set(THEMES.filter((t) => tags.some((g) => t.tags.includes(g)) || need.some((n) => t.parts.includes(n))).map((t) => t.id));
    const words = [p.name, p.summary, p.learn, ...tags, ...need.map((n) => `${PARTS_META[n]?.name || ''} ${PARTS_META[n]?.short || ''}`), ...boards.map((b) => PARTS_META[b]?.short || b)];
    cache.set(p, { themes, boards, text: fold(words.join(' ')) });
  }
  return cache.get(p);
}

export function projectThemes(p) { return [...info(p).themes]; }

// matches: output of matchProjects (or anything with .project). f: { q, theme, board, level }
export function filterIdeas(matches, f = {}) {
  const terms = fold(f.q || '').split(/\s+/).filter(Boolean);
  return matches.filter((m) => {
    const i = info(m.project);
    if (f.theme && !i.themes.has(f.theme)) return false;
    if (f.board && !i.boards.includes(f.board)) return false;
    if (f.level && m.project.level !== f.level) return false;
    return terms.every((t) => i.text.includes(t));
  });
}

export const hasFilters = (f = {}) => !!(f.q?.trim() || f.theme || f.board || f.level);
