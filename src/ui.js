// DOM user interface: inventory, ideas, project detail, toolbar, tooltip.
import { PARTS } from './parts/index.js';
import { PARTS_META } from './catalog/parts-meta.js';
import { matchProjects } from './catalog/match.js';
import { THEMES, LEVELS, filterIdeas, hasFilters } from './catalog/ideafilter.js';
import { TRAIL, trailProgress, trailIndex, nextAfter } from './catalog/trail.js';
import { GLOSSARY, markTerms } from './catalog/glossary.js';
import { PART_INFO } from './catalog/partinfo.js';
import { firstUploadSteps } from './catalog/firstupload.js';
import { compareBench } from './catalog/challenge.js';
import { VARIANTS, VARIANT_NAME } from './catalog/variants.js';
import { buildStages } from './catalog/stages.js';
import { troubleshoot } from './catalog/troubleshoot.js';
import { checkBench } from './catalog/freecheck.js';
import { PROJECTS, projectBoards, projectLibs } from './catalog/projects.js';
import { buildLayout, projectNeeds, COLOR_PT, pinPretty } from './catalog/layout.js';
import { BOARDS } from './catalog/boards.js';
import { WIRE_COLORS } from './wires.js';

const CAT_ORDER = ['Placas', 'Montagem', 'Passivos', 'Saídas', 'Entradas', 'Sensores', 'Displays', 'Motores', 'Energia'];
const INV_KEY = 'bancada.inventory.v1';
// phones and portrait tablets: panels become bottom sheets, one at a time
export const MOBILE = window.matchMedia('(max-width: 900px)');
const TOUCH = window.matchMedia('(hover: none)');
const DONE_KEY = 'bancada.concluidos.v1';
const DETAIL_KEY = 'bancada.inventory.detail.v1';

const PRESETS = {
  'Kit Uno': { uno: 1, breadboard: 1, led: 10, resistor: 30, button: 4, pot: 2, ldr: 1, buzzer: 1, rgb_led: 1, servo: 1, hcsr04: 1, lcd: 1, dht11: 1 },
  'Kit ESP32': { esp32: 1, breadboard: 1, led: 6, resistor: 20, button: 2, dht11: 1, oled: 1, relay: 1, pir: 1, soil: 1, ws2812: 1 },
  'Tenho tudo': Object.fromEntries(Object.keys(PARTS).map((k) => [k, ['led', 'resistor'].includes(k) ? 30 : k === 'button' ? 4 : 1])),
};

const ICON = {
  undo: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  redo: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
  save: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>',
  open: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 21V9m0 0-4 4m4-4 4 4M5 3h14"/></svg>',
  search: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  back: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m15 18-6-6 6-6"/></svg>',
  play: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
  stop: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  build: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>',
  warn: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffb547" stroke-width="2.2"><path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>',
  copy: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  frame: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 9V5a1 1 0 0 1 1-1h4m6 0h4a1 1 0 0 1 1 1v4m0 6v4a1 1 0 0 1-1 1h-4m-6 0H5a1 1 0 0 1-1-1v-4"/></svg>',
  rotate: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg>',
  trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  eye: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  hand: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 11V6a2 2 0 0 0-4 0v5m0-1V4a2 2 0 0 0-4 0v6m0 0V6a2 2 0 0 0-4 0v8a8 8 0 0 0 16 0v-3a2 2 0 0 0-4 0"/></svg>',
  box: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/></svg>',
  panelL: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>',
  panelR: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>',
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

export function highlightCpp(src) {
  const re = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])')|(#\w+[^\n]*)|\b(void|int|float|bool|const|if|else|for|while|return|long|unsigned|char|true|false|uint32_t|uint16_t|break|static)\b|\b(String|Servo|DHT|Adafruit_SSD1306|Adafruit_NeoPixel|LiquidCrystal_I2C|WebServer|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|SSD1306_WHITE|SSD1306_SWITCHCAPVCC|DHT11|NEO_GRB|NEO_KHZ800|WL_CONNECTED)\b|\b(\d+(?:\.\d+)?(?:UL|L)?)\b|\b([a-zA-Z_]\w*)(?=\s*\()/g;
  let out = '', last = 0, m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    const [tok] = m;
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'p' : m[4] ? 'k' : m[5] ? 't' : m[6] ? 'n' : 'f';
    out += `<span class="${cls}">${esc(tok)}</span>`;
    last = m.index + tok.length;
  }
  return out + esc(src.slice(last));
}

export class UI {
  constructor(root, { wb, stage, thumbs = {}, onFrame, onMode }) {
    this.root = root;
    this.wb = wb;
    this.stage = stage;
    this.thumbs = thumbs;
    this.onFrame = onFrame;
    this.onMode = onMode;
    this.inv = this.loadInv();
    this.done = this.loadDone();
    this.detail = this.loadDetail();
    this.openDetail = new Set();
    this.trailOpen = false;
    this.filter = 'all';
    this.query = '';
    this.view = { name: 'list' };
    this.mode = 'view';
    this.wireColor = 'orange';
    this.doneSteps = new Set();
    this.build();
    this.setupGlossaryTips();
    this.renderInventory();
    this.renderIdeas();
  }

  loadInv() { try { return JSON.parse(localStorage.getItem(INV_KEY)) || {}; } catch { return {}; } }
  saveInv() { localStorage.setItem(INV_KEY, JSON.stringify(this.inv)); }
  loadDetail() {
    try {
      const d = JSON.parse(localStorage.getItem(DETAIL_KEY)) || {};
      const out = {};
      for (const [id, vs] of Object.entries(d)) if (VARIANTS[id] && vs && typeof vs === 'object') for (const [v, n] of Object.entries(vs)) if (Number.isFinite(n) && n > 0) (out[id] ||= {})[v] = Math.floor(n);
      return out;
    } catch { return {}; }
  }
  // lowering the total below what was detailed: take the extra away from the detail (last variants first)
  trimDetail() {
    for (const id of Object.keys(this.detail)) {
      const d = this.detail[id];
      let extra = Object.values(d).reduce((a, b) => a + b, 0) - (this.inv[id] || 0);
      for (const v of Object.keys(d).reverse()) { if (extra <= 0) break; const t = Math.min(extra, d[v]); d[v] -= t; extra -= t; if (!d[v]) delete d[v]; }
      if (!Object.keys(d).length) delete this.detail[id];
    }
  }
  saveDetail() { try { localStorage.setItem(DETAIL_KEY, JSON.stringify(this.detail)); } catch { /* private mode */ } }
  match() { return matchProjects(this.inv, PROJECTS, this.detail); }
  loadDone() { try { const a = JSON.parse(localStorage.getItem(DONE_KEY)); return new Set(Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []); } catch { return new Set(); } }
  saveDone() { try { localStorage.setItem(DONE_KEY, JSON.stringify([...this.done])); } catch { /* private mode */ } }
  toggleDone(id) {
    const p = PROJECTS.find((x) => x.id === id);
    if (this.done.has(id)) { this.done.delete(id); this.saveDone(); this.toast(`"${p.name}" desmarcado`); return; }
    this.done.add(id); this.saveDone();
    const n = trailIndex(id), prog = trailProgress(this.done);
    if (n && prog.finished) this.toast('Você terminou a trilha inteira! 🎉 Agora escolha qualquer ideia da lista.');
    else if (n) { const nx = nextAfter(id, this.done); this.toast(`Passo ${n} de ${prog.total} concluído! 🎉` + (nx ? ` Próximo: ${PROJECTS.find((x) => x.id === nx.id).name}` : '')); }
    else this.toast(`"${p.name}" concluído! 🎉`);
  }
  setThumbs(t) { this.thumbs = t; this.renderInventory(); if (this.view.name === 'detail') this.renderDetail(); }

