import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/space-grotesk';
import './style.css';
import * as THREE from 'three';
import { createStage } from './scene/stage.js';
import { Workbench } from './workbench.js';
import { UI } from './ui.js';
import { Interaction } from './interaction.js';
import { loadThumbs, cachedThumbs } from './thumbs.js';
import { FreeBench } from './freebench.js';

const loader = document.createElement('div');
loader.className = 'loader';
loader.innerHTML = '<div class="in">Montando a bancada…<div class="bar"><i></i></div></div>';
document.getElementById('app').appendChild(loader);

// No 3D in this browser (no WebGL 2): say so in plain words instead of hanging on "Montando a bancada…"
function no3D(detail) {
  loader.innerHTML = `<div class="in no3d">
    <div class="big">😕 Este navegador não está mostrando 3D</div>
    <p>A Bancada precisa do <b>WebGL 2</b>, o 3D do navegador. Quase todo computador tem, mas às vezes ele está desligado. Tente, nesta ordem:</p>
    <ol>
      <li><b>Atualize o navegador</b> (Chrome, Edge ou Firefox) e abra a página de novo.</li>
      <li>Ligue a <b>aceleração de hardware</b>: no Chrome/Edge, Configurações → Sistema → "Usar aceleração de hardware quando disponível". Depois reinicie o navegador.</li>
      <li><b>Atualize o driver de vídeo</b> do computador (Intel, AMD ou NVIDIA).</li>
      <li>Ainda não foi? Experimente outro navegador ou outro computador. Computador da escola pode ter o 3D bloqueado pelo administrador.</li>
    </ol>
    ${detail ? `<small>Detalhe técnico: ${String(detail).replace(/[<>&]/g, '')}</small>` : ''}
  </div>`;
}
// ?sem3d shows this screen on purpose (to check it, or show someone what it looks like)
const webgl2 = !new URLSearchParams(location.search).has('sem3d') && (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
if (!webgl2) { no3D(); await new Promise(() => {}); } // stop here: nothing else can run without 3D

await Promise.all([
  document.fonts.load('700 20px "JetBrains Mono Variable"'),
  document.fonts.load('800 20px "Space Grotesk Variable"'),
  document.fonts.load('500 20px "Inter Variable"'),
]);

let stage;
try { stage = createStage(document.getElementById('viewport')); } catch (e) { console.error(e); no3D(e.message); await new Promise(() => {}); }
const wb = new Workbench(stage);
const ui = new UI(document.getElementById('ui'), { wb, stage });
const ix = new Interaction(stage, wb, ui);
const fb = new FreeBench(wb, ui, ix);
ui.fb = fb; ix.fb = fb; ui.ix = ix;
fb.onChange = () => { ui.syncHistory(); ui.runCheck(); ui.challengeProgress(); };
ui.onIssueHover = (uids, on) => {
  ix.selBox.visible = false;
  const inst = on && uids.map((u) => wb.parts.get(u)).find((i) => i && !i.isBreadboard && !i.def?.mcu) || (on && wb.parts.get(uids[0]));
  if (inst) { ix.selBox.setFromObject(inst.group); ix.selBox.visible = true; }
};

// ---------------------------------------------------------------- camera framing (respecting the side panels)
const camAnim = { active: false };
function applyViewOffset() {
  const W = window.innerWidth, H = window.innerHeight;
  const { left, right, bottom } = ui.panelInsets();
  // shift the projection so the scene centres in the part of the screen not covered by panels/sheets
  stage.camera.setViewOffset(W, H, (right - left) / 2, bottom / 2, W, H);
  stage.camera.updateProjectionMatrix();
  const mid = left + (W - left - right) / 2;
  for (const el of [ui.toolbar, ui.hint, ui.welcome, ui.toastEl, ui.issuesEl]) el.style.left = mid + 'px';
}
function frame(box, { dir, dur = 1.1 } = {}) {
  applyViewOffset(); // panels/sheets may have changed since the last layout (phones: sheet opened or closed)
  if (!box || box.isEmpty()) box = new THREE.Box3(new THREE.Vector3(-12, 0, -8), new THREE.Vector3(12, 2, 8));
  const W = window.innerWidth, H = window.innerHeight;
  const { left, right, bottom } = ui.panelInsets();
  const weff = Math.max(Math.min(300, W - 24), W - left - right - 40);
  const heff = bottom ? Math.max(160, H - bottom - 70) : H; // phones: only the strip above the sheet (70: top buttons + toolbar)
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const vf = THREE.MathUtils.degToRad(stage.camera.fov) / 2;
  const vfe = Math.atan(Math.tan(vf) * (heff / H)); // vertical half-angle of the visible strip
  const hf = Math.atan(Math.tan(vf) * (weff / H));
  const d = Math.max((size.x * 0.54) / Math.tan(hf), (Math.max(size.z, 6) * 0.38) / Math.tan(vfe)) + size.y;
  const v = (dir || new THREE.Vector3(-0.05, 0.78, 0.62)).clone().normalize();
  const toPos = center.clone().addScaledVector(v, d);
  Object.assign(camAnim, { active: true, t0: performance.now() / 1000, t: 0, dur, fromPos: stage.camera.position.clone(), fromTgt: stage.controls.target.clone(), toPos, toTgt: center });
}
stage.onTick((dt) => {
  if (!camAnim.active) return;
  camAnim.t = Math.min(1, (performance.now() / 1000 - camAnim.t0) / camAnim.dur);
  const k = 1 - Math.pow(1 - camAnim.t, 3);
  stage.camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, k);
  stage.controls.target.lerpVectors(camAnim.fromTgt, camAnim.toTgt, k);
  if (camAnim.t >= 1) camAnim.active = false;
});
stage.renderer.domElement.addEventListener('pointerdown', () => (camAnim.active = false));
stage.renderer.domElement.addEventListener('wheel', () => (camAnim.active = false), { passive: true });
window.addEventListener('resize', applyViewOffset);
applyViewOffset();
// in dev the stylesheet can land after this module runs: measure the panels again once everything is laid out
window.addEventListener('load', () => requestAnimationFrame(applyViewOffset));
for (const p of [ui.left, ui.right]) p.addEventListener('transitionend', (e) => { if (e.target === p && e.propertyName === 'transform') applyViewOffset(); });

