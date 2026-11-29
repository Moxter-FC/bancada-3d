// Free-mode persistence: undo/redo history (snapshots), autosave to localStorage, export/import .json.
import { PARTS } from './parts/index.js';
import { validateBench } from './catalog/benchfile.js';

const SAVE_KEY = 'bancada.livre.v1';
const MAX_HISTORY = 80;
const TYPES = new Set(Object.keys(PARTS));

export class FreeBench {
  constructor(wb, ui, ix) {
    this.wb = wb; this.ui = ui; this.ix = ix;
    this.undoStack = [];
    this.redoStack = [];
    this.onChange = null;
  }

  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }

  // Call right BEFORE a change: remembers the current bench so it can be undone, then autosaves after the change.
  commit() {
    this.pushUndo(this.wb.snapshot());
  }

  // For changes whose "before" snapshot was taken earlier (dragging).
  pushUndo(snap) {
    if (this.ui.mode === 'free') this.wb.mode = 'free';
    this.undoStack.push(snap);
    if (this.undoStack.length > MAX_HISTORY) this.undoStack.shift();
    this.redoStack = [];
    this.scheduleSave();
  }

  undo() {
    if (!this.canUndo) return false;
    this.redoStack.push(this.wb.snapshot());
    this.apply(this.undoStack.pop());
    return true;
  }

  redo() {
    if (!this.canRedo) return false;
    this.undoStack.push(this.wb.snapshot());
    this.apply(this.redoStack.pop());
    return true;
  }

  apply(snap) {
    this.ix.cancelWiring();
    this.ix.select(null);
    this.wb.restore(snap);
    this.scheduleSave();
  }

  resetHistory() { this.undoStack = []; this.redoStack = []; this.onChange?.(); }

  scheduleSave() {
    clearTimeout(this._st);
    // after the caller's change has been applied
    this._st = setTimeout(() => { this.save(); this.onChange?.(); }, 30);
    this.onChange?.();
  }

  save() {
    if (this.wb.mode !== 'free') return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.wb.snapshot())); } catch (e) { console.warn('autosave', e); }
  }

  saved() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const b = validateBench(JSON.parse(raw), TYPES);
      return b.parts.length ? b : null;
    } catch { return null; }
  }

  // Bring back the last free-mode bench (when entering free mode from the showcase or an empty bench).
  loadSaved() {
    const b = this.saved();
    if (!b) return false;
    this.ix.select(null);
    this.wb.restore(b);
    this.resetHistory();
    return true;
  }

  forget() { localStorage.removeItem(SAVE_KEY); }

  exportFile() {
    const snap = this.wb.snapshot();
    const blob = new Blob([JSON.stringify(snap, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    a.download = `bancada-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return snap;
  }

  // Resolves with { parts, wires, skipped } or rejects with a PT-BR message.
  importFile(file) {
    return file.text().then((txt) => {
      let obj;
      try { obj = JSON.parse(txt); } catch { throw new Error('O arquivo não é um JSON válido.'); }
      const b = validateBench(obj, TYPES);
      if (!b.parts.length) throw new Error('O arquivo não tem nenhuma peça que eu conheça.');
      this.commit();
      this.apply(b);
      return b;
    });
  }
}
