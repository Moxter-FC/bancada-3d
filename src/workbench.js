// Scene-side workbench: builds layouts into 3D, animates assembly, runs demos, holds free-mode state.
import * as THREE from 'three';
import { PARTS } from './parts/index.js';
import { placeOnBoard, boardTransform } from './place.js';
import { Wire } from './wires.js';
import { splitRef } from './catalog/layout.js';
import { saturated } from './scene/kit.js';
import { nearestHole } from './catalog/bbgeom.js';
import { stageView } from './catalog/stages.js';

const ease = (k) => 1 - Math.pow(1 - k, 3);
const easeBack = (k) => { const c = 1.4; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

export class Workbench {
  constructor(stage) {
    this.stage = stage;
    this.root = new THREE.Group();
    this.root.name = 'workbench';
    stage.scene.add(this.root);
    this.parts = new Map();
    this.wires = [];
    this.tweens = [];
    this.layout = null;
    this.project = null;
    this.demoOn = false;
    this.demoT = 0;
    this.uidN = 0;
    this.listeners = new Set();
    this._obs = null;
    stage.onTick((dt, t) => this.tick(dt, t));
  }

  on(fn) { this.listeners.add(fn); }
  emit(ev) { for (const fn of this.listeners) fn(ev); }

  clear() {
    this.stopDemo();
    this.endStages();
    for (const w of this.wires) w.dispose();
    this.wires = [];
    for (const inst of this.parts.values()) inst.group.removeFromParent();
    this.parts.clear();
    this._obs = null;
    this.tweens = [];
    this.layout = null;
    this.project = null;
    this.emit({ type: 'changed' });
  }

  get breadboard() { for (const p of this.parts.values()) if (p.isBreadboard) return p; return null; }

  addPart(type, opts = {}, id) {
    const inst = PARTS[type].build(opts);
    inst.uid = id || `${type}_${++this.uidN}`;
    inst.type = type;
    inst.opts = opts;
    this.parts.set(inst.uid, inst);
    this._obs = null;
    return inst;
  }

  removePart(inst) {
    for (const w of [...this.wires]) if (w.a.inst === inst || w.b.inst === inst) this.removeWire(w);
    // children on breadboard go too when removing a breadboard
    if (inst.isBreadboard) for (const p of [...this.parts.values()]) if (p.parentBoard === inst) this.removePart(p);
    inst.group.removeFromParent();
    this.parts.delete(inst.uid);
    this._obs = null;
    this.emit({ type: 'changed' });
  }

  addWire(a, b, color, opts) {
    const w = new Wire(a, b, color, { ...opts, obstacles: () => this.obstacles() });
    this.root.add(w.group);
    this.wires.push(w);
    return w;
  }

  removeWire(w) {
    w.dispose();
    this.wires = this.wires.filter((x) => x !== w);
    this.emit({ type: 'changed' });
  }

  refreshWires() {
    this._obs = null;
    this.root.updateMatrixWorld(true);
    for (const w of this.wires) w.update();
  }

  // World boxes of every part except the breadboard, cached until something moves. Wires arc over them.
  obstacles() {
    if (this._obs) return this._obs;
    this.root.updateMatrixWorld(true);
    this._obs = [];
    for (const inst of this.parts.values()) {
      if (inst.isBreadboard || !inst.group.parent) continue;
      this._obs.push({ inst, box: new THREE.Box3().setFromObject(inst.group) });
    }
    return this._obs;
  }

  // Re-derive which holes a breadboard part occupies (after it was dragged or restored).
  syncBoardMap(inst) {
    const bb = inst.parentBoard;
    if (!bb || inst.group.parent !== bb.group) { inst.boardMap = null; return; }
    inst.group.updateMatrix();
    const map = {};
    for (const [pn, p] of Object.entries(inst.pins)) {
      const lp = p.pos.clone().applyMatrix4(inst.group.matrix);
      const hole = nearestHole(lp.x, lp.z, 0.2);
      if (hole) map[pn] = hole;
    }
    inst.boardMap = map;
  }

  // ------------------------------------------------------------ save / restore (free mode)
  snapshot() {
    this.root.updateMatrixWorld(true);
    const parts = [];
    for (const inst of this.parts.values()) {
      const g = inst.group;
      const e = { uid: inst.uid, type: inst.type, opts: inst.opts || {}, label: inst.label || null };
      if (inst.parentBoard && g.parent === inst.parentBoard.group) {
        e.on = inst.parentBoard.uid;
        e.p = [g.position.x, g.position.y, g.position.z];
        e.ry = g.rotation.y;
      } else {
        const wp = this.root.worldToLocal(g.getWorldPosition(new THREE.Vector3()));
        const q = g.getWorldQuaternion(new THREE.Quaternion());
        e.p = [wp.x, wp.y, wp.z];
        e.ry = new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
      }
      e.p = e.p.map((v) => Math.round(v * 1e4) / 1e4);
      e.ry = Math.round(e.ry * 1e4) / 1e4;
      parts.push(e);
    }
    // breadboards first so parts plugged into them can attach on restore
    parts.sort((a, b) => (a.on ? 1 : 0) - (b.on ? 1 : 0));
    const wires = this.wires.map((w) => ({ a: [w.a.inst.uid, w.a.pin], b: [w.b.inst.uid, w.b.pin], color: w.color, bow: Math.round((w.bow || 0) * 1e3) / 1e3 }));
    return { app: 'bancada-3d', v: 1, parts, wires };
  }

  restore(snap) {
    this.clear();
    let maxN = 0;
    for (const e of snap.parts) {
      const inst = this.addPart(e.type, e.opts || {}, e.uid);
      const n = +(/_(\d+)$/.exec(e.uid)?.[1] || 0); if (n > maxN) maxN = n;
      inst.label = e.label || PARTS[e.type].name;
      const parent = e.on ? this.parts.get(e.on) : null;
      if (parent?.isBreadboard) { parent.group.add(inst.group); inst.parentBoard = parent; }
      else this.root.add(inst.group);
      inst.group.position.set(...e.p);
      inst.group.rotation.set(0, e.ry || 0, 0);
      if (inst.parentBoard) this.syncBoardMap(inst);
    }
    this.uidN = Math.max(this.uidN, maxN);
    this.root.updateMatrixWorld(true);
    for (const w of snap.wires) {
      const a = this.parts.get(w.a[0]), b = this.parts.get(w.b[0]);
      if (!a || !b || !a.pins[w.a[1]] || !b.pins[w.b[1]]) continue;
      this.addWire({ inst: a, pin: w.a[1] }, { inst: b, pin: w.b[1] }, w.color, { bow: w.bow || 0 });
    }
    this.mode = 'free';
    this.emit({ type: 'changed' });
  }

  // Lay out one of each owned part type on the bench, like an open parts box.
  showcase(inv) {
    this.clear();
    const order = ['uno', 'esp32', 'nano', 'breadboard', 'lcd', 'l298n', 'relay', 'oled', 'hcsr04', 'servo', 'dc_motor', 'battery', 'pir', 'ws2812', 'soil', 'dht11', 'pot', 'rgb_led', 'led', 'resistor', 'button', 'ldr', 'buzzer'];
    const items = [];
    for (const id of order) {
      const n = inv[id] || 0;
      if (!n || !PARTS[id]) continue;
      const copies = id === 'led' ? Math.min(n, 4) : id === 'resistor' ? Math.min(n, 3) : id === 'button' ? Math.min(n, 2) : 1;
      const colors = ['red', 'green', 'yellow', 'blue'];
      const ohms = [220, 10000, 1000];
      for (let i = 0; i < copies; i++) {
        const opts = id === 'led' ? { color: colors[i] } : id === 'resistor' ? { ohms: ohms[i] } : {};
        const inst = this.addPart(id, opts);
        inst.qty = n;
        inst.label = PARTS[id].name + (n > 1 ? ` · ${n} un.` : '');
        if (id === 'servo') inst.group.rotation.y = Math.PI;
        this.root.add(inst.group);
        inst.group.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(inst.group);
        if (inst.onBoard) inst.group.position.y = -box.min.y; // lay loose parts on the mat (legs down)
        items.push({ inst, box });
      }
    }
    // shelf packing in rows, centred on the mat
    const maxW = 32, gap = 1.8;
    const rows = [];
    let row = { items: [], w: 0, d: 0 };
    for (const it of items) {
      const w = it.box.max.x - it.box.min.x, d = it.box.max.z - it.box.min.z;
      if (row.items.length && row.w + w > maxW) { rows.push(row); row = { items: [], w: 0, d: 0 }; }
      row.items.push({ ...it, w, d });
      row.w += w + gap; row.d = Math.max(row.d, d);
    }
    if (row.items.length) rows.push(row);
    const totalD = rows.reduce((s, r) => s + r.d + gap, -gap);
    let z = -totalD / 2;
    for (const r of rows) {
      let x = -(r.w - gap) / 2;
      for (const it of r.items) {
        it.inst.group.position.x = x - it.box.min.x;
        it.inst.group.position.z = z + r.d / 2 - (it.box.min.z + it.box.max.z) / 2;
        x += it.w + gap;
      }
      z += r.d + gap;
    }
    this.root.updateMatrixWorld(true);
    this.targetBounds = this.bounds();
    const T0 = performance.now() / 1000 + 0.05;
    items.forEach(({ inst }, i) => {
      const g = inst.group, y = g.position.y, ry = g.rotation.y, spin = (Math.random() - 0.5);
      g.visible = false;
      this.tween(T0 + i * 0.05, 0.7, (k) => { g.visible = true; const e = easeBack(k); g.position.y = y + 5 * (1 - e); g.rotation.y = ry + spin * (1 - ease(k)); });
    });
    this.mode = 'showcase';
    this.emit({ type: 'changed' });
  }

  // Free mode: drop a part on the bench (on the breadboard if it plugs in and there is room).
  addFree(type) {
    const opts = type === 'led' ? { color: ['red', 'green', 'yellow', 'blue'][this.uidN % 4] } : {};
    const inst = this.addPart(type, opts);
    inst.label = PARTS[type].name;
    const bb = this.breadboard;
    if (inst.onBoard && bb) {
      const used = new Set();
      for (const p of this.parts.values()) if (p.parentBoard === bb && p.boardMap) Object.values(p.boardMap).forEach((h) => used.add(h));
      for (const w of this.wires) for (const e of [w.a, w.b]) if (e.inst === bb) used.add(e.pin);
      const pins = Object.keys(inst.pins);
      for (let c = 30; c < 60; c++) {
        // try a simple mapping: pins laid along the row in their natural local x offsets
        const map = {};
        let ok = true;
        for (const pn of pins) {
          const lp = inst.pins[pn].pos;
          const dc = Math.round(lp.x / 0.254), dr = Math.round(lp.z / 0.254);
          const rows = 'abcdefghij';
          const ri = 1 + dr; // start at row b
          if (ri > 9 || c + dc > 63) { ok = false; break; }
          let row = rows[ri];
          if (type === 'button') row = dr ? 'f' : 'e';
          const hole = row + (c + dc);
          if (used.has(hole)) { ok = false; break; }
          map[pn] = hole;
        }
        if (ok) { placeOnBoard(bb, inst, map); this.refreshWires(); this.emit({ type: 'changed' }); return inst; }
      }
    }
    this.root.add(inst.group);
    inst.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inst.group);
    inst.group.position.set(-6 + (this.uidN % 6) * 5, -box.min.y, 9 + Math.floor((this.uidN % 12) / 6) * 5);
    this.emit({ type: 'changed' });
    return inst;
  }

  // ------------------------------------------------------------ layouts
  loadLayout(L, project, { animate = true } = {}) {
    this.clear();
    this.layout = L;
    this.project = project;
    const ids = {};
    let order = 0;
    const T0 = performance.now() / 1000 + 0.05;
    const bbDef = L.parts.find((p) => p.type === 'breadboard');
    const bb = this.addPart('breadboard', {}, 'bb');
    ids.bb = bb;
    bb.group.position.set(bbDef.at.x, 0, bbDef.at.z);
    this.root.add(bb.group);
    for (const p of L.parts) {
      if (p.type === 'breadboard') continue;
      const inst = this.addPart(p.type, p.opts || {}, p.id);
      inst.label = p.label;
      inst.sig = p.sig;
      ids[p.id] = inst;
      if (p.holes) placeOnBoard(bb, inst, p.holes);
      else {
        inst.group.position.set(p.at.x, 0, p.at.z);
        inst.group.rotation.y = p.at.yaw || 0;
        this.root.add(inst.group);
      }
    }
    // mounted parts (e.g. ultrasonic sensor on the servo horn)
    this.mounted = null;
    if (project.mount) {
      const sensor = [...this.parts.values()].find((p) => p.type === project.mount.part);
      const base = [...this.parts.values()].find((p) => p.type === project.mount.on);
      if (sensor && base?.horn) {
        base.horn.add(sensor.group);
        sensor.group.position.set(0, 0.5, 0);
        sensor.group.rotation.set(0, 0, 0);
        sensor.group.scale.setScalar(1);
        this.mounted = sensor;
      }
    }
    this.root.updateMatrixWorld(true);
    this._obs = null;
    const ref = (r) => { const [pid, pin] = splitRef(r); return { inst: ids[pid], pin }; };
    L.wires.forEach((w, i) => {
      const bow = w.a.startsWith('bb.') && w.b.startsWith('bb.') ? 0 : ((i % 5) - 2) * 0.12;
      const wire = this.addWire(ref(w.a), ref(w.b), w.color, { bow });
      wire.layoutWire = w;
    });
    this.ids = ids;
    this.targetBounds = this.bounds();
    this.mode = 'project';

    if (animate) {
      // parts drop in with stagger: breadboard + mcu first, then modules, then on-board parts, then wires
      const all = [bb, ids.mcu, ...[...this.parts.values()].filter((p) => p !== bb && p !== ids.mcu && !p.parentBoard), ...[...this.parts.values()].filter((p) => p.parentBoard)];
      for (const inst of all) {
        if (inst === this.mounted) continue;
        const g = inst.group;
        const target = g.position.clone();
        const rot = g.rotation.y;
        const start = order++ * 0.09;
        const lift = inst.parentBoard ? 3 : 7;
        const spin = (Math.random() - 0.5) * 1.2;
        g.position.y = target.y + lift;
        g.rotation.y = rot + spin;
        g.visible = false;
        this.tween(T0 + start, 0.75, (k) => {
          g.visible = true;
          const e = easeBack(k);
          g.position.y = target.y + lift * (1 - e);
          g.rotation.y = rot + spin * (1 - ease(k));
          if (k >= 1) { g.position.copy(target); g.rotation.y = rot; }
        });
      }
      const wStart = T0 + order * 0.09 + 0.5;
      this.wires.forEach((w, i) => {
        w.setProgress(0);
        this.tween(wStart + i * 0.11, 0.55, (k) => w.setProgress(ease(k)));
      });
      this.assemblyEnds = wStart + this.wires.length * 0.11 + 0.6;
    }
    this.emit({ type: 'changed' });
    return ids;
  }

  tween(t0, dur, fn) { this.tweens.push({ t0, dur, fn }); }

  tick(dt) {
    const now = performance.now() / 1000;
    if (this.tweens.length) {
      this.tweens = this.tweens.filter((tw) => {
        if (now < tw.t0) return true;
        const k = Math.min(1, (now - tw.t0) / tw.dur);
        tw.fn(k);
        return k < 1;
      });
    }
    if (this.demoOn && this.project?.demo) {
      this.demoT += dt;
      this.resetOutputs(false);
      try { this.project.demo(this.demoT, this.io); } catch (e) { console.warn(e); }
      if (this.mounted) {
        this.root.updateMatrixWorld(true);
        for (const w of this.wires) if (w.a.inst === this.mounted || w.b.inst === this.mounted) w.update();
      }
    }
    if (this.stageArrow?.visible && this.stageArrow.userData.base) {
      const t = now * 3.2;
      this.stageArrow.position.y = this.stageArrow.userData.base.y + 0.35 + Math.sin(t) * 0.35;
      this.stageArrow.rotation.y = now * 1.2;
    }
    for (const inst of this.parts.values()) {
      if (inst.prop && inst._speed) inst.prop.rotation.x += inst._speed * dt * 40;
    }
  }

  // ------------------------------------------------------------ demo (visual simulation)
  startDemo() {
    if (!this.project?.demo) return;
    this.demoOn = true;
    this.demoT = 0;
    this.io = this.makeIO();
    this.emit({ type: 'demo', on: true });
  }

  stopDemo() {
    if (!this.demoOn) return;
    this.demoOn = false;
    this.resetOutputs(true);
    this.emit({ type: 'demo', on: false });
  }

  bySig(sig) { return [...this.parts.values()].find((p) => p.sig === sig); }

  resetOutputs(full) {
    for (const p of this.parts.values()) {
      if (p.type === 'led' || p.type === 'rgb_led') p.lights.forEach((m) => (m.emissiveIntensity = 0));
      if (p.buzz) p.buzz.scale.setScalar(1);
      if (p.btnDown) p.btnDown(false);
      if (full) {
        if (p.screen) p.type === 'lcd' ? p.screen.show('', '') : p.screen.show(['', '']);
        if (p.pixels) p.pixels.forEach((m) => (m.emissiveIntensity = 0));
        if (p.relayLed) p.relayLed.emissiveIntensity = 0;
        if (p.builtinLed) p.builtinLed.emissiveIntensity = 0;
        p._speed = 0;
      }
    }
  }

  makeIO() {
    const self = this;
    return {
      led(sig, v) {
        const p = self.bySig(sig); if (!p) return;
        const k = typeof v === 'boolean' ? (v ? 1 : 0) : v;
        p.lights[0].emissiveIntensity = k * 16;
      },
      rgbHue(sig, h) {
        const p = self.bySig(sig); if (!p) return;
        const c = new THREE.Color().setHSL(h / 360, 1, 0.5);
        p.lights[0].emissive.copy(c);
        p.lights[0].emissiveIntensity = 12;
      },
      knob(sig, v) { const p = self.bySig(sig); if (p?.knob) p.knob.rotation.y = -(v - 0.5) * Math.PI * 1.6; },
      press(sig, down) { const p = self.bySig(sig); p?.btnDown?.(down); },
      buzz(sig, on) { const p = self.bySig(sig); if (p?.buzz) p.buzz.scale.setScalar(on ? 1 + Math.sin(performance.now() * 0.09) * 0.025 + 0.02 : 1); },
      servo(sig, deg) { const p = self.bySig(sig) || [...self.parts.values()].find((q) => q.type === 'servo'); if (p?.horn) p.horn.rotation.y = THREE.MathUtils.degToRad(deg - 90); },
      screen(lines) { const p = [...self.parts.values()].find((q) => q.type === 'oled'); p?.screen.show(lines); },
      lcd(a, b) { const p = [...self.parts.values()].find((q) => q.type === 'lcd'); p?.screen.show(a, b); },
      pixels(fn) {
        const p = [...self.parts.values()].find((q) => q.pixels); if (!p) return;
        p.pixels.forEach((m, i) => { const c = fn(i); m.emissive.setHSL(c.h / 360, 1, 0.5); m.emissiveIntensity = 10 * c.v; });
      },
      motor(v) { const p = [...self.parts.values()].find((q) => q.prop); if (p) p._speed = v; },
      relay(on) { const p = [...self.parts.values()].find((q) => q.relayLed); if (p) p.relayLed.emissiveIntensity = on ? 8 : 0; },
      builtin(on) { const p = self.parts.get('mcu'); if (p?.builtinLed) p.builtinLed.emissiveIntensity = on ? 9 : 0; },
    };
  }

  // ------------------------------------------------------------ "montagem em etapas" (LEGO-manual style)
  // call after loadLayout(..., { animate: false }): remembers where everything goes, then shows page by page
  beginStages() {
    this.tweens = [];
    this._home = new Map();
    for (const inst of this.parts.values()) this._home.set(inst, { pos: inst.group.position.clone(), rot: inst.group.rotation.y });
    if (!this.stageArrow) {
      const mat = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb000', emissiveIntensity: 0.8, roughness: 0.4 });
      const g = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 20), mat);
      cone.rotation.x = Math.PI; cone.position.y = 0.7;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.6, 14), mat);
      shaft.position.y = 2.2;
      g.add(cone, shaft);
      g.traverse((o) => { o.raycast = () => {}; });
      this.stageArrow = g;
    }
    this.root.add(this.stageArrow);
    this.stageArrow.visible = false;
  }
  showStage(stages, k, { animate = true } = {}) {
    if (!this._home) return;
    this.tweens = [];
    const v = stageView(stages, k);
    const L = this.layout;
    for (const [id, inst] of Object.entries(this.ids || {})) {
      const home = this._home.get(inst); if (!home) continue;
      inst.group.position.copy(home.pos); inst.group.rotation.y = home.rot;
      inst.group.visible = v.parts.has(id);
    }
    for (const w of this.wires) {
      const i = L.wires.indexOf(w.layoutWire);
      w.group.visible = v.wires.has(i);
      w.setHighlight(false);
      w.setProgress(v.wires.has(i) ? 1 : 0);
    }
    const T0 = performance.now() / 1000;
    const newParts = v.newParts.map((id) => this.ids[id]).filter(Boolean);
    const newWires = this.wires.filter((w) => v.newWires.includes(L.wires.indexOf(w.layoutWire)));
    if (animate) {
      newParts.forEach((inst, n) => {
        if (inst === this.mounted) return;
        const g = inst.group, home = this._home.get(inst);
        const lift = inst.parentBoard ? 3 : 6;
        g.position.y = home.pos.y + lift;
        this.tween(T0 + n * 0.12, 0.6, (kk) => { g.position.y = home.pos.y + lift * (1 - easeBack(kk)); if (kk >= 1) g.position.copy(home.pos); });
      });
      newWires.forEach((w) => { w.setProgress(0); this.tween(T0, 0.6, (kk) => w.setProgress(ease(kk))); });
    }
    newWires.forEach((w) => w.setHighlight(true));
    // arrow above what was just added (not on the first page, where everything is new, nor on the last)
    const target = stages[k].final || k === 0 ? null : newParts[0]?.group || newWires[0]?.group;
    const a = this.stageArrow;
    if (a) {
      a.visible = !!target;
      if (target) {
        this.root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(target);
        if (newParts[0]) box.max.y = Math.max(box.max.y, this._home.get(newParts[0]).pos.y); // part may still be lifted for the drop
        const c = box.getCenter(new THREE.Vector3());
        a.userData.base = new THREE.Vector3(c.x, (newWires[0] && !newParts[0] ? box.max.y : box.max.y) + 0.6, c.z);
        a.position.copy(a.userData.base);
      }
    }
    return { box: target ? new THREE.Box3().setFromObject(target) : null };
  }
  endStages() {
    if (!this._home) return;
    for (const [inst, home] of this._home) { inst.group.visible = true; inst.group.position.copy(home.pos); inst.group.rotation.y = home.rot; }
    for (const w of this.wires) { w.group.visible = true; w.setProgress(1); w.setHighlight(false); }
    this._home = null;
    if (this.stageArrow) { this.stageArrow.visible = false; this.stageArrow.removeFromParent(); }
  }

  // ------------------------------------------------------------ highlight
  highlight({ wire, partId } = {}) {
    for (const w of this.wires) w.setHighlight(false);
    if (this._hl) { this._hl.forEach((m) => m.emissive && (m.emissive.set(m.userData.e0 || '#000'), m.emissiveIntensity = m.userData.ei0 ?? m.emissiveIntensity)); this._hl = null; }
    if (wire) { const w = this.wires.find((x) => x.layoutWire === wire); w?.setHighlight(true); return w; }
    if (partId) {
      const inst = this.parts.get(partId); if (!inst) return;
      return inst;
    }
  }

  // world-space bounding box of everything (for camera framing)
  bounds() {
    const box = new THREE.Box3();
    for (const p of this.parts.values()) box.expandByObject(p.group);
    return box;
  }
}
