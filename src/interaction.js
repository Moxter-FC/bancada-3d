// Pointer interaction: pin tooltips, wire hover, free-mode dragging, rotating, wiring and deleting.
import * as THREE from 'three';
import { nearestHole } from './catalog/bbgeom.js';
import { pinWorld } from './parts/core.js';
import { placeOnBoard } from './place.js';
import { COLOR_PT, pinPretty } from './catalog/layout.js';

export class Interaction {
  constructor(stage, wb, ui) {
    this.stage = stage; this.wb = wb; this.ui = ui;
    this.ray = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.hover = null;
    this.selected = null;
    this.drag = null;
    this.wiring = null;
    this.selBox = new THREE.BoxHelper(new THREE.Object3D(), 0x35d0b5);
    this.selBox.visible = false;
    stage.scene.add(this.selBox);
    const tmpGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.tmpLine = new THREE.Line(tmpGeo, new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.8 }));
    this.tmpLine.visible = false;
    stage.scene.add(this.tmpLine);
    this.pinMarker = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0x35d0b5, transparent: true, opacity: 0.9, depthTest: false }));
    this.pinMarker.renderOrder = 10;
    this.pinMarker.visible = false;
    stage.scene.add(this.pinMarker);

    const el = stage.renderer.domElement;
    el.addEventListener('pointermove', (e) => this.move(e));
    el.addEventListener('pointerdown', (e) => this.down(e), { capture: true }); // before OrbitControls sees it
    window.addEventListener('pointerup', (e) => this.up(e));
    el.addEventListener('pointerleave', () => { this.ui.showTip(0, 0, null); this.pinMarker.visible = false; });
    window.addEventListener('keydown', (e) => this.key(e));
    stage.onTick(() => { if (this.selected && this.selBox.visible) this.selBox.update(); });
  }

  get free() { return this.ui.mode === 'free'; }

  setMouse(e) {
    const r = this.stage.renderer.domElement.getBoundingClientRect();
    this.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.mouse, this.stage.camera);
  }

  // Returns { kind: 'pin', inst, pin } | { kind: 'wire', wire } | { kind: 'part', inst, point } | null
  pick() {
    const objs = [];
    for (const p of this.wb.parts.values()) objs.push(p.group);
    for (const w of this.wb.wires) objs.push(w.tube);
    const hits = this.ray.intersectObjects(objs, true);
    for (const hit of hits) {
      let o = hit.object;
      if (o.userData.pinOf) return { kind: 'pin', inst: o.userData.pinOf, pin: o.userData.pinName, point: hit.point };
      if (o.userData.wire) return { kind: 'wire', wire: o.userData.wire, point: hit.point };
      while (o && !o.userData.partRoot) o = o.parent;
      if (!o) continue;
      const inst = o.userData.part;
      if (inst.isBreadboard) {
        const local = inst.group.worldToLocal(hit.point.clone());
        if (local.y > 0.8) {
          const hole = nearestHole(local.x, local.z, 0.2);
          if (hole) return { kind: 'pin', inst, pin: hole, point: hit.point };
        }
      }
      return { kind: 'part', inst, point: hit.point };
    }
    return null;
  }

  pinLabel(inst, pin) {
    const p = inst.pins[pin];
    const name = inst.label || inst.def.short || inst.def.name;
    if (inst.def.mcu) return `<b>${pinPretty(inst.type, pin)}</b>${p.func ? ' · ' + p.func : ''}<small>${inst.def.name}</small>`;
    if (inst.isBreadboard) {
      const used = this.wb.wires.some((w) => (w.a.inst === inst && w.a.pin === pin) || (w.b.inst === inst && w.b.pin === pin));
      return `<b>${p.label}</b><small>Protoboard${used ? ' · ocupado' : ''}</small>`;
    }
    return `<b>${p.label}</b><small>${name}</small>`;
  }

  move(e) {
    this.setMouse(e);
    if (this.drag) { this.dragMove(); return; }
    const hit = this.pick();
    this.hover = hit;
    let tip = null;
    this.pinMarker.visible = false;
    if (hit?.kind === 'pin') {
      tip = this.pinLabel(hit.inst, hit.pin);
      this.pinMarker.position.copy(pinWorld(hit.inst, hit.pin));
      this.pinMarker.visible = true;
    } else if (hit?.kind === 'wire') {
      const w = hit.wire;
      tip = `<b>Fio ${COLOR_PT[w.color] || ''}</b><small>${this.endName(w.a)} → ${this.endName(w.b)}</small>`;
    } else if (hit?.kind === 'part' && !hit.inst.isBreadboard) {
      tip = `<b style="color:#fff;font-family:inherit">${hit.inst.label || hit.inst.def.name}</b>${this.free ? '<small>arraste para mover · R gira · Del apaga</small>' : ''}`;
    }
    this.ui.showTip(e.clientX, e.clientY, tip);
    this.stage.renderer.domElement.style.cursor = hit && (hit.kind === 'pin' ? this.free : this.free && hit.kind !== 'wire') ? (hit.kind === 'pin' ? 'crosshair' : 'grab') : hit?.kind === 'pin' ? 'help' : '';
    if (this.wiring) {
      const p = new THREE.Vector3();
      const target = hit?.kind === 'pin' ? pinWorld(hit.inst, hit.pin) : this.ray.ray.intersectPlane(this.plane, p);
      if (target) {
        const pos = this.tmpLine.geometry.attributes.position;
        pos.setXYZ(1, target.x, target.y, target.z);
        pos.needsUpdate = true;
        this.tmpLine.computeLineDistances();
      }
    }
  }

  endName(ref) {
    if (ref.inst.isBreadboard) return ref.inst.pins[ref.pin].label;
    if (ref.inst.def.mcu) return `${pinPretty(ref.inst.type, ref.pin)} do ${ref.inst.def.short}`;
    return `${ref.inst.pins[ref.pin].label} (${ref.inst.label || ref.inst.def.short})`;
  }

  down(e) {
    if (e.button !== 0) return;
    this.setMouse(e);
    const hit = this.pick();
    if (!this.free) {
      // Montagem mode: a quick tap/click on a part (not an orbit drag) opens its "O que é isso?" card
      this.viewTap = hit && hit.inst ? { x: e.clientX, y: e.clientY, type: hit.inst.type } : null;
      return;
    }
    if (hit?.kind === 'pin') {
      e.preventDefault();
      if (!this.wiring) {
        this.wiring = { inst: hit.inst, pin: hit.pin };
        const a = pinWorld(hit.inst, hit.pin);
        const pos = this.tmpLine.geometry.attributes.position;
        pos.setXYZ(0, a.x, a.y, a.z); pos.setXYZ(1, a.x, a.y, a.z); pos.needsUpdate = true;
        this.tmpLine.visible = true;
      } else {
        if (hit.inst === this.wiring.inst && hit.pin === this.wiring.pin) { this.cancelWiring(); return; }
        this.fb?.commit();
        this.wb.addWire(this.wiring, { inst: hit.inst, pin: hit.pin }, this.ui.wireColor, { bow: (Math.random() - 0.5) * 0.4 });
        this.ui.toast(`Fio ${COLOR_PT[this.ui.wireColor]}: ${this.endName(this.wiring)} → ${this.endName({ inst: hit.inst, pin: hit.pin })}`);
        this.cancelWiring();
      }
      return;
    }
    if (this.wiring) { this.cancelWiring(); return; }
    if (hit?.kind === 'wire') { this.select({ wire: hit.wire }); return; }
    if (hit?.kind === 'part') {
      this.select({ inst: hit.inst });
      const p = new THREE.Vector3();
      if (!this.ray.ray.intersectPlane(this.plane, p)) return;
      const g = hit.inst.group;
      const wp = g.getWorldPosition(new THREE.Vector3());
      this.drag = { inst: hit.inst, offset: wp.sub(p), before: this.wb.snapshot(), moved: false };
      this.stage.controls.enabled = false;
      this.stage.renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    this.select(null);
  }

  dragMove() {
    const p = new THREE.Vector3();
    if (!this.ray.ray.intersectPlane(this.plane, p)) return;
    const { inst, offset } = this.drag;
    this.drag.moved = true;
    const target = p.add(offset);
    const bb = this.wb.breadboard;
    if (inst.onBoard && bb && inst !== bb) {
      // try to snap first pin into the nearest breadboard hole
      const names = Object.keys(inst.pins);
      const yaw = inst.group.getWorldQuaternion(new THREE.Quaternion());
      const firstLocal = inst.pins[names[0]].pos.clone().applyQuaternion(yaw);
      const firstWorld = target.clone().add(firstLocal);
      const local = bb.group.worldToLocal(firstWorld.clone());
      const hole = nearestHole(local.x, local.z, 0.6);
      if (hole) {
        const holeW = bb.group.localToWorld(bb.holeLocal(hole).clone());
        const pos = holeW.sub(firstLocal);
        if (inst.group.parent !== bb.group) { bb.group.attach(inst.group); }
        inst.group.position.copy(bb.group.worldToLocal(pos));
        inst.parentBoard = bb;
        this.wb.refreshWires(inst);
        return;
      }
      if (inst.group.parent !== this.wb.root) this.wb.root.attach(inst.group);
      inst.parentBoard = null;
      inst.group.position.set(target.x, 0.55, target.z);
    } else {
      inst.group.position.set(target.x, inst.group.position.y, target.z);
    }
    this.wb.refreshWires(inst);
  }

  up(e) {
    if (this.viewTap) {
      const t = this.viewTap; this.viewTap = null;
      if (e && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 6) this.ui.showPartInfo?.(t.type);
    }
    if (!this.drag) return;
    const { inst, before, moved } = this.drag;
    this.drag = null;
    if (moved) {
      this.wb.syncBoardMap(inst);
      this.wb.refreshWires();
      this.fb?.pushUndo(before);
    }
    this.stage.controls.enabled = true;
    this.stage.renderer.domElement.style.cursor = '';
  }

  select(sel) {
    if (this.selected?.wire) this.selected.wire.setHighlight(false);
    this.selected = sel;
    this.selBox.visible = false;
    if (sel?.inst) { this.selBox.setFromObject(sel.inst.group); this.selBox.visible = true; }
    if (sel?.wire) sel.wire.setHighlight(true);
    this.ui.onSelect?.(this.free ? sel : null);
  }

  cancelWiring() { this.wiring = null; this.tmpLine.visible = false; }

  key(e) {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape') { this.cancelWiring(); this.select(null); }
    if (this.free && (e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); this.ui.undo?.(); return; }
      if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); this.ui.redo?.(); return; }
    }
    if (!this.free || !this.selected) return;
    if (e.key === 'r' || e.key === 'R') this.rotateSelected();
    if (e.key === 'Delete' || e.key === 'Backspace') this.deleteSelected();
  }

  // also used by the on-screen buttons (phones and tablets have no keyboard)
  rotateSelected() {
    const inst = this.selected?.inst; if (!inst || !this.free) return;
    this.fb?.commit();
    inst.group.rotation.y += Math.PI / 2;
    this.wb.syncBoardMap(inst);
    this.wb.refreshWires(inst);
    this.selBox.setFromObject(inst.group);
  }

  deleteSelected() {
    if (!this.selected || !this.free) return;
    this.fb?.commit();
    if (this.selected.inst) this.wb.removePart(this.selected.inst);
    else if (this.selected.wire) this.wb.removeWire(this.selected.wire);
    this.select(null);
  }
}