  build() {
    this.root.innerHTML = '';
    this.left = h(`<aside class="panel left">
      <div class="brand">
        <div class="mark"><svg width="20" height="20" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" fill="#e9e4d8"/><g fill="#5a564f">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${5.2 + i * 2.4}" y="8.2" width="1.1" height="1.1"/><rect x="${5.2 + i * 2.4}" y="14.7" width="1.1" height="1.1"/>`).join('')}</g><circle cx="9.6" cy="11.7" r="1.6" fill="#ff3b3b"/><rect x="12.2" y="11" width="4" height="1.4" rx=".7" fill="#d9c49a"/></svg></div>
        <div><h1>Bancada</h1><p>Ideias com as peças que você tem</p></div>
      </div>
      <div class="search">${ICON.search}<input placeholder="Buscar peça…" /></div>
      <div class="presets"></div>
      <div class="inv scroll"></div>
      <div class="foot"></div>
      <div class="credit">Feito por <b>Fabio Cardoso</b></div>
    </aside>`);
    this.right = h(`<aside class="panel right"><div class="rwrap" style="display:flex;flex-direction:column;min-height:0;flex:1"></div></aside>`);
    this.toolbar = h(`<div class="toolbar">
      <div class="seg mode"><button data-m="view" class="on">${ICON.eye} Montagem</button><button data-m="free">${ICON.hand} Modo livre</button></div>
      <div class="sep"></div>
      <div class="hist"><button class="tb undo" title="Desfazer (Ctrl+Z)" disabled>${ICON.undo}</button><button class="tb redo" title="Refazer (Ctrl+Y)" disabled>${ICON.redo}</button><button class="tb export" title="Exportar a montagem para um arquivo .json">${ICON.save}</button><button class="tb import" title="Abrir uma montagem salva (.json)">${ICON.open}</button><input type="file" accept=".json,application/json" hidden /></div>
      <div class="palette">${Object.entries(WIRE_COLORS).map(([k, c]) => `<button data-c="${k}" title="Fio ${COLOR_PT[k]}" style="background:${c}"></button>`).join('')}</div>
      <button class="tb showcase" title="Mostrar minhas peças">${ICON.box}<span>Minhas peças</span></button>
      <button class="tb frame" title="Enquadrar a câmera">${ICON.frame}<span>Enquadrar</span></button>
      <button class="tb clear" title="Limpar a bancada">${ICON.trash}<span>Limpar</span></button>
      <button class="tb quality" title="Gráficos: alto (mais bonito) ou leve (mais rápido em computador fraco)">⚡<span class="ql">Gráficos</span></button>
    </div>`);
    this.hint = h(TOUCH.matches
      ? `<div class="hint">Toque num <kbd>pino</kbd> e depois em outro para ligar um fio · arraste para mover · toque numa peça para girar ou apagar</div>`
      : `<div class="hint">Clique num <kbd>pino</kbd> e depois em outro para ligar um fio · arraste para mover · <kbd>R</kbd> gira · <kbd>Del</kbd> apaga · <kbd>Esc</kbd> cancela</div>`);
    this.selBar = h(`<div class="selbar"><span class="sname"></span><button class="tb sinfo" title="O que é isso?"><b>?</b><span>O que é?</span></button><button class="tb srot" title="Girar 90° (R)">${ICON.rotate}<span>Girar</span></button><button class="tb sdel" title="Apagar (Del)">${ICON.trash}<span>Apagar</span></button></div>`);
    this.stageBar = h(`<div class="stagebar" role="region" aria-label="Montagem em etapas">
      <button class="sgnav sgprev" aria-label="Etapa anterior" title="Voltar (←)">‹</button>
      <div class="sgcard">
        <div class="sgtop"><span class="sgphase"></span><span class="sgcount"></span><button class="sgclose" title="Sair das etapas (Esc)" aria-label="Sair das etapas">✕</button></div>
        <div class="sgtext"></div>
        <div class="sgbar"><i></i></div>
      </div>
      <button class="sgnav sgnext" aria-label="Próxima etapa" title="Avançar (→)">›</button>
    </div>`);
    this.tip = h(`<div class="tip"></div>`);
    this.issuesEl = h(`<div class="issues"></div>`);
    this.toastEl = h(`<div class="toast"></div>`);
    this.tglL = h(`<button class="toggle l" title="Mostrar/ocultar peças">${ICON.panelL}<span>Peças</span></button>`);
    this.tglR = h(`<button class="toggle r" title="Mostrar/ocultar ideias">${ICON.panelR}<span>Ideias</span></button>`);
    this.welcome = h(`<div class="welcome"><h2>Que peças você tem aí?</h2><p><span class="desk">Marque à esquerda</span><span class="mob">Toque em “Peças”, marque o que você tem</span> e eu mostro o que dá para montar.</p><small class="wcredit">Feito por Fabio Cardoso</small></div>`);
    this.stageBar.querySelector('.sgprev').onclick = () => this.stages && this.goStage(this.stages.k - 1);
    this.stageBar.querySelector('.sgnext').onclick = () => this.stages && (this.stages.k >= this.stages.list.length - 1 ? this.stopStages(true) : this.goStage(this.stages.k + 1));
    this.stageBar.querySelector('.sgclose').onclick = () => this.stopStages();
    window.addEventListener('resize', () => this.placeStageBar());
    for (const p of [this.left, this.right]) p.addEventListener('transitionend', () => this.placeStageBar());
    document.addEventListener('keydown', (e) => {
      if (!this.stages || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); this.stageBar.querySelector('.sgnext').click(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); this.goStage(this.stages.k - 1); }
      else if (e.key === 'Escape') this.stopStages();
    });
    for (const el of [this.welcome, this.left, this.right, this.toolbar, this.hint, this.selBar, this.stageBar, this.issuesEl, this.tip, this.toastEl, this.tglL, this.tglR]) this.root.appendChild(el);

    const presets = this.left.querySelector('.presets');
    for (const name of [...Object.keys(PRESETS), 'Zerar']) {
      const b = h(`<button class="chip">${name}</button>`);
      b.onclick = () => { this.inv = name === 'Zerar' ? {} : { ...PRESETS[name] }; if (name === 'Zerar') this.detail = {}; this.trimDetail(); this.saveDetail(); this.saveInv(); this.renderInventory(); this.renderIdeas(); this.emitInv(); };
      presets.appendChild(b);
    }
    this.left.querySelector('.search input').oninput = (e) => { this.query = e.target.value.toLowerCase(); this.renderInventory(); };

    this.toolbar.querySelectorAll('.mode button').forEach((b) => (b.onclick = () => this.setMode(b.dataset.m)));
    this.toolbar.querySelectorAll('.palette button').forEach((b) => (b.onclick = () => { this.wireColor = b.dataset.c; this.toolbar.querySelectorAll('.palette button').forEach((x) => x.classList.toggle('on', x === b)); }));
    this.toolbar.querySelector(`.palette [data-c="${this.wireColor}"]`).classList.add('on');
    this.toolbar.querySelector('.frame').onclick = () => this.onFrame?.();
    this.toolbar.querySelector('.undo').onclick = () => this.undo();
    this.toolbar.querySelector('.redo').onclick = () => this.redo();
    this.toolbar.querySelector('.export').onclick = () => {
      if (!this.wb.parts.size) { this.toast('A bancada está vazia'); return; }
      this.fb?.exportFile(); this.toast('Montagem exportada para Downloads');
    };
    const fileIn = this.toolbar.querySelector('.hist input');
    this.toolbar.querySelector('.import').onclick = () => fileIn.click();
    fileIn.onchange = async () => {
      const f = fileIn.files[0]; fileIn.value = '';
      if (!f || !this.fb) return;
      try {
        const b = await this.fb.importFile(f);
        this.onImported?.();
        this.toast(`Montagem aberta: ${b.parts.length} peças, ${b.wires.length} fios` + (b.skipped.length ? ` (ignorei ${b.skipped.length} peça(s) desconhecida(s))` : ''));
      } catch (e) { this.toast(e.message || 'Não consegui abrir o arquivo'); }
    };
    this.toolbar.querySelector('.quality').onclick = () => this.onQuality?.();
    this.toolbar.querySelector('.clear').onclick = () => { this.stopStages(); if (this.mode === 'free' && this.wb.parts.size) this.fb?.commit(); this.wb.clear(); if (this.mode === 'free') this.wb.mode = 'free'; this.view.assembled = false; if (this.view.name === 'detail') this.renderDetail(); };
    this.toolbar.querySelector('.showcase').onclick = () => { this.stopStages(); this.view.assembled = false; this.onShowcase?.(); if (this.view.name === 'detail') this.renderDetail(); };
    this.tglL.onclick = () => this.togglePanel('l');
    this.tglR.onclick = () => this.togglePanel('r');
    this.selBar.querySelector('.srot').onclick = () => this.ix?.rotateSelected();
    this.selBar.querySelector('.sdel').onclick = () => this.ix?.deleteSelected();
    this.selBar.querySelector('.sinfo').onclick = () => { const t = this.ix?.selected?.inst?.type; if (t) this.showPartInfo(t); };
    this.partCard = h(`<div class="pcard" role="dialog" aria-label="O que é isso?"></div>`);
    this.root.appendChild(this.partCard);
    // phone/tablet: start with only the ideas sheet open; keep at most one open when crossing the breakpoint
    const fit = () => { if (MOBILE.matches && !this.left.classList.contains('collapsed') && !this.right.classList.contains('collapsed')) this.setPanel('l', false); this.syncSheets(); };
    MOBILE.addEventListener('change', fit);
    fit();
  }

  setPanel(side, open) {
    const p = side === 'l' ? this.left : this.right, t = side === 'l' ? this.tglL : this.tglR;
    p.classList.toggle('collapsed', !open);
    t.classList.toggle('c', !open);
  }

  togglePanel(side, open) {
    const p = side === 'l' ? this.left : this.right;
    const willOpen = open ?? p.classList.contains('collapsed');
    this.setPanel(side, willOpen);
    if (MOBILE.matches && willOpen) this.setPanel(side === 'l' ? 'r' : 'l', false);
    this.syncSheets();
    this.onLayout?.();
  }

  syncSheets() {
    const open = MOBILE.matches && (!this.left.classList.contains('collapsed') || !this.right.classList.contains('collapsed'));
    document.body.classList.toggle('sheet-open', open);
  }

  onSelect(sel) {
    const name = sel?.inst ? (sel.inst.label || PARTS_META[sel.inst.type]?.short || PARTS[sel.inst.type]?.name || 'Peça') : sel?.wire ? 'Fio' : '';
    this.selBar.classList.toggle('on', !!sel);
    this.selBar.querySelector('.srot').style.display = sel?.inst ? '' : 'none';
    this.selBar.querySelector('.sinfo').style.display = sel?.inst && PART_INFO[sel.inst.type] ? '' : 'none';
    this.selBar.querySelector('.sname').textContent = name;
  }

  panelInsets() {
    const open = (p) => !p.classList.contains('collapsed');
    if (MOBILE.matches) {
      const sheet = open(this.right) ? this.right : open(this.left) ? this.left : null;
      return { left: 0, right: 0, bottom: sheet ? Math.max(0, window.innerHeight - sheet.getBoundingClientRect().top) : 0 };
    }
    return {
      left: open(this.left) ? this.left.getBoundingClientRect().right : 0,
      right: open(this.right) ? window.innerWidth - this.right.getBoundingClientRect().left : 0,
      bottom: 0,
    };
  }

  setMode(m) {
    this.mode = m;
    document.body.classList.toggle('free', m === 'free');
    this.toolbar.querySelectorAll('.mode button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
    if (m === 'free') { this.wb.stopDemo(); this.stopStages(); }
    if (m !== 'free' && this.challenge) { this.challenge = null; if (this.view.name === 'detail') this.renderDetail(); }
    this.onMode?.(m);
    this.runCheck();
  }

  benchData() {
    return {
      parts: [...this.wb.parts.values()].map((i) => ({ uid: i.uid, type: i.type, board: i.parentBoard ? i.boardMap : null })),
      wires: this.wb.wires.map((w) => ({ a: [w.a.inst.uid, w.a.pin], b: [w.b.inst.uid, w.b.pin] })),
    };
  }

  // ------------------------------------------------------------ "Montagem em etapas" (LEGO-manual style)
  startStages() {
    this.challenge = null;
    const p = PROJECTS.find((x) => x.id === this.view.id);
    this.layout = buildLayout(p, this.view.board);
    if (this.mode === 'free') this.setMode('view');
    this.wb.loadLayout(this.layout, p, { animate: false });
    this.wb.beginStages();
    this.stages = { id: p.id, board: this.view.board, list: buildStages(this.layout), k: 0 };
    this.view.assembled = true;
    this.view.tab = 'steps';
    this.onAssembled?.();
    this.welcome.classList.add('off');
    if (MOBILE.matches) this.togglePanel?.('right', false);
    document.body.classList.add('staging');
    this.renderDetail();
    this.goStage(0);
  }
  goStage(k) {
    const S = this.stages; if (!S) return;
    k = Math.max(0, Math.min(S.list.length - 1, k));
    const back = k < S.k;
    S.k = k;
    const st = S.list[k];
    this.wb.showStage(S.list, k, { animate: !back });
    const bar = this.stageBar;
    bar.classList.add('on');
    bar.querySelector('.sgphase').textContent = st.phase;
    bar.querySelector('.sgcount').textContent = `Etapa ${k + 1} de ${S.list.length}`;
    const w = st.wires[0] != null ? this.layout.wires[st.wires[0]] : null;
    bar.querySelector('.sgtext').innerHTML = (w ? `<span class="sw" style="background:${WIRE_COLORS[w.color]}"></span>` : '') + esc(st.text);
    bar.querySelector('.sgbar i').style.width = Math.round(((k + 1) / S.list.length) * 100) + '%';
    bar.querySelector('.sgprev').disabled = k === 0;
    const next = bar.querySelector('.sgnext');
    next.classList.toggle('fin', !!st.final);
    next.textContent = st.final ? '✓' : '›';
    next.setAttribute('aria-label', st.final ? 'Concluir' : 'Próxima etapa');
    next.title = st.final ? 'Concluir' : 'Avançar (→)';
    this.markStageSteps(true);
    this.placeStageBar();
  }
  // centre the bar in the part of the scene not covered by the panels
  placeStageBar() {
    if (!this.stages || MOBILE.matches) { this.stageBar.style.left = this.stageBar.style.width = ''; return; }
    const { left, right } = this.panelInsets();
    const free = window.innerWidth - left - right;
    this.stageBar.style.width = Math.max(280, Math.min(600, free - 24)) + 'px';
    this.stageBar.style.left = left + free / 2 + 'px';
  }
  // follow along in the step list
  markStageSteps(scroll = false) {
    const S = this.stages; if (!S || this.view.id !== S.id) return;
    const st = S.list[S.k];
    let first = null;
    this.right.querySelectorAll('.st[data-i]').forEach((el) => {
      const i = +el.dataset.i;
      const cur = S.k === 0 ? L_isPrep(this.layout, i) : i === st.step && !st.final;
      el.classList.toggle('cur', cur);
      el.classList.toggle('past', !cur && (st.final || i < st.step));
      if (cur && !first) first = el;
    });
    if (scroll && first) first.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  stopStages(finished = false) {
    if (!this.stages) return;
    this.stages = null;
    this.stageBar.classList.remove('on');
    document.body.classList.remove('staging');
    this.wb.endStages();
    if (this.view.name === 'detail') this.renderDetail();
    if (finished) this.toast('Montagem completa! 🎉 Agora é só enviar o código.');
  }

  // ------------------------------------------------------------ "Monte você e eu confiro"
  startChallenge() {
    this.assemble();
    for (const w of [...this.wb.wires]) this.wb.removeWire(w);
    this.setMode('free');
    this.wb.mode = 'free';
    this.fb?.resetHistory?.();
    this.challenge = { id: this.view.id, board: this.view.board, result: null, hint: null };
    this.view.tab = 'steps';
    this.renderDetail();
    this.toast('Desafio: as peças estão no lugar. Agora ligue os fios!');
  }
  checkChallenge() {
    const c = this.challenge; if (!c) return;
    const { parts, wires } = this.benchData();
    c.result = compareBench(this.layout, parts, wires);
    c.hint = null;
    if (c.result.done) this.toast('Montagem perfeita! 🎉 Todas as ligações estão certas.');
    this.renderDetail();
  }
  challengeHint() {
    const c = this.challenge; if (!c) return;
    const { parts, wires } = this.benchData();
    const r = compareBench(this.layout, parts, wires);
    c.result = r;
    c.hint = r.wrong[0] ? { text: 'Primeiro, corrija isto: ' + r.wrong[0].text + '.', uids: r.wrong[0].uids } : r.missing[0] ? { text: r.missing[0].text + '.', uids: r.missing[0].uids } : null;
    this.renderDetail();
    if (c.hint) { this.onIssueHover?.(c.hint.uids, true); setTimeout(() => this.onIssueHover?.(c.hint?.uids || [], false), 2500); }
  }
  // live progress counter (does not reveal which wires are right)
  challengeProgress() {
    if (!this.challenge || this.view.name !== 'detail') return;
    const el = this.right.querySelector('.chal .cprog'); if (!el) return;
    const { parts, wires } = this.benchData();
    const r = compareBench(this.layout, parts, wires);
    el.textContent = `${r.okCount} de ${r.total} ligações feitas`;
    this.right.querySelector('.chal .cbar i').style.width = Math.round((r.okCount / r.total) * 100) + '%';
  }
  challengeBox() {
    const c = this.challenge, r = c.result;
    const box = h(`<div class="chal">
      <div class="ctitle">🧩 Desafio: monte você</div>
      <p>As peças já estão no lugar. Ligue os fios ${TOUCH.matches ? 'tocando' : 'clicando'} num pino e depois em outro. Os fios do passo a passo estão escondidos. Quando terminar, clique em <b>Conferir</b>.</p>
      <div class="cbar"><i></i></div><div class="cprog"></div>
      <div class="cbtns"><button class="btn primary sm ccheck">Conferir</button><button class="btn ghost sm chint">💡 Dica</button><button class="dundo cquit">Sair do desafio</button></div>
      ${c.hint ? `<div class="chintbox">💡 ${esc(c.hint.text)}</div>` : ''}
      ${r ? (r.done
        ? `<div class="cres ok">✓ Perfeito! ${r.total} de ${r.total} ligações certas e nenhum fio errado.</div>`
        : `<div class="cres">${r.okCount} de ${r.total} ligações certas${r.wrong.length ? ` · <b>${r.wrong.length} ${r.wrong.length > 1 ? 'fios misturados' : 'fio misturado'}</b>` : ''}.${r.wrong.length ? `<ul>${r.wrong.map((w) => `<li>${esc(w.text)}.</li>`).join('')}</ul>` : ''}${r.missing.length ? `<span class="cmiss">Ainda faltam ${r.missing.length}. Use a <b>Dica</b> se travar.</span>` : ''}</div>`) : ''}
    </div>`);
    box.querySelector('.ccheck').onclick = () => this.checkChallenge();
    box.querySelector('.chint').onclick = () => this.challengeHint();
    box.querySelector('.cquit').onclick = () => { this.assemble(); this.toast('Desafio encerrado: a montagem completa voltou.'); };
    return box;
  }

  // Free mode: look for wiring mistakes on the bench and list them above the scene.
  runCheck() {
    const el = this.issuesEl;
    if (this.mode !== 'free' || !this.wb.parts.size) { el.innerHTML = ''; el.className = 'issues'; return; }
    const { parts, wires } = this.benchData();
    let issues = [];
    try { issues = checkBench(parts, wires); } catch (e) { console.warn('checkBench', e); }
    const errs = issues.filter((i) => i.level === 'erro').length;
    const open = el.classList.contains('open');
    el.className = 'issues on ' + (errs ? 'bad' : issues.length ? 'warn' : 'ok') + (open && issues.length ? ' open' : '');
    if (!issues.length) { el.innerHTML = `<div class="sum">✓ Nenhum erro na montagem</div>`; return; }
    el.innerHTML = `<button class="sum">${errs ? '⛔' : '⚠'} ${issues.length} ${issues.length > 1 ? 'possíveis erros' : 'possível erro'} na montagem <span>${open ? 'ocultar' : 'ver'}</span></button><div class="list">${issues.map((i, k) => `<div class="it ${i.level}" data-k="${k}"><b>${i.level === 'erro' ? 'Erro' : 'Atenção'}</b>${esc(i.msg)}</div>`).join('')}</div>`;
    el.querySelector('.sum').onclick = () => { el.classList.toggle('open'); this.runCheck(); };
    el.querySelectorAll('.it').forEach((d) => {
      const it = issues[+d.dataset.k];
      d.onmouseenter = () => this.onIssueHover?.(it.uids, true);
      d.onmouseleave = () => this.onIssueHover?.(it.uids, false);
    });
  }

  undo() { if (this.fb?.undo()) this.toast('Desfeito'); }
  redo() { if (this.fb?.redo()) this.toast('Refeito'); }
  syncHistory() {
    this.toolbar.querySelector('.undo').disabled = !this.fb?.canUndo;
    this.toolbar.querySelector('.redo').disabled = !this.fb?.canRedo;
  }

  toast(msg, action) {
    this.toastEl.textContent = msg;
    if (action) {
      const b = document.createElement('button');
      b.className = 'tact'; b.textContent = action.label;
      b.onclick = () => { this.toastEl.classList.remove('on'); action.fn(); };
      this.toastEl.append(' ', b);
    }
    this.toastEl.classList.add('on');
    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.toastEl.classList.remove('on'), action ? 7000 : 2200);
  }

  showTip(x, y, html) {
    if (!html) { this.tip.classList.remove('on'); return; }
    this.tip.innerHTML = html;
    this.tip.style.left = x + 'px';
    this.tip.style.top = y + 'px';
    this.tip.classList.add('on');
  }

  emitInv() { this.onInventory?.(this.inv); }

  // ------------------------------------------------------------ inventory
  renderInventory() {
    const list = this.left.querySelector('.inv');
    list.innerHTML = '';
    const groups = {};
    for (const [id, def] of Object.entries(PARTS)) {
      if (this.query && !(def.name + ' ' + (def.short || '') + ' ' + def.desc).toLowerCase().includes(this.query)) continue;
      (groups[def.category] ||= []).push([id, def]);
    }
    for (const cat of CAT_ORDER) {
      if (!groups[cat]) continue;
      list.appendChild(h(`<div class="cat">${cat}</div>`));
      for (const [id, def] of groups[cat]) {
        const q = this.inv[id] || 0;
        const el = h(`<div class="item ${q ? 'owned' : ''}" title="${esc(def.desc)}">
          <button class="th" title="O que é isso?" aria-label="O que é ${esc(def.name)}?">${this.thumbs[id] ? `<img src="${this.thumbs[id]}" alt="">` : ''}<i>?</i></button>
          <div><div class="nm">${esc(def.name)}</div><div class="ds">${esc(def.desc)}</div></div>
          <div class="step"><button class="m" aria-label="menos">−</button><span>${q}</span><button class="p" aria-label="mais">+</button></div>
          <button class="add" title="Colocar na bancada">+</button>
          ${VARIANTS[id] ? `<button class="vtoggle" data-id="${id}" aria-expanded="${this.openDetail.has(id)}">${this.openDetail.has(id) ? '▾' : '▸'} ${id === 'led' ? 'cores' : id === 'resistor' ? 'valores' : 'tipo'}${this.detailSummary(id)}</button>` : ''}
        </div>`);
        const set = (v) => { this.inv[id] = Math.max(0, v); if (!this.inv[id]) delete this.inv[id]; this.trimDetail(); this.saveDetail(); this.saveInv(); this.renderInventory(); this.renderIdeas(); this.emitInv(); };
        el.querySelector('.m').onclick = () => set(q - 1);
        el.querySelector('.p').onclick = () => set(q + 1);
        el.querySelector('.add').onclick = (e) => { e.stopPropagation(); this.onAddPart?.(id); };
        el.querySelector('.th').onclick = (e) => { e.stopPropagation(); this.showPartInfo(id); };
        list.appendChild(el);
        if (VARIANTS[id]) {
          el.querySelector('.vtoggle').onclick = () => { this.openDetail.has(id) ? this.openDetail.delete(id) : this.openDetail.add(id); this.renderInventory(); };
          if (this.openDetail.has(id)) list.appendChild(this.variantRows(id));
        }
      }
    }
    const kinds = Object.keys(this.inv).length;
    const total = Object.values(this.inv).reduce((a, b) => a + b, 0);
    const ready = this.match().filter((m) => m.ready).length;
    this.left.querySelector('.foot').innerHTML = `<span><b>${total}</b> peças · ${kinds} tipos</span><span><b>${ready}</b> projetos prontos</span>`;
    this.welcome.classList.toggle('off', kinds > 0 || this.wb.parts.size > 0);
  }

  // ------------------------------------------------------------ ideas list
  renderIdeas() {
    if (this.view.name === 'detail') { this.renderDetail(); return; }
    if (this.view.name === 'glossary') { this.renderGlossary(); return; }
    if (this.view.name === 'upload') { this.renderUpload(); return; }
    const wrap = this.right.querySelector('.rwrap');
    const matches = this.match();
    // nothing marked yet: easiest first (a beginner opening the app should see the blink, not the Wi-Fi thermometer)
    if (!Object.keys(this.inv).length) matches.sort((a, b) => a.project.level - b.project.level || parseInt(a.project.time) - parseInt(b.project.time));
    const allReady = matches.filter((m) => m.ready).length, allNear = matches.filter((m) => !m.ready && m.missingCount <= 2).length;
    const empty = !Object.keys(this.inv).length;
    const F = (this.ideaFilter ||= { q: '', theme: '', level: 0 });
    wrap.innerHTML = '';
    wrap.appendChild(h(`<div class="rhead"><button class="glink" title="O que quer dizer GND, PWM, I2C…">📖 Glossário</button><h2>Ideias para montar</h2><div class="sub">${empty ? 'Marque suas peças para ver o que dá para fazer' : `${allReady} prontos para montar · ${allNear} a 1–2 peças`}</div></div>`));
    wrap.querySelector('.glink').onclick = () => this.openGlossary();
    const finder = h(`<div class="finder">
      <div class="search">${ICON.search}<input type="search" placeholder="Buscar ideia, peça ou tema…" aria-label="Buscar ideias" /></div>
      <div class="themes" role="group" aria-label="Temas">${THEMES.map((t) => `<button class="chip sm" data-t="${t.id}">${t.label}</button>`).join('')}</div>
      <div class="levels" role="group" aria-label="Nível">${Object.entries(LEVELS).map(([l, name]) => `<button class="chip sm" data-l="${l}"><span class="lvl">${[1, 2, 3].map((i) => `<i class="${i <= +l ? 'on' : ''}"></i>`).join('')}</span>${name}</button>`).join('')}<button class="clearf">Limpar filtros</button></div>
    </div>`);
    const trail = this.trailCard();
    wrap.appendChild(trail);
    wrap.appendChild(finder);
    const tabs = h(`<div class="tabs"></div>`);
    wrap.appendChild(tabs);
    const list = h(`<div class="ideas scroll"></div>`);
    wrap.appendChild(list);
    const input = finder.querySelector('input');
    input.value = F.q;
    input.oninput = () => { F.q = input.value; fill(); };
    input.onkeydown = (e) => { if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; F.q = ''; fill(); } };
    finder.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { F.theme = F.theme === b.dataset.t ? '' : b.dataset.t; fill(); }));
    finder.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { F.level = F.level === +b.dataset.l ? 0 : +b.dataset.l; fill(); }));
    finder.querySelector('.clearf').onclick = () => { this.ideaFilter = { q: '', theme: '', level: 0 }; this.renderIdeas(); };
    const fill = () => {
      finder.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', F.theme === b.dataset.t));
      finder.querySelectorAll('[data-l]').forEach((b) => b.classList.toggle('on', F.level === +b.dataset.l));
      finder.querySelector('.clearf').classList.toggle('off', !hasFilters(F));
      trail.classList.toggle('off', hasFilters(F));
      const found = filterIdeas(matches, F);
      const ready = found.filter((m) => m.ready), near = found.filter((m) => !m.ready && m.missingCount <= 2);
      const shown = this.filter === 'ready' ? ready : this.filter === 'near' ? near : found;
      tabs.innerHTML = '';
      for (const [k, label] of [['all', `Todos ${found.length}`], ['ready', `Prontos ${ready.length}`], ['near', `Quase ${near.length}`]]) {
        const b = h(`<button class="chip ${this.filter === k ? 'on' : ''}">${label}</button>`);
        b.onclick = () => { this.filter = k; fill(); };
        tabs.appendChild(b);
      }
      list.innerHTML = '';
      if (!shown.length) {
        const why = hasFilters(F) && !found.length
          ? `Nenhuma ideia com ${F.q.trim() ? `“${esc(F.q.trim())}”` : 'esses filtros'}. Tente outra palavra ou <a href="#" class="clr">limpe os filtros</a>.`
          : this.filter === 'ready' ? 'Adicione peças à esquerda. Com uma placa, uma protoboard, LEDs e resistores já dá para começar.' : 'Tente outro filtro.';
        const el = h(`<div class="empty"><b>Nada aqui ainda</b>${why}</div>`);
        el.querySelector('.clr')?.addEventListener('click', (e) => { e.preventDefault(); this.ideaFilter = { q: '', theme: '', level: 0 }; this.renderIdeas(); });
        list.appendChild(el);
      }
      for (const m of shown) list.appendChild(card(m));
    };
    const card = (m) => {
      const p = m.project;
      const st = m.ready ? '<span class="status ok">Dá pra montar</span>' : m.missingCount <= 2 ? `<span class="status near">Falta ${m.missingCount}</span>` : `<span class="status far">Falta ${m.missingCount}</span>`;
      const miss = !m.ready && !empty ? `<div class="miss">Falta: ${m.missing.map((x) => missName(x)).join(', ')}</div>` : '';
      const card = h(`<button class="card">
        <div class="top"><h3>${esc(p.name)}</h3>${st}</div>
        <p>${esc(p.summary)}</p>
        <div class="meta"><span class="lvl">${[1, 2, 3].map((i) => `<i class="${i <= p.level ? 'on' : ''}"></i>`).join('')}</span><span>${p.time}</span><span>${projectBoards(p).map((b) => PARTS_META[b].short).join(' · ')}</span>${this.done.has(p.id) ? '<span class="badge done">✓ Concluído</span>' : trailIndex(p.id) ? `<span class="badge trail">Trilha · ${trailIndex(p.id)}</span>` : ''}</div>
        ${miss}
      </button>`);
      card.onclick = () => this.openProject(p.id);
      return card;
    };
    fill();
  }

  detailSummary(id) {
    const d = this.detail[id]; if (!d) return '';
    const total = this.inv[id] || 0, spec = Object.values(d).reduce((a, b) => a + b, 0);
    return ` · ${spec} de ${total} ${id === 'buzzer' ? 'definido' : 'definidos'}`;
  }
  variantRows(id) {
    const d = this.detail[id] || {};
    const total = this.inv[id] || 0, spec = Object.values(d).reduce((a, b) => a + b, 0);
    const box = h(`<div class="vrows">
      ${VARIANTS[id].map((v) => `<div class="vrow" data-v="${v.id}">${v.color ? `<i style="background:${v.color}"></i>` : ''}<span><b>${esc(v.label)}</b>${v.hint ? `<small>${esc(v.hint)}</small>` : ''}</span><div class="step"><button class="m" aria-label="menos">−</button><span>${d[v.id] || 0}</span><button class="p" aria-label="mais">+</button></div></div>`).join('')}
      <div class="vnote">${total - spec > 0 ? `${total - spec} sem ${id === 'led' ? 'cor' : id === 'resistor' ? 'valor' : 'tipo'} definido: contam como “qualquer um”.` : 'Tudo definido: o “Você tem tudo” confere cor e valor.'}</div>
    </div>`);
    box.querySelectorAll('.vrow').forEach((row) => {
      const v = row.dataset.v;
      const set = (n) => {
        const cur = { ...(this.detail[id] || {}) };
        cur[v] = Math.max(0, n); if (!cur[v]) delete cur[v];
        const sum = Object.values(cur).reduce((a, b) => a + b, 0);
        if (Object.keys(cur).length) this.detail[id] = cur; else delete this.detail[id];
        if (sum > (this.inv[id] || 0)) this.inv[id] = sum; // detailing more than the total raises the total
        this.saveDetail(); this.saveInv(); this.renderInventory(); this.renderIdeas(); this.emitInv();
      };
      row.querySelector('.m').onclick = () => set((d[v] || 0) - 1);
      row.querySelector('.p').onclick = () => set((d[v] || 0) + 1);
    });
    return box;
  }

  // ------------------------------------------------------------ "O que é isso?" part card
  showPartInfo(type) {
    const info = PART_INFO[type], meta = PARTS_META[type];
    if (!info || !meta) return;
    const seen = new Set();
    const c = this.partCard;
    c.innerHTML = `<button class="pclose" aria-label="Fechar">×</button>
      <div class="ptop">${this.thumbs[type] ? `<img src="${this.thumbs[type]}" alt="">` : ''}<div><small>O que é isso?</small><h3>${esc(meta.name)}</h3></div></div>
      <p>${markTerms(esc(info.what), seen)}</p>
      <div class="plabel">Qual perna é qual</div>
      <ul>${info.legs.map((l) => `<li>${markTerms(esc(l), seen)}</li>`).join('')}</ul>
      <div class="warn">${ICON.warn}<span>${markTerms(esc(info.care), seen)}</span></div>`;
    c.querySelector('.pclose').onclick = () => this.hidePartInfo();
    c.classList.add('on');
    this.placePartCard();
  }
  hidePartInfo() { this.partCard.classList.remove('on'); }
  placePartCard() {
    if (MOBILE.matches) { this.partCard.style.left = ''; return; }
    const { left } = this.panelInsets();
    this.partCard.style.left = (left + 14) + 'px';
  }

  // ------------------------------------------------------------ glossary
  openGlossary() { this.prevView = this.view.name === 'detail' || this.view.name === 'list' ? this.view : this.prevView; this.view = { name: 'glossary' }; this.renderGlossary(); }
  openUpload(board = 'uno') { this.prevView = this.view.name === 'detail' || this.view.name === 'list' ? this.view : this.prevView; this.view = { name: 'upload', board }; this.renderUpload(); }
  pageBack() { this.view = this.prevView?.name === 'detail' ? this.prevView : { name: 'list' }; this.view.name === 'detail' ? this.renderDetail() : this.renderIdeas(); }

  renderUpload() {
    const wrap = this.right.querySelector('.rwrap');
    const b = this.view.board;
    wrap.innerHTML = '';
    const back = this.prevView?.name === 'detail' ? 'Voltar ao projeto' : 'Todas as ideias';
    const seen = new Set();
    const el = h(`<div class="gloss upl">
      <div class="dhead"><button class="back">${ICON.back} ${back}</button><h2>Primeiro upload</h2>
        <p>Como mandar o código do computador para a placa. Você só precisa fazer a instalação uma vez.</p>
        <div class="seg boards">${['uno', 'nano', 'esp32'].map((k) => `<button data-b="${k}" class="${k === b ? 'on' : ''}">${PARTS_META[k].short}</button>`).join('')}</div>
      </div>
      <ol class="ulist">${firstUploadSteps(b).map((st) => `<li><b>${esc(st.title)}</b><span>${markTerms(esc(st.text), seen)}</span>${st.warn ? `<div class="warn">${ICON.warn}<span>${markTerms(esc(st.warn), seen)}</span></div>` : ''}</li>`).join('')}</ol>
      <div class="learn" style="margin:0 16px 18px">Deu certo? Volte ao projeto e clique em <b>"Concluí este projeto"</b>. Deu errado? A aba <b>"Não funcionou?"</b> de cada projeto lista os erros mais comuns.</div>
    </div>`);
    el.querySelector('.back').onclick = () => this.pageBack();
    el.querySelectorAll('.boards button').forEach((x) => (x.onclick = () => { this.view.board = x.dataset.b; this.renderUpload(); }));
    wrap.appendChild(el);
    wrap.scrollTop = 0;
  }

  renderGlossary() {
    const wrap = this.right.querySelector('.rwrap');
    wrap.innerHTML = '';
    const back = this.prevView?.name === 'detail' ? 'Voltar ao projeto' : 'Todas as ideias';
    const el = h(`<div class="gloss">
      <div class="dhead"><button class="back">${ICON.back} ${back}</button><h2>Glossário</h2><p>As palavras que aparecem no passo a passo, explicadas em uma linha. No passo a passo, as palavras com <span class="gl demo">sublinhado pontilhado</span> mostram a explicação ao passar o mouse ou tocar.</p></div>
      <dl class="glist">${GLOSSARY.map((g) => `<div><dt>${esc(g.term)}</dt><dd>${esc(g.def)}</dd></div>`).join('')}</dl>
    </div>`);
    el.querySelector('.back').onclick = () => this.pageBack();
    wrap.appendChild(el);
    wrap.scrollTop = 0;
  }

  // floating explanation for a marked word (hover on PC, tap on phones, focus with the keyboard)
  setupGlossaryTips() {
    const tip = (this.glTip = h(`<div class="gltip" role="tooltip"></div>`));
    this.root.appendChild(tip);
    let cur = null;
    const show = (el) => {
      const g = GLOSSARY[+el.dataset.g]; if (!g) return;
      cur = el;
      tip.innerHTML = `<b>${esc(g.term)}</b>${esc(g.def)}`;
      tip.classList.add('on');
      const r = el.getBoundingClientRect(), tw = Math.min(280, window.innerWidth - 16);
      tip.style.width = tw + 'px';
      tip.style.left = Math.max(8, Math.min(window.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2)) + 'px';
      const below = r.bottom + 8, th = tip.offsetHeight;
      tip.style.top = (below + th > window.innerHeight - 8 ? r.top - th - 8 : below) + 'px';
    };
    const hide = () => { cur = null; tip.classList.remove('on'); };
    for (const panel of [this.left, this.right, this.partCard]) {
      panel.addEventListener('mouseover', (e) => { const el = e.target.closest?.('.gl[data-g]'); if (el) show(el); });
      panel.addEventListener('mouseout', (e) => { if (e.target.closest?.('.gl[data-g]')) hide(); });
      panel.addEventListener('focusin', (e) => { const el = e.target.closest?.('.gl[data-g]'); if (el) show(el); });
      panel.addEventListener('focusout', hide);
      // capture: a tap on a word must not also tick the step it is in
      panel.addEventListener('click', (e) => { const el = e.target.closest?.('.gl[data-g]'); if (!el) return; e.stopPropagation(); e.preventDefault(); cur === el ? hide() : show(el); }, true);
      panel.addEventListener('scroll', hide, true);
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hide(); this.hidePartInfo(); } });
  }

  // ------------------------------------------------------------ "Comece por aqui" trail
  trailCard() {
    const prog = trailProgress(this.done);
    const pct = Math.round((prog.doneCount / prog.total) * 100);
    const nextName = prog.next && PROJECTS.find((x) => x.id === prog.next.id).name;
    const cta = prog.finished ? 'Trilha completa! 🎉' : prog.doneCount ? `Continuar: ${esc(nextName)}` : `Começar: ${esc(nextName)}`;
    let stage = -1;
    const items = prog.steps.map((s) => {
      const name = PROJECTS.find((x) => x.id === s.id).name;
      const head = s.stage !== stage ? `<div class="tstage">${esc(s.stageTitle)}</div>` : '';
      stage = s.stage;
      return `${head}<button class="titem ${s.done ? 'done' : ''} ${prog.next?.id === s.id ? 'next' : ''}" data-id="${s.id}"><span class="tn">${s.done ? '✓' : s.n}</span><span class="tt"><b>${esc(name)}</b><small>${esc(s.lesson)}</small></span></button>`;
    }).join('');
    const el = h(`<section class="trail ${this.trailOpen ? 'open' : ''}" aria-label="Comece por aqui">
      <div class="thead">
        <div><h3>Comece por aqui</h3><p>${prog.doneCount ? `${prog.doneCount} de ${prog.total} projetos feitos` : 'Nunca mexeu com Arduino? Siga esta ordem: cada projeto ensina uma coisa nova.'}</p></div>
        <span class="tcount">${prog.doneCount}/${prog.total}</span>
      </div>
      <div class="tbar" role="progressbar" aria-valuenow="${prog.doneCount}" aria-valuemin="0" aria-valuemax="${prog.total}"><i style="width:${pct}%"></i></div>
      <div class="tactions">
        <button class="btn primary sm tgo" ${prog.finished ? 'disabled' : ''}>${cta} ${prog.finished ? '' : '→'}</button>
        <button class="tmore" aria-expanded="${this.trailOpen}">${this.trailOpen ? 'Esconder etapas' : `Ver as ${prog.total} etapas`}</button>
      </div>
      <div class="tlist">${items}</div>
      <button class="tfirst">🚀 Nunca enviou um código para a placa? Comece por este guia</button>
    </section>`);
    el.querySelector('.tgo').onclick = () => prog.next && this.openProject(prog.next.id);
    el.querySelector('.tmore').onclick = () => { this.trailOpen = !this.trailOpen; el.classList.toggle('open', this.trailOpen); el.querySelector('.tmore').textContent = this.trailOpen ? 'Esconder etapas' : `Ver as ${prog.total} etapas`; el.querySelector('.tmore').setAttribute('aria-expanded', this.trailOpen); };
    el.querySelectorAll('.titem').forEach((b) => (b.onclick = () => this.openProject(b.dataset.id)));
    el.querySelector('.tfirst').onclick = () => this.openUpload(Object.keys(this.inv).find((k) => BOARDS[k]) || 'uno');
    el.querySelector('.tfirst').hidden = prog.doneCount > 0;
    return el;
  }

  doneBox(p) {
    const isDone = this.done.has(p.id);
    const nx = trailIndex(p.id) ? nextAfter(p.id, this.done) : null;
    const nxName = nx && PROJECTS.find((x) => x.id === nx.id).name;
    const box = h(`<div class="donebox ${isDone ? 'is-done' : ''}">
      ${isDone
        ? `<div class="dmsg">✓ Você concluiu este projeto.</div>${nx ? `<button class="btn primary sm dnext">Próximo da trilha: ${esc(nxName)} →</button>` : ''}<button class="dundo">Desmarcar</button>`
        : `<div class="dmsg">Montou, enviou o código e funcionou?</div><button class="btn primary sm dmark">✓ Concluí este projeto</button><button class="dundo dguide">Não sei enviar o código para a placa</button>`}
    </div>`);
    box.querySelector('.dmark')?.addEventListener('click', () => { this.toggleDone(p.id); this.renderDetail(); });
    box.querySelector('.dundo')?.addEventListener('click', () => { this.toggleDone(p.id); this.renderDetail(); });
    box.querySelector('.dnext')?.addEventListener('click', () => this.openProject(nx.id));
    box.querySelector('.dguide')?.addEventListener('click', () => this.openUpload(this.view.board));
    return box;
  }

  // ------------------------------------------------------------ detail
  openProject(id, { assemble = true } = {}) {
    const p = PROJECTS.find((x) => x.id === id);
    const boards = projectBoards(p);
    const owned = boards.filter((b) => this.inv[b]);
    this.view = { name: 'detail', id, board: owned[0] || boards[0], tab: 'steps', assembled: false };
    this.doneSteps.clear();
    if (assemble) this.assemble();
    else this.renderDetail();
  }

  assemble() {
    this.challenge = null;
    if (this.stages) { this.stages = null; this.stageBar.classList.remove('on'); document.body.classList.remove('staging'); }
    const p = PROJECTS.find((x) => x.id === this.view.id);
    this.layout = buildLayout(p, this.view.board);
    if (this.mode === 'free') this.setMode('view');
    this.wb.loadLayout(this.layout, p);
    this.view.assembled = true;
    this.doneSteps.clear();
    this.onAssembled?.();
    this.renderDetail();
    this.welcome.classList.add('off');
  }

  renderDetail() {
    const v = this.view;
    const p = PROJECTS.find((x) => x.id === v.id);
    const B = BOARDS[v.board];
    const m = this.match().find((x) => x.project.id === p.id);
    if (!this.layout || this.layout.projectId !== p.id || this.layout.boardId !== v.board) this.layout = buildLayout(p, v.board);
    const L = this.layout;
    const wrap = this.right.querySelector('.rwrap');
    // keep the scroll position only when re-rendering the same project (phones scroll the whole sheet)
    const same = this._detailKey === p.id;
    this._detailKey = p.id;
    const scrollTop = same ? wrap.querySelector('.dbody')?.scrollTop || 0 : 0, wrapTop = same ? wrap.scrollTop : 0;
    wrap.innerHTML = '';
    const tIdx = trailIndex(p.id);
    const st = m.ready ? '<span class="status ok">Você tem tudo</span>' : `<span class="status near">Falta: ${m.missing.map((x) => missName(x)).join(', ')}</span>`;
    const head = h(`<div class="dhead">
      <button class="back">${ICON.back} Todas as ideias</button>
      <h2>${esc(p.name)}${this.done.has(p.id) ? ' <span class="badge done">✓ Concluído</span>' : ''}</h2>
      <p>${esc(p.summary)}</p>
      ${tIdx ? `<div class="tstrip"><b>Comece por aqui · passo ${tIdx} de ${TRAIL.length}</b><span>${esc(TRAIL[tIdx - 1].lesson)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="seg boards">${projectBoards(p).map((b) => `<button data-b="${b}" class="${b === v.board ? 'on' : ''}">${PARTS_META[b].short}${this.inv[b] ? '' : ' <span class="no">não tenho</span>'}</button>`).join('')}</div>
        ${st}
      </div>
      <div class="actions">
        <button class="btn primary build">${ICON.build} ${v.assembled ? 'Remontar' : 'Montar'}</button>
        <button class="btn ghost stagebtn ${this.stages ? 'on' : ''}" title="Como num manual de LEGO: cada clique na seta coloca a próxima peça ou fio.">🧱 Etapas</button>
        <button class="btn ghost chalbtn" title="As peças aparecem no lugar e você liga os fios. Depois o app confere.">🧩 Desafio</button>
        ${p.demo ? `<button class="btn ghost demo ${this.wb.demoOn ? 'on' : ''}" ${v.assembled ? '' : 'disabled style="opacity:.4"'}>${this.wb.demoOn ? ICON.stop + ' Parar' : ICON.play + ' Simular'}</button>` : ''}
      </div>
    </div>`);
    head.querySelector('.back').onclick = () => { this.stopStages(); this.view = { name: 'list' }; this._detailKey = null; this.wb.stopDemo(); this.renderIdeas(); };
    head.querySelectorAll('.boards button').forEach((b) => (b.onclick = () => { v.board = b.dataset.b; this.assemble(); }));
    head.querySelector('.build').onclick = () => this.assemble();
    head.querySelector('.chalbtn').onclick = () => this.startChallenge();
    head.querySelector('.stagebtn').onclick = () => (this.stages ? this.stopStages() : this.startStages());
    const demoBtn = head.querySelector('.demo');
    if (demoBtn) demoBtn.onclick = () => { if (!v.assembled) return; this.stopStages(); this.wb.demoOn ? this.wb.stopDemo() : this.wb.startDemo(); this.renderDetail(); };
    wrap.appendChild(head);

