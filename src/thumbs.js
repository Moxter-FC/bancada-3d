// Renders a small studio thumbnail of each part, once, into data URLs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PARTS } from './parts/index.js';

const VIEW = {
  breadboard: { dist: 1.25, el: 0.9 }, uno: { el: 0.85 }, esp32: { el: 0.85 }, nano: { el: 0.85 },
  hcsr04: { az: 0.25, el: 0.35 }, lcd: { el: 1.0 }, oled: { el: 1.0 }, servo: { az: 0.7, el: 0.5, fitIgnoreCable: true },
  led: { el: 0.3, opts: { color: 'red' } }, resistor: { el: 0.5 }, ldr: { el: 0.4 }, dc_motor: { az: 0.6, el: 0.45 },
};

// ---- cache in IndexedDB, keyed by a hash of the part sources (computed in vite.config.js)
const DB = 'bancada', STORE = 'thumbs';
const HASH = typeof __PARTS_HASH__ !== 'undefined' ? __PARTS_HASH__ : 'dev';
function idb() {
  return new Promise((res, rej) => {
    const rq = indexedDB.open(DB, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
}
async function idbOp(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, mode);
    const rq = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); res(rq?.result); };
    tx.onerror = () => { db.close(); rej(tx.error); };
  });
}

export async function cachedThumbs() {
  try {
    const rec = await idbOp('readonly', (s) => s.get('all'));
    if (rec && rec.hash === HASH && Object.keys(PARTS).every((id) => rec.thumbs[id])) return rec.thumbs;
  } catch (e) { console.warn('thumb cache', e); }
  return null;
}

// Cached thumbnails when the parts haven't changed, otherwise render and store them.
export async function loadThumbs() {
  const hit = await cachedThumbs();
  if (hit) return { thumbs: hit, cached: true };
  const thumbs = await renderThumbs();
  try { await idbOp('readwrite', (s) => s.put({ hash: HASH, thumbs, at: Date.now() }, 'all')); } catch (e) { console.warn('thumb cache', e); }
  return { thumbs, cached: false };
}

export async function renderThumbs(size = 128) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(size * 2, size * 2);
  r.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const key = new THREE.DirectionalLight('#fff4e6', 2.4); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#9cc4ff', 1.2); rim.position.set(-4, 3, -5); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.01, 200);
  const out = {};
  for (const [id, def] of Object.entries(PARTS)) {
    const v = VIEW[id] || {};
    const inst = def.build(v.opts || {});
    const g = inst.group;
    scene.add(g);
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g);
    if (id === 'servo') box.min.z = -1.0;
    const c = box.getCenter(new THREE.Vector3());
    const s = box.getSize(new THREE.Vector3()).length();
    const az = v.az ?? 0.65, el = v.el ?? 0.7;
    const d = s * (v.dist || 1.55);
    cam.position.set(c.x + Math.sin(az) * Math.cos(el) * d, c.y + Math.sin(el) * d, c.z + Math.cos(az) * Math.cos(el) * d);
    cam.lookAt(c);
    r.render(scene, cam);
    out[id] = r.domElement.toDataURL('image/png');
    scene.remove(g);
    await new Promise((res) => setTimeout(res, 0));
  }
  r.dispose();
  return out;
}
