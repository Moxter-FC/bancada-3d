// Dupont jumper wires between two part pins, drawn as bezier tubes with plug housings.
import * as THREE from 'three';
import { pinWorld, pinWorldDir } from './parts/core.js';

export const WIRE_COLORS = {
  red: '#e0262b', black: '#1d1e22', blue: '#2563eb', green: '#18a34a', yellow: '#f5c518', orange: '#f97316',
  purple: '#8b3fd9', white: '#eef0f2', gray: '#8a9099', brown: '#7a4a24', cyan: '#14b8c4', pink: '#ec4899',
};

const housingGeo = new THREE.BoxGeometry(0.25, 1, 0.25);
housingGeo.translate(0, 0.5, 0);
const housingMat = new THREE.MeshStandardMaterial({ color: '#16171a', roughness: 0.5 });
const tipGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.25, 8);
tipGeo.translate(0, 0.125, 0);
const copperMat = new THREE.MeshStandardMaterial({ color: '#d48a52', metalness: 1, roughness: 0.3 });
const UP = new THREE.Vector3(0, 1, 0);

function endInfo(kind) {
  // returns [housing start offset along dir, housing length] (null = bare wire)
  if (kind === 'hole' || kind === 'female') return { start: 0.0, len: 1.15 };
  if (kind === 'male') return { start: -0.6, len: 1.35 };
  return null; // leg / pad / terminal: bare soldered or screwed end
}

export class Wire {
  constructor(a, b, color = 'blue', { bow = 0, radius = 0.062, obstacles = null } = {}) {
    this.obstacles = obstacles;
    this.a = a; this.b = b;
    this.color = color;
    this.bow = bow;
    this.radius = radius;
    this._hlOn = false;
    this.group = new THREE.Group();
    this.group.userData.wire = this;
    this.mat = new THREE.MeshPhysicalMaterial({ color: WIRE_COLORS[color] || color, roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.4 });
    this.tube = null;
    this.ends = [this.makeEnd(a), this.makeEnd(b)];
    this.progress = 1;
    this.update();
  }

  makeEnd(ref) {
    const kind = ref.inst.pins[ref.pin].kind;
    const info = endInfo(kind);
    const g = new THREE.Group();
    if (info) {
      const h = new THREE.Mesh(housingGeo, housingMat);
      h.scale.y = info.len;
      h.position.y = info.start;
      h.castShadow = true;
      g.add(h);
    } else {
      const t = new THREE.Mesh(tipGeo, copperMat);
      t.position.y = -0.05;
      g.add(t);
    }
    g.userData.info = info;
    this.group.add(g);
    return g;
  }

  endpoint(ref, endObj) {
    const pos = pinWorld(ref.inst, ref.pin);
    const dir = pinWorldDir(ref.inst, ref.pin);
    const info = endObj.userData.info;
    endObj.position.copy(pos);
    endObj.quaternion.setFromUnitVectors(UP, dir);
    const top = info ? info.start + info.len : 0.18;
    return { start: pos.clone().addScaledVector(dir, top), dir };
  }

  update() {
    const A = this.endpoint(this.a, this.ends[0]);
    const B = this.endpoint(this.b, this.ends[1]);
    const dist = A.start.distanceTo(B.start);
    const k = Math.min(0.6 + dist * 0.32, 6);
    const c1 = A.start.clone().addScaledVector(A.dir, k);
    const c2 = B.start.clone().addScaledVector(B.dir, k);
    if (this.bow) {
      const side = new THREE.Vector3().subVectors(B.start, A.start).cross(UP).normalize().multiplyScalar(this.bow);
      c1.add(side); c2.add(side);
    }
    const curve = new THREE.CubicBezierCurve3(A.start, c1, c2, B.start);
    this.clearObstacles(curve);
    // keep the wire off the bench surface
    const segs = Math.max(24, Math.min(140, Math.round(dist * 10)));
    const geo = new THREE.TubeGeometry(curve, segs, this.radius, 10, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < this.radius) pos.setY(i, this.radius);
    geo.computeVertexNormals();
    if (this.tube) { this.tube.geometry.dispose(); this.tube.geometry = geo; }
    else {
      this.tube = new THREE.Mesh(geo, this.mat);
      this.tube.castShadow = true;
      this.tube.receiveShadow = true;
      this.tube.userData.wire = this;
      this.group.add(this.tube);
    }
    this.curve = curve;
    this.setProgress(this.progress);
  }

  // Raise both control points just enough that the arc clears every part it passes over
  // (other than the two parts it plugs into). Lifting both by d raises B(t) by 3t(1-t)d.
  clearObstacles(curve) {
    const obs = this.obstacles?.();
    if (!obs?.length) return;
    const skip = new Set([this.a.inst, this.b.inst]);
    const list = obs.filter((o) => !skip.has(o.inst));
    if (!list.length) return;
    const N = 24, M = 0.12, CLEAR = 0.45;
    const p = new THREE.Vector3();
    let need = 0;
    for (let i = 2; i <= N - 2; i++) {
      const t = i / N;
      curve.getPoint(t, p);
      for (const { box } of list) {
        if (p.x < box.min.x - M || p.x > box.max.x + M || p.z < box.min.z - M || p.z > box.max.z + M) continue;
        const gap = box.max.y + CLEAR - p.y;
        if (gap > 0) need = Math.max(need, gap / (3 * t * (1 - t)));
      }
    }
    if (need <= 0) return;
    need = Math.min(need, 14);
    curve.v1.y += need;
    curve.v2.y += need;
  }

  setProgress(t) {
    this.progress = t;
    const idx = this.tube.geometry.index.count;
    // index count grows along the tube in multiples of 6 * radialSegments
    const per = 6 * 10;
    this.tube.geometry.setDrawRange(0, Math.floor((idx / per) * t) * per);
    this.ends[0].visible = t > 0;
    this.ends[1].visible = t >= 1;
  }

  setHighlight(on) {
    this.mat.emissive.set(on ? (WIRE_COLORS[this.color] || this.color) : '#000000');
    this.mat.emissiveIntensity = on ? 1.4 : 0;
    if (this._hlOn !== on) { this._hlOn = on; const r = this.radius; this.radius = on ? r * 1.6 : r / 1.6; this.update(); }
  }

  dispose() {
    this.tube.geometry.dispose();
    this.mat.dispose();
    this.group.removeFromParent();
  }
}
