// Renderer, camera, lights, environment, post-processing and the workbench surface.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { canvasTex, setMaxAnisotropy } from './kit.js';

export function createStage(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);
  setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c0e11');
  scene.fog = new THREE.Fog('#0c0e11', 140, 260);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(32, container.clientWidth / container.clientHeight, 0.5, 600);
  camera.position.set(-2, 24, 28);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 6;
  controls.maxDistance = 140;
  controls.target.set(0, 0, 2);
  controls.screenSpacePanning = false;

  // Lights: warm key with soft shadows, cool rim, faint hemisphere fill.
  const key = new THREE.DirectionalLight('#fff1dc', 2.1);
  key.position.set(18, 34, 14);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  const sc = key.shadow.camera;
  sc.left = -34; sc.right = 34; sc.top = 26; sc.bottom = -26; sc.near = 5; sc.far = 90;
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 3;
  scene.add(key);
  scene.add(key.target);

  const rim = new THREE.DirectionalLight('#9cc4ff', 1.1);
  rim.position.set(-26, 18, -30);
  scene.add(rim);

  scene.add(new THREE.HemisphereLight('#cfe0ff', '#2a2118', 0.35));

  buildBench(scene);

  // Post: MSAA render target -> scene -> GTAO -> bloom (only bright emissives) -> output.
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, size.x, size.y);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.85;
  gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.7, 0.45, 4.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // Quality: 'alto' (everything on) or 'leve' (for weak or software-rendered GPUs):
  // 1x resolution, smaller shadow map, no ambient occlusion (GTAO), no MSAA. Bloom stays: it makes lit LEDs glow.
  let quality = 'alto';
  function setQuality(q) {
    quality = q === 'leve' ? 'leve' : 'alto';
    const low = quality === 'leve';
    renderer.setPixelRatio(low ? 1 : Math.min(window.devicePixelRatio, 2));
    const sm = low ? 1024 : 4096;
    key.shadow.mapSize.set(sm, sm);
    if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
    gtao.enabled = !low;
    for (const t of [composer.renderTarget1, composer.renderTarget2]) { t.samples = low ? 0 : 4; t.dispose(); }
    resize();
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  }
  window.addEventListener('resize', resize);

  const tickers = new Set();
  const clock = new THREE.Clock();
  function loop() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    for (const fn of tickers) fn(dt, t);
    controls.update();
    composer.render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  return { renderer, scene, camera, controls, composer, setQuality, get quality() { return quality; }, onTick: (fn) => { tickers.add(fn); return () => tickers.delete(fn); } };
}

// Dark walnut desk + green self-healing cutting mat with a cm grid and rulers.
function buildBench(scene) {
  const wood = canvasTex(1024, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#2a1d14'); g.addColorStop(1, '#22170f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = Math.random() * h;
      ctx.strokeStyle = `rgba(${60 + Math.random() * 30},${40 + Math.random() * 20},${25},${0.08 + Math.random() * 0.12})`;
      ctx.lineWidth = 0.6 + Math.random() * 2.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 4 + Math.random() * 1.5);
      ctx.stroke();
    }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  wood.repeat.set(3, 3);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.62, metalness: 0 }));
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.21;
  desk.receiveShadow = true;
  scene.add(desk);

  const MW = 90, MD = 60; // mat size in cm
  const ppcm = 28;
  const matTex = canvasTex(MW * ppcm, MD * ppcm, (ctx, w, h) => {
    ctx.fillStyle = '#1d4a3b';
    ctx.fillRect(0, 0, w, h);
    // subtle mottling
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.018})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 2 + Math.random() * 6);
    }
    const m = 3 * ppcm; // margin
    for (let x = 0; x <= MW - 6; x++) {
      const px = m + x * ppcm;
      ctx.strokeStyle = x % 5 === 0 ? 'rgba(190,230,210,0.22)' : 'rgba(190,230,210,0.08)';
      ctx.lineWidth = x % 10 === 0 ? 2.4 : 1.2;
      ctx.beginPath(); ctx.moveTo(px, m); ctx.lineTo(px, h - m); ctx.stroke();
    }
    for (let y = 0; y <= MD - 6; y++) {
      const py = m + y * ppcm;
      ctx.strokeStyle = y % 5 === 0 ? 'rgba(190,230,210,0.22)' : 'rgba(190,230,210,0.08)';
      ctx.lineWidth = y % 10 === 0 ? 2.4 : 1.2;
      ctx.beginPath(); ctx.moveTo(m, py); ctx.lineTo(w - m, py); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(200,235,215,0.55)';
    ctx.font = `600 ${ppcm * 0.6}px "JetBrains Mono Variable", monospace`;
    ctx.textAlign = 'center';
    for (let x = 0; x <= MW - 6; x += 5) ctx.fillText(String(x), m + x * ppcm, m - ppcm * 0.6);
    ctx.textAlign = 'right';
    for (let y = 0; y <= MD - 6; y += 5) ctx.fillText(String(y), m - ppcm * 0.4, m + y * ppcm + ppcm * 0.2);
    // 45° guide lines
    ctx.strokeStyle = 'rgba(190,230,210,0.10)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(m, h - m); ctx.lineTo(m + (h - 2 * m), m); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w - m, h - m); ctx.lineTo(w - m - (h - 2 * m), m); ctx.stroke();
    ctx.font = `700 ${ppcm * 0.9}px "Space Grotesk Variable", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(200,235,215,0.35)';
    ctx.fillText('BANCADA · SELF-HEALING MAT', m, h - m + ppcm * 1.6);
  });
  const matMat = new THREE.MeshPhysicalMaterial({ map: matTex, roughness: 0.78, metalness: 0, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color('#3a6e5c') });
  const mat = new THREE.Mesh(new THREE.BoxGeometry(MW, 0.2, MD), [
    new THREE.MeshStandardMaterial({ color: '#163a2e', roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: '#163a2e', roughness: 0.8 }),
    matMat, new THREE.MeshStandardMaterial({ color: '#163a2e' }),
    new THREE.MeshStandardMaterial({ color: '#163a2e', roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: '#163a2e', roughness: 0.8 }),
  ]);
  mat.position.y = -0.1;
  mat.receiveShadow = true;
  mat.name = 'bench';
  scene.add(mat);
}