// ---------------------------------------------------------------- wiring UI <-> scene
const showcase = () => { wb.showcase(ui.inv); frame(wb.targetBounds); ui.renderInventory(); };
ui.onShowcase = showcase;
ui.onInventory = () => { if (!(ui.view.name === 'detail' && ui.view.assembled) && ui.mode !== 'free') showcase(); };
ui.onAssembled = () => frame(wb.targetBounds);
ui.onFrame = () => frame(wb.parts.size ? wb.bounds() : null);
ui.onLayout = () => { setTimeout(() => { applyViewOffset(); }, 360); };
ui.onMode = (m) => {
  ix.cancelWiring(); ix.select(null);
  if (m !== 'free') return;
  if ((wb.mode === 'showcase' || !wb.parts.size) && fb.loadSaved()) {
    frame(wb.bounds());
    ui.toast('Sua última montagem livre foi restaurada');
    return;
  }
  ui.toast('Modo livre: arraste peças e ligue fios clicando nos pinos');
};
ui.onImported = () => frame(wb.bounds());
ui.onAddPart = (id) => {
  if (ui.mode !== 'free') ui.setMode('free');
  if (wb.mode === 'showcase') { wb.clear(); wb.mode = 'free'; }
  fb.commit();
  const inst = wb.addFree(id);
  ix.select({ inst });
};
ui.onStepHover = (s, on) => {
  for (const w of wb.wires) w.setHighlight(false);
  ix.select(null);
  if (!on) return;
  if (s.wire) wb.highlight({ wire: s.wire });
  else if (s.part && wb.parts.get(s.part)) { ix.selBox.setFromObject(wb.parts.get(s.part).group); ix.selBox.visible = true; }
};
wb.on((ev) => { if (ev.type === 'demo' && ui.view.name === 'detail') ui.renderDetail(); });

// first scene
// ---------------------------------------------------------------- graphics quality (weak PCs)
// saved choice wins; otherwise software rendering starts light, and a slow first few seconds switch to light.
const QKEY = 'bancada.graficos.v1';
const gpuName = (() => { try { const gl = stage.renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''; } catch { return ''; } })();
const softwareGPU = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpuName);
const savedQ = (() => { try { return localStorage.getItem(QKEY); } catch { return null; } })();
const saveQ = (q) => { try { localStorage.setItem(QKEY, q); } catch { /* private mode */ } };
const syncQ = () => {
  const b = ui.toolbar.querySelector('.quality');
  b.classList.toggle('on', stage.quality === 'leve');
  b.querySelector('.ql').textContent = stage.quality === 'leve' ? 'Gráficos: leve' : 'Gráficos: alto';
};
function setQuality(q, { save = true } = {}) { stage.setQuality(q); if (save) saveQ(q); syncQ(); }
ui.onQuality = () => {
  const q = stage.quality === 'leve' ? 'alto' : 'leve';
  setQuality(q);
  ui.toast(q === 'leve' ? 'Gráficos leves: mais rápido, um pouco menos bonito' : 'Gráficos altos: sombras e acabamento completos');
};
if (savedQ === 'leve' || savedQ === 'alto') setQuality(savedQ, { save: false });
else if (softwareGPU) setQuality('leve', { save: false });
syncQ();
if (!savedQ && stage.quality === 'alto') {
  // measure real frame times for ~2 s, starting after the first scene settles
  const times = [];
  let last = 0, start = performance.now() + 2500;
  const stop = stage.onTick(() => {
    const now = performance.now();
    if (document.visibilityState !== 'visible' || now < start) { last = 0; return; }
    if (last && now - last < 250) times.push(now - last); // longer gaps are hitches or a throttled tab, not a slow GPU
    last = now;
    if (times.length < 120) return;
    stop();
    const med = times.sort((x, y) => x - y)[times.length >> 1];
    if (med > 34) { // under ~30 frames per second
      setQuality('leve');
      ui.toast('Seu computador estava lento no 3D, então liguei os gráficos leves.', { label: 'Voltar ao alto', fn: () => setQuality('alto') });
    }
  });
}

if (Object.keys(ui.inv).length) showcase();
else frame(null, { dur: 0.01 });
stage.camera.position.set(-4, 60, 70);

requestAnimationFrame(() => {
  loader.classList.add('off');
  setTimeout(() => loader.remove(), 700);
});
// thumbnails: instantly from the cache; otherwise rendered after the first frames so the scene shows up fast
cachedThumbs().then((t) => {
  if (t) ui.setThumbs(t);
  else setTimeout(async () => ui.setThumbs((await loadThumbs()).thumbs), 300);
});

window.__app = { stage, wb, ui, ix, fb, frame };
