// Shared materials, geometry helpers and canvas textures for procedural parts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const P = 0.254; // 0.1" pitch in cm (1 unit = 1 cm)

let maxAniso = 8;
export function setMaxAnisotropy(v) { maxAniso = v; }

const matCache = new Map();
function cached(key, make) {
  if (!matCache.has(key)) matCache.set(key, make());
  return matCache.get(key);
}

export const M = {
  pcb: (color = '#0b7f8a') => cached('pcb' + color, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.35 })),
  gold: () => cached('gold', () => new THREE.MeshStandardMaterial({ color: '#e8b65a', roughness: 0.25, metalness: 1 })),
  tin: () => cached('tin', () => new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.22, metalness: 1 })),
  steel: () => cached('steel', () => new THREE.MeshStandardMaterial({ color: '#a9b0b8', roughness: 0.42, metalness: 1 })),
  copper: () => cached('copper', () => new THREE.MeshStandardMaterial({ color: '#c8794a', roughness: 0.3, metalness: 1 })),
  black: () => cached('black', () => new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.55, metalness: 0 })),
  blackGloss: () => cached('blackGloss', () => new THREE.MeshPhysicalMaterial({ color: '#0e0f11', roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 })),
  chip: () => cached('chip', () => new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.7, metalness: 0 })),
  plastic: (color) => cached('plastic' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0 })),
  rubber: (color = '#222') => cached('rubber' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.85 })),
  ceramic: (color) => cached('ceramic' + color, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.5 })),
  glass: (color = '#ffffff') => cached('glass' + color, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, transmission: 0.0, transparent: true, opacity: 0.55, clearcoat: 1 })),
};

export function saturated(color) {
  const c = new THREE.Color(color); const hsl = {}; c.getHSL(hsl);
  return hsl.s < 0.2 ? new THREE.Color(1, 0.97, 0.9) : new THREE.Color().setHSL(hsl.h, 1, 0.5);
}

// LED-like translucent epoxy that can glow. Not cached: each LED owns its material so it can light up.
export function epoxy(color) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
    transparent: true, opacity: 0.88, emissive: saturated(color), emissiveIntensity: 0,
    sheen: 0.3, sheenColor: new THREE.Color(color),
  });
}

export function rbox(w, h, d, r = 0.02, seg = 2) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2));
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

export function box(w, h, d, mat, x, y, z, parent, r = 0) {
  const g = r > 0 ? rbox(w, h, d, r) : new THREE.BoxGeometry(w, h, d);
  // y is the bottom of the box
  return mesh(g, mat, x, y + h / 2, z, parent);
}

export function cyl(rt, rb, h, mat, x, y, z, parent, seg = 32) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, parent);
}

// Canvas texture with sRGB + anisotropy. draw(ctx, w, h) paints it.
export function canvasTex(wPx, hPx, draw, { transparent = false } = {}) {
  const c = document.createElement('canvas');
  c.width = wPx; c.height = hPx;
  const ctx = c.getContext('2d');
  if (!transparent) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, wPx, hPx); }
  draw(ctx, wPx, hPx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = maxAniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// A flat decal plane lying on y (facing up), sized w x d, with a transparent canvas drawn in cm space.
// draw(ctx, s) where s = pixels per cm, origin at the plane's top-left (−x, −z corner).
export function decal(w, d, draw, y, parent, { ppcm = 120, x = 0, z = 0 } = {}) {
  const wPx = Math.round(w * ppcm), hPx = Math.round(d * ppcm);
  const tex = canvasTex(wPx, hPx, (ctx) => draw(ctx, ppcm), { transparent: true });
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Instanced helper: one geometry repeated at positions.
export function instanced(geo, mat, positions, parent, rotY = 0) {
  const im = new THREE.InstancedMesh(geo, mat, positions.length);
  const o = new THREE.Object3D();
  positions.forEach((p, i) => {
    o.position.copy(p);
    o.rotation.set(0, rotY, 0);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  });
  im.castShadow = true;
  im.receiveShadow = true;
  parent.add(im);
  return im;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export { V };

// Male pin header: n pins along local x starting at x0, centered on z, standing on surface y.
// Returns pin tip positions. Pins point along +y by default.
export function maleHeader(parent, { n, x0 = 0, z = 0, y = 0, pitch = P, rows = 1, pinLen = 0.85, plastic = 0.25, color = '#141518' }) {
  const tips = [];
  const blocks = [];
  const pinPos = [];
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < n; i++) {
      const x = x0 + i * pitch, zz = z + r * pitch;
      blocks.push(V(x, y + plastic / 2, zz));
      pinPos.push(V(x, y + pinLen / 2, zz));
      tips.push(V(x, y + pinLen, zz));
    }
  }
  instanced(rbox(pitch * 0.98, plastic, pitch * 0.98, 0.015), M.plastic(color), blocks, parent);
  instanced(new THREE.BoxGeometry(0.064, pinLen, 0.064), M.gold(), pinPos, parent);
  return tips;
}

// Female header strip with square openings on top. Returns top-of-hole positions.
export function femaleHeader(parent, { n, x0 = 0, z = 0, y = 0, pitch = P, h = 0.85 }) {
  const len = n * pitch;
  const cx = x0 + (n - 1) * pitch / 2;
  box(len, h, pitch, M.black(), cx, y, z, parent, 0.02);
  const holes = [];
  const holePos = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + i * pitch;
    holePos.push(V(x, y + h - 0.004, z));
    holes.push(V(x, y + h, z));
  }
  const hm = instanced(new THREE.BoxGeometry(0.1, 0.01, 0.1), new THREE.MeshBasicMaterial({ color: '#030303' }), holePos, parent);
  hm.castShadow = false;
  return holes;
}