    const tabs = h(`<div class="dtabs">${[['steps', 'Passo a passo'], ['code', 'Código'], ['parts', 'Peças'], ['help', 'Não funcionou?']].map(([k, l]) => `<button data-t="${k}" class="${v.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`);
    tabs.querySelectorAll('button').forEach((b) => (b.onclick = () => { v.tab = b.dataset.t; this.renderDetail(); }));
    wrap.appendChild(tabs);
    const body = h(`<div class="dbody scroll"></div>`);
    wrap.appendChild(body);

    const notes = [...L.notes, ...((p.boardNotes || {})[v.board] || [])];
    const sketch = () => {
      const pins = Object.fromEntries(Object.entries(L.pinMap).map(([k, val]) => [k, B.code(val)]));
      return { code: p.code(pins, { ...B, esp: !!B.esp }), libs: projectLibs(p, { ...B, esp: !!B.esp }) };
    };
    const inChallenge = this.challenge && this.challenge.id === p.id && this.challenge.board === v.board;
    if (v.tab === 'steps') {
      if (inChallenge) body.appendChild(this.challengeBox());
      const seen = new Set(); // glossary: mark each term once per page
      body.appendChild(h(`<div class="learn"><b>O que você aprende:</b> ${markTerms(esc(p.learn), seen)}</div>`));
      for (const n of notes) body.appendChild(h(`<div class="warn">${ICON.warn}<span>${markTerms(esc(n), seen)}</span></div>`));
      body.appendChild(h(`<div class="ptip">💡 ${MOBILE.matches ? 'Toque' : 'Clique'} numa peça na bancada para ver o que ela é e qual perna é qual.</div>`));
      let phase = '';
      let hidden = 0;
      L.steps.forEach((s, i) => {
        if (inChallenge && s.wire) { hidden++; return; } // challenge: the wiring is the exercise
        if (s.phase !== phase) { phase = s.phase; body.appendChild(h(`<div class="phase">${phase}</div>`)); }
        const sw = s.wire ? `<span class="sw" style="background:${WIRE_COLORS[s.wire.color]}"></span>` : '';
        const el = h(`<div class="st ${this.doneSteps.has(i) ? 'done' : ''}" data-i="${i}"><div class="n">${this.doneSteps.has(i) ? '✓' : i + 1}</div><div class="t">${sw}${markTerms(esc(s.text), seen)}</div></div>`);
        el.onmouseenter = () => this.onStepHover?.(s, true);
        el.onmouseleave = () => this.onStepHover?.(s, false);
        el.onclick = () => {
          if (this.stages) { const k = this.stages.list.findIndex((x) => x.step === i && !x.final); if (k >= 0) return this.goStage(k); }
          this.doneSteps.has(i) ? this.doneSteps.delete(i) : this.doneSteps.add(i); this.renderDetail();
        };
        body.appendChild(el);
      });
      if (hidden) body.appendChild(h(`<div class="ptip">🔒 ${hidden} ligações escondidas durante o desafio.</div>`));
      body.appendChild(this.doneBox(p));
      if (inChallenge) this.challengeProgress();
      this.markStageSteps();
    } else if (v.tab === 'help') {
      const { code, libs } = sketch();
      body.appendChild(h(`<div class="learn">Montou e não funcionou? Normal — acontece com todo mundo. Veja os erros mais comuns, do mais provável para o menos. Passe o mouse num item para ver a peça na bancada. Não entendeu uma palavra? <button class="glink2">📖 Abra o glossário</button></div>`));
      body.querySelector('.glink2').onclick = () => this.openGlossary();
      const tsSeen = new Set();
      for (const g of troubleshoot(p, L, v.board, code, libs)) {
        body.appendChild(h(`<div class="phase">${esc(g.title)}</div>`));
        for (const it of g.items) {
          const el = h(`<details class="ts"><summary>${esc(it.sym)}</summary><ul>${it.fix.map((f) => `<li>${markTerms(esc(f), tsSeen)}</li>`).join('')}</ul></details>`);
          if (it.part) { el.onmouseenter = () => this.onStepHover?.({ part: it.part }, true); el.onmouseleave = () => this.onStepHover?.({ part: it.part }, false); }
          body.appendChild(el);
        }
      }
    } else if (v.tab === 'code') {
      const { code, libs } = sketch();
      const bar = h(`<div class="codebar"><span style="color:var(--muted);font-size:12px">${p.id}.ino · ${B.name}</span><button class="copy">${ICON.copy} Copiar código</button></div>`);
      bar.querySelector('.copy').onclick = async (e) => {
        try { await navigator.clipboard.writeText(code); } catch { const ta = document.createElement('textarea'); ta.value = code; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
        e.currentTarget.classList.add('done'); e.currentTarget.innerHTML = '✓ Copiado';
      };
      body.appendChild(bar);
      const first = h(`<button class="firstup">🚀 Primeira vez enviando um código para a placa? <b>Veja o passo a passo</b></button>`);
      first.onclick = () => this.openUpload(v.board);
      body.appendChild(first);
      if (libs.length) body.appendChild(h(`<div class="libs">Instale pelo Gerenciador de Bibliotecas: ${libs.map((l) => `<code>${esc(l)}</code>`).join(' ')}</div>`));
      if (B.esp) body.appendChild(h(`<div class="libs">Placa: instale "esp32 by Espressif" no Gerenciador de Placas.</div>`));
      const pre = document.createElement('pre'); pre.className = 'code'; pre.innerHTML = highlightCpp(code);
      body.appendChild(pre);
    } else {
      const need = projectNeeds(p, v.board); // board-specific (ESP32 adds the HC-SR04 divider resistors)
      const rows = Object.entries({ [v.board]: 1, ...need }).map(([id, n]) => {
        const have = this.inv[id] || 0;
        return `<div class="row"><img src="${this.thumbs[id] || ''}" alt=""><div>${esc(PARTS[id].name)}${id === 'resistor' ? `<small style="display:block;color:var(--muted)">${esc([...new Set(L.parts.filter((x) => x.type === 'resistor').map((x) => (x.opts.ohms >= 1000 ? x.opts.ohms / 1000 + ' kΩ' : x.opts.ohms + ' Ω')))].join(' · '))}</small>` : ''}</div><span class="q ${have >= n ? 'ok' : 'no'}">${have}/${n}</span></div>`;
      }).join('');
      body.appendChild(h(`<div class="needs">${rows}${jumperRows(this.wb, L)}</div>`));
      const pm = Object.entries(L.pinMap).map(([sig, pin]) => `<div><span>${esc(sig)}</span><code>${esc(pinPretty(v.board, pin))}</code></div>`).join('');
      body.appendChild(h(`<div class="pinmap">${pm}</div>`));
    }
    body.scrollTop = scrollTop;
    wrap.scrollTop = wrapTop;
  }
}

const L_isPrep = (L, i) => L.steps[i]?.phase === 'Preparação';

function missName(x) {
  if (x.id === 'mcu') return 'uma placa (' + x.options.map((b) => PARTS_META[b].short).join('/') + ')';
  if (x.variant) return `${VARIANT_NAME[x.id](x.variant)}${x.n > 1 ? ' ×' + x.n : ''}`;
  return `${PARTS_META[x.id].short}${x.n > 1 ? ' ×' + x.n : ''}`;
}

// Count jumper types from the pin kinds at each end: female/hole take a male plug, male pins take a female plug.
function jumperRows(wb, L) {
  const counts = {};
  const assembled = wb.layout === L && wb.wires.length;
  if (!assembled) return `<div class="row"><div></div><div style="color:var(--muted)">Jumpers</div><span class="q">${L.wires.length}</span></div>`;
  const endOf = (ref) => { const k = ref.inst.pins[ref.pin].kind; return k === 'male' ? 'fêmea' : k === 'hole' || k === 'female' ? 'macho' : null; };
  for (const w of wb.wires) {
    const ends = [endOf(w.a), endOf(w.b)].filter(Boolean).sort();
    if (ends.length < 2) continue; // soldered / screw-terminal leads
    const key = ends[0] === ends[1] ? `${ends[0]}-${ends[0]}` : 'macho-fêmea';
    counts[key] = (counts[key] || 0) + 1;
  }
  return Object.entries(counts).map(([k, n]) => `<div class="row"><div></div><div style="color:var(--muted)">Jumpers ${k}</div><span class="q">${n}</span></div>`).join('');
}