// Small SMD component (resistor/cap) with tin end caps.
export function smd(parent, x, y, z, { w = 0.16, d = 0.08, h = 0.05, body = '#1a1a1a', rot = 0 } = {}) {
  const g = new THREE.Group();
  box(w * 0.6, h, d, M.ceramic(body), 0, 0, 0, g);
  box(w * 0.2, h * 1.02, d, M.tin(), -w * 0.4, 0, 0, g);
  box(w * 0.2, h * 1.02, d, M.tin(), w * 0.4, 0, 0, g);
  g.position.set(x, y, z);
  g.rotation.y = rot;
  parent.add(g);
  return g;
}

// IC package (QFP or SOIC style) with leads.
export function icChip(parent, x, y, z, { w = 0.7, d = 0.7, h = 0.12, leadsX = 8, leadsZ = 8, label = '', rot = 0, leadColor } = {}) {
  const g = new THREE.Group();
  box(w, h, d, M.chip(), 0, 0.02, 0, g, 0.01);
  const leadMat = leadColor ? M.plastic(leadColor) : M.tin();
  const lg = new THREE.BoxGeometry(0.03, 0.02, 0.09);
  const lgz = new THREE.BoxGeometry(0.09, 0.02, 0.03);
  const posA = [], posB = [];
  for (let i = 0; i < leadsX; i++) {
    const xx = -w / 2 + (i + 0.5) * w / leadsX;
    posA.push(V(xx, 0.01, d / 2 + 0.04), V(xx, 0.01, -d / 2 - 0.04));
  }
  for (let i = 0; i < leadsZ; i++) {
    const zz = -d / 2 + (i + 0.5) * d / leadsZ;
    posB.push(V(w / 2 + 0.04, 0.01, zz), V(-w / 2 - 0.04, 0.01, zz));
  }
  if (posA.length) instanced(lg, leadMat, posA, g);
  if (posB.length) instanced(lgz, leadMat, posB, g);
  if (label) {
    decal(w * 0.9, d * 0.9, (ctx, s) => {
      ctx.fillStyle = 'rgba(210,210,210,0.75)';
      ctx.font = `600 ${Math.max(10, s * 0.09)}px "JetBrains Mono Variable", monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lines = label.split('\n');
      lines.forEach((ln, i) => ctx.fillText(ln, w * 0.45 * s, (d * 0.45 + (i - (lines.length - 1) / 2) * 0.12) * s));
      ctx.beginPath(); ctx.arc(0.08 * s, 0.08 * s, 0.03 * s, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
    }, h + 0.021, g, { ppcm: 400 });
  }
  g.position.set(x, y, z);
  g.rotation.y = rot;
  parent.add(g);
  return g;
}

// Electrolytic capacitor.
export function eCap(parent, x, y, z, { r = 0.25, h = 0.55, color = '#1f2c5c' } = {}) {
  const g = new THREE.Group();
  cyl(r, r, h, M.plastic(color), 0, 0, 0, g);
  cyl(r * 0.93, r * 0.93, 0.01, M.steel(), 0, h, 0, g);
  // stripe
  const stripe = mesh(new THREE.CylinderGeometry(r * 1.003, r * 1.003, h * 0.98, 32, 1, true, 0, 0.9), M.plastic('#c9ced8'), 0, h / 2, 0, g);
  stripe.castShadow = false;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// Thin lead (wire leg) from a to b as a cylinder.
export function leg(parent, a, b, r = 0.022, mat = M.tin()) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true;
  parent.add(m);
  return m;
}

// Leg made of several points (bent leads).
export function bentLeg(parent, pts, r = 0.022, mat = M.tin()) {
  for (let i = 0; i < pts.length - 1; i++) leg(parent, pts[i], pts[i + 1], r, mat);
  // joints
  const jg = new THREE.SphereGeometry(r, 8, 6);
  for (let i = 1; i < pts.length - 1; i++) { const j = new THREE.Mesh(jg, mat); j.position.copy(pts[i]); parent.add(j); }
}

export function silkFont(px, weight = 700) {
  return `${weight} ${px}px "JetBrains Mono Variable", "Inter Variable", monospace`;
}
