// Off-board modules (sit on the bench, wired with female jumpers). Pins point toward local −z unless noted.
import * as THREE from 'three';
import { M, P, box, cyl, mesh, decal, V, maleHeader, icChip, smd, eCap, silkFont, instanced, rbox, canvasTex, saturated, bentLeg } from '../scene/kit.js';
import { makePart } from './core.js';

const BACK = V(0, 0, -1);

// Horizontal male header along x at the −z edge of a board, pins pointing −z. Returns tip positions.
function edgeHeader(parent, names, { x0, z, y, pinOut = 0.6, color = '#141518' }) {
  const tips = [];
  const blocks = [], pins = [];
  names.forEach((n, i) => {
    const x = x0 + i * P;
    blocks.push(V(x, y, z - 0.12));
    pins.push(V(x, y, z - 0.12 - pinOut / 2));
    tips.push(V(x, y, z - 0.12 - pinOut));
  });
  instanced(rbox(P * 0.98, 0.25, 0.25, 0.015), M.plastic(color), blocks, parent);
  const pg = new THREE.BoxGeometry(0.064, 0.064, pinOut + 0.3);
  instanced(pg, M.gold(), pins, parent);
  // bent part going down into the PCB
  return tips;
}

function pinTable(names, tips, labels = {}, dir = BACK) {
  const o = {};
  names.forEach((n, i) => (o[n] = { pos: tips[i], dir: dir.clone(), kind: 'male', label: labels[n] || n }));
  return o;
}

function label(parent, w, d, y, lines, { color = '#f2f4f6', px = 0.12, x = 0, z = 0, align = 'center' } = {}) {
  decal(w, d, (ctx, s) => {
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
    lines.forEach(([t, lx, lz, size, weight]) => { ctx.font = silkFont((size || px) * s, weight || 700); ctx.fillText(t, lx * s, lz * s); });
  }, y, parent, { ppcm: 360, x, z });
}

// ---------------------------------------------------------------- HC-SR04
export const hcsr04 = {
  id: 'hcsr04', name: 'Sensor ultrassônico HC-SR04', short: 'Ultrassônico', category: 'Sensores',
  desc: 'Mede distância de 2 cm a 4 m por eco ultrassônico. Alimentação de 5 V.',
  build() {
    const g = new THREE.Group();
    // printed stand
    box(5.0, 0.35, 1.6, M.plastic('#3b3f46'), 0, 0, 0, g, 0.08);
    const board = new THREE.Group();
    const W = 4.5, H = 2.0;
    box(W, H, 0.16, M.pcb('#1257a6'), 0, 0, 0, board, 0.03);
    for (const x of [-1.3, 1.3]) {
      const t = new THREE.Group();
      const can = cyl(0.8, 0.8, 1.15, M.steel(), 0, 0, 0, t, 48);
      const meshTex = canvasTex(256, 256, (ctx, w) => {
        ctx.fillStyle = '#2a2c30'; ctx.fillRect(0, 0, w, w);
        ctx.strokeStyle = '#5b5f66'; ctx.lineWidth = 2;
        for (let i = -w; i < w * 2; i += 9) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + w, w); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i, w); ctx.lineTo(i + w, 0); ctx.stroke(); }
      });
      const face = mesh(new THREE.CircleGeometry(0.66, 48), new THREE.MeshStandardMaterial({ map: meshTex, roughness: 0.7, metalness: 0.4 }), 0, 1.152, 0, t);
      face.rotation.x = -Math.PI / 2;
      const rim = mesh(new THREE.TorusGeometry(0.73, 0.07, 10, 48), M.steel(), 0, 1.15, 0, t); rim.rotation.x = Math.PI / 2;
      t.rotation.x = Math.PI / 2;
      t.position.set(x, H / 2, 0.08);
      board.add(t);
    }
    const xtal = new THREE.Group(); box(1.0, 0.36, 0.38, M.steel(), 0, 0, 0, xtal, 0.17); xtal.position.set(0, H - 0.5, 0.16); board.add(xtal);
    board.position.set(0, 0.35, 0);
    g.add(board);
    const front = new THREE.Group();
    decal(W, H, (ctx, s) => {
      ctx.fillStyle = '#f2f4f6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = silkFont(0.2 * s, 800); ctx.fillText('HC-SR04', W / 2 * s, 0.22 * s);
      ctx.font = silkFont(0.13 * s, 700); ctx.fillText('T', 0.25 * s, 1.75 * s); ctx.fillText('R', (W - 0.25) * s, 1.75 * s);
      ctx.font = silkFont(0.1 * s, 700); ['Vcc', 'Trig', 'Echo', 'Gnd'].forEach((t, i) => ctx.fillText(t, (W / 2 + (i - 1.5) * 0.254) * s, -0.0 * s + 0.08 * s));
    }, 0, front, { ppcm: 300 });
    front.rotation.x = Math.PI / 2;
    front.position.set(0, 0.35 + H / 2, 0.085);
    g.add(front);
    // header on top edge, pins pointing up
    const names = ['VCC', 'Trig', 'Echo', 'GND'];
    const tips = maleHeader(g, { n: 4, x0: -1.5 * P, z: 0.0, y: 0.35 + H, pinLen: 0.75 });
    const pins = {};
    names.forEach((n, i) => (pins[n] = { pos: tips[i], dir: V(0, 1, 0), kind: 'male', label: n }));
    return makePart(this, g, pins, { needs5V: true });
  },
};

// ---------------------------------------------------------------- DHT11 module
export const dht11 = {
  id: 'dht11', name: 'Sensor DHT11 (temperatura e umidade)', short: 'DHT11', category: 'Sensores',
  desc: 'Lê temperatura (0–50 °C) e umidade (20–90 %). Saída digital de um fio.',
  build() {
    const g = new THREE.Group();
    const W = 1.6, D = 2.8;
    box(W, 0.16, D, M.pcb('#1a1a1d'), 0, 0.02, 0, g, 0.03);
    const top = 0.18;
    const s = new THREE.Group();
    box(1.2, 0.55, 1.55, M.plastic('#2f7fd1'), 0, 0, 0, s, 0.05);
    // grille slots
    const slots = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) slots.push(V(-0.32 + c * 0.32, 0.551, 0.05 + r * 0.3 - 0.45));
    instanced(new THREE.BoxGeometry(0.2, 0.012, 0.16), M.black(), slots, s);
    s.position.set(0, top, 0.35);
    g.add(s);
    smd(g, -0.45, top, -0.75); smd(g, 0.45, top, -0.75, { body: '#c7a77a' });
    const ledMat = new THREE.MeshStandardMaterial({ color: '#ff3a3a', emissive: '#ff2010', emissiveIntensity: 6 });
    smd(g, 0.45, top, -0.45, { body: '#ff3a3a' }).children[0].material = ledMat;
    const names = ['DATA', 'VCC', 'GND'];
    const tips = edgeHeader(g, names, { x0: -P, z: -D / 2 + 0.25, y: 0.3 });
    label(g, W, 0.5, top + 0.002, [['S', 0.55, 0.25, 0.14], ['+', 0.8, 0.25, 0.16], ['−', 1.05, 0.25, 0.16]], { z: -D / 2 + 0.45 });
    return makePart(this, g, pinTable(names, tips, { DATA: 'S (dados)' }));
  },
};

// ---------------------------------------------------------------- PIR HC-SR501
export const pir = {
  id: 'pir', name: 'Sensor de presença PIR HC-SR501', short: 'PIR', category: 'Sensores',
  desc: 'Detecta movimento de pessoas e animais até ~7 m. Saída digital HIGH quando detecta.',
  build() {
    const g = new THREE.Group();
    const W = 3.2, D = 2.4;
    box(W, 0.16, D, M.pcb('#1e7a3c'), 0, 0.25, 0, g, 0.04);
    for (const [x, z] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) cyl(0.12, 0.12, 0.25, M.plastic('#d9d9d9'), x, 0, z, g, 12);
    const top = 0.41;
    box(2.3, 0.08, 2.3, M.plastic('#eeeeea'), 0, top, 0, g, 0.03);
    const dome = mesh(new THREE.SphereGeometry(1.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#f4f3ee', roughness: 0.45, transmission: 0.0, clearcoat: 0.3, flatShading: true }), 0, top + 0.08, 0, g);
    dome.scale.y = 0.95;
    // trimpots on side
    for (const x of [-0.7, 0.7]) { const t = new THREE.Group(); box(0.5, 0.35, 0.5, M.plastic('#f08a24'), 0, 0, 0, t, 0.05); box(0.06, 0.02, 0.3, M.plastic('#fff'), 0, 0.351, 0, t); t.position.set(x, 0.1, D / 2 - 0.1); t.rotation.x = Math.PI; t.position.y = 0.25; g.add(t); }
    const names = ['VCC', 'OUT', 'GND'];
    const tips = edgeHeader(g, names, { x0: -P, z: -D / 2 + 0.1, y: 0.15 });
    return makePart(this, g, pinTable(names, tips, { OUT: 'OUT (saída)' }), { needs5V: true });
  },
};

// ---------------------------------------------------------------- OLED 0.96" SSD1306
export const oled = {
  id: 'oled', name: 'Display OLED 0,96" I2C', short: 'OLED', category: 'Displays',
  desc: 'Tela 128×64 monocromática, interface I2C (SDA/SCL). Mostra texto e gráficos nítidos.',
  build() {
    const g = new THREE.Group();
    const W = 2.7, D = 2.8;
    box(W, 0.12, D, M.pcb('#1a3f8f'), 0, 0.02, 0, g, 0.03);
    for (const [x, z] of [[-1.15, -1.2], [1.15, -1.2], [-1.15, 1.2], [1.15, 1.2]]) { const r = cyl(0.13, 0.13, 0.005, M.gold(), x, 0.141, z, g, 16); }
    const top = 0.14;
    box(2.65, 0.1, 1.95, M.blackGloss(), 0, top, 0.25, g, 0.01);
    // dynamic screen texture
    const cnv = document.createElement('canvas'); cnv.width = 128; cnv.height = 64;
    const tex = new THREE.CanvasTexture(cnv); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.6, roughness: 0.15 }));
    scr.rotation.x = -Math.PI / 2; scr.position.set(0, top + 0.101, 0.2);
    g.add(scr);
    const ribbon = box(1.0, 0.03, 0.35, M.plastic('#c98a2a'), 0, top - 0.02, 1.25, g);
    const names = ['GND', 'VCC', 'SCL', 'SDA'];
    const tips = edgeHeader(g, names, { x0: -1.5 * P, z: -D / 2 + 0.2, y: 0.28 });
    label(g, W, 0.5, top + 0.001, [['GND', 0.98, 0.25, 0.1], ['VCC', 1.23, 0.25, 0.1], ['SCL', 1.48, 0.25, 0.1], ['SDA', 1.73, 0.25, 0.1]], { z: -D / 2 + 0.55 });
    function show(lines, { invertTop = true } = {}) {
      const c = cnv.getContext('2d');
      c.imageSmoothingEnabled = false;
      c.fillStyle = '#000'; c.fillRect(0, 0, 128, 64);
      lines.forEach((l, i) => {
        const big = typeof l === 'object' && l.big;
        const t = typeof l === 'object' ? l.t : l;
        // classic two-colour module: top 16 rows yellow, rest cyan-blue
        c.fillStyle = i === 0 && invertTop ? '#ffd43a' : '#8fe3ff';
        c.font = `700 ${big ? 22 : 11}px "JetBrains Mono Variable", monospace`;
        c.textBaseline = 'top';
        c.fillText(t, 2, big ? 26 : i === 0 ? 2 : 18 + (i - 1) * 16);
      });
      // hard threshold so it looks like real pixels
      const img = c.getImageData(0, 0, 128, 64);
      for (let k = 0; k < img.data.length; k += 4) { const on = img.data[k] + img.data[k + 1] + img.data[k + 2] > 260; if (!on) { img.data[k] = img.data[k + 1] = img.data[k + 2] = 0; } }
      c.putImageData(img, 0, 0);
      tex.needsUpdate = true;
    }
    show(['', '', '']);
    return makePart(this, g, pinTable(names, tips), { screen: { show, mat: scr.material } });
  },
};

// ---------------------------------------------------------------- LCD 16x2 + I2C backpack
export const lcd = {
  id: 'lcd', name: 'Display LCD 16×2 com módulo I2C', short: 'LCD 16×2', category: 'Displays',
  desc: 'Duas linhas de 16 caracteres com backlight. Com o módulo I2C usa só 4 fios.',
  build() {
    const g = new THREE.Group();
    const W = 8.0, D = 3.6, y0 = 1.0;
    for (const [x, z] of [[-3.75, -1.55], [3.75, -1.55], [-3.75, 1.55], [3.75, 1.55]]) cyl(0.14, 0.14, y0, M.plastic('#c9ccd1'), x, 0, z, g, 12);
    box(W, 0.16, D, M.pcb('#1d7a3a'), 0, y0, 0, g, 0.03);
    // backpack under the board
    box(4.2, 0.12, 1.9, M.pcb('#1a1a1d'), -1.4, y0 - 0.55, 0, g, 0.02);
    box(1.0, 0.4, 0.5, M.plastic('#2a62c8'), -0.5, y0 - 0.43, 0.5, g, 0.04); // contrast pot
    const top = y0 + 0.16;
    box(7.1, 0.72, 2.4, M.black(), 0, top, 0, g, 0.03);
    const cnv = document.createElement('canvas'); cnv.width = 1024; cnv.height = 240;
    const tex = new THREE.CanvasTexture(cnv); tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.5), new THREE.MeshStandardMaterial({ color: '#0a0a0a', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.1, roughness: 0.2 }));
    scr.rotation.x = -Math.PI / 2; scr.position.set(0, top + 0.725, 0);
    g.add(scr);
    const glyph = document.createElement('canvas'); glyph.width = 1024; glyph.height = 240;
    function show(l1 = '', l2 = '') {
      const c = cnv.getContext('2d');
      const cw = 1024 / 16, rh = 120, pw = cw - 8, ph = rh - 20;
      const dx = pw / 5, dy = ph / 8;
      c.fillStyle = '#2257d8'; c.fillRect(0, 0, 1024, 240);
      // unlit dots
      c.fillStyle = 'rgba(255,255,255,0.06)';
      for (let row = 0; row < 2; row++) for (let col = 0; col < 16; col++) for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) c.fillRect(col * cw + 4 + i * dx + 0.8, row * rh + 10 + j * dy + 0.8, dx - 1.6, dy - 1.6);
      // glyph layer masked into 5x8 dots
      const g2 = glyph.getContext('2d');
      g2.clearRect(0, 0, 1024, 240);
      g2.fillStyle = '#f2f8ff'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      g2.font = `700 ${ph * 0.95}px "JetBrains Mono Variable", monospace`;
      for (let row = 0; row < 2; row++) for (let col = 0; col < 16; col++) {
        const ch = (row ? l2 : l1)[col];
        if (ch && ch !== ' ') g2.fillText(ch, col * cw + 4 + pw / 2, row * rh + 10 + ph / 2 + 4);
      }
      g2.globalCompositeOperation = 'destination-in';
      g2.beginPath();
      for (let row = 0; row < 2; row++) for (let col = 0; col < 16; col++) for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) g2.rect(col * cw + 4 + i * dx + 0.8, row * rh + 10 + j * dy + 0.8, dx - 1.6, dy - 1.6);
      g2.fill();
      g2.globalCompositeOperation = 'source-over';
      c.drawImage(glyph, 0, 0);
      tex.needsUpdate = true;
    }
    show('', '');
    // backpack header at −x end, pins pointing −x
    const names = ['GND', 'VCC', 'SDA', 'SCL'];
    const pins = {};
    const blocks = [], pp = [];
    names.forEach((n, i) => {
      const z = (i - 1.5) * P;
      blocks.push(V(-3.55, y0 - 0.55, z)); pp.push(V(-3.55 - 0.4, y0 - 0.55, z));
      pins[n] = { pos: V(-3.55 - 0.72, y0 - 0.55, z), dir: V(-1, 0, 0), kind: 'male', label: n };
    });
    instanced(rbox(0.25, 0.25, P * 0.98, 0.015), M.black(), blocks, g);
    instanced(new THREE.BoxGeometry(0.75, 0.064, 0.064), M.gold(), pp, g);
    return makePart(this, g, pins, { needs5V: true, screen: { show } });
  },
};

// ---------------------------------------------------------------- Relay module 1 channel
export const relay = {
  id: 'relay', name: 'Módulo relé 5 V (1 canal)', short: 'Relé', category: 'Saídas',
  desc: 'Liga cargas maiores (lâmpada, bomba, ventilador). Atenção: nunca mexa com 127/220 V energizado.',
  build() {
    const g = new THREE.Group();
    const W = 5.0, D = 2.6;
    box(W, 0.16, D, M.pcb('#1257a6'), 0, 0.02, 0, g, 0.03);
    const top = 0.18;
    const rel = new THREE.Group();
    box(1.9, 1.55, 1.5, M.plastic('#2266d4'), 0, 0, 0, rel, 0.05);
    rel.position.set(0.2, top, 0.1); g.add(rel);
    label(g, 1.9, 1.5, top + 1.552, [['SONGLE', 0.95, 0.35, 0.16, 800], ['SRD-05VDC-SL-C', 0.95, 0.7, 0.1], ['10A 250VAC', 0.95, 0.95, 0.1], ['10A 30VDC', 0.95, 1.15, 0.1]], { x: 0.2, z: 0.1 });
    // screw terminal (COM NO NC) at +x
    const term = new THREE.Group();
    box(0.75, 0.95, 1.55, M.plastic('#1f8a4c'), 0, 0, 0, term, 0.03);
    const tpos = [];
    for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.5; cyl(0.15, 0.15, 0.04, M.steel(), 0, 0.95, z, term, 16); box(0.04, 0.01, 0.2, M.black(), 0, 0.991, z, term); tpos.push(V(W / 2 - 0.4, top + 0.99, z)); }
    term.position.set(W / 2 - 0.4, top, 0); g.add(term);
    smd(g, -1.6, top, 0.8, { body: '#c7a77a' }); smd(g, -1.6, top, -0.2);
    const ledMat = new THREE.MeshStandardMaterial({ color: '#ff3a3a', emissive: '#ff2010', emissiveIntensity: 0 });
    smd(g, -1.9, top, 0.4, { body: '#ff3a3a' }).children[0].material = ledMat;
    const pwr = smd(g, -1.9, top, -0.6, { body: '#3aff6a' }); pwr.children[0].material = new THREE.MeshStandardMaterial({ color: '#3aff6a', emissive: '#20ff50', emissiveIntensity: 6 });
    // header at −x pointing −x
    const names = ['IN', 'VCC', 'GND'];
    const pins = {};
    const blocks = [], pp = [];
    names.forEach((n, i) => {
      const z = (i - 1) * P;
      blocks.push(V(-W / 2 + 0.22, 0.31, z)); pp.push(V(-W / 2 - 0.15, 0.31, z));
      pins[n] = { pos: V(-W / 2 - 0.45, 0.31, z), dir: V(-1, 0, 0), kind: 'male', label: n === 'IN' ? 'IN (sinal)' : n };
    });
    instanced(rbox(0.25, 0.25, P * 0.98, 0.015), M.black(), blocks, g);
    instanced(new THREE.BoxGeometry(0.7, 0.064, 0.064), M.gold(), pp, g);
    pins.COM = { pos: tpos[0], dir: V(0, 1, 0), kind: 'terminal', label: 'COM' };
    pins.NO = { pos: tpos[1], dir: V(0, 1, 0), kind: 'terminal', label: 'NA (normalmente aberto)' };
    pins.NC = { pos: tpos[2], dir: V(0, 1, 0), kind: 'terminal', label: 'NF (normalmente fechado)' };
    return makePart(this, g, pins, { needs5V: true, relayLed: ledMat });
  },
};

// ---------------------------------------------------------------- L298N dual H-bridge
export const l298n = {
  id: 'l298n', name: 'Ponte H L298N', short: 'L298N', category: 'Motores',
  desc: 'Controla até 2 motores DC (sentido e velocidade). Motores com fonte própria e GND em comum.',
  build() {
    const g = new THREE.Group();
    const S = 4.3;
    box(S, 0.16, S, M.pcb('#b3202a'), 0, 0.02, 0, g, 0.04);
    const top = 0.18;
    // heatsink with fins
    const hs = new THREE.Group();
    box(2.3, 0.5, 1.6, M.black(), 0, 0, 0, hs, 0.02);
    for (let i = 0; i < 7; i++) box(0.12, 2.1, 1.6, M.black(), -1.08 + i * 0.36, 0.5, 0, hs, 0.02);
    hs.position.set(0, top, -1.0); g.add(hs);
    icChip(g, 0, top, -0.05, { w: 1.6, d: 0.35, h: 0.5, leadsX: 15, leadsZ: 0, label: 'L298N' });
    eCap(g, -1.5, top, 0.6, { r: 0.4, h: 1.0, color: '#1a1a1a' });
    eCap(g, 1.5, top, 0.6, { r: 0.4, h: 1.0, color: '#1a1a1a' });
    const term = (x, z, n, rot = 0) => {
      const t = new THREE.Group();
      box(n * 0.5, 0.95, 0.75, M.plastic('#2a62c8'), 0, 0, 0, t, 0.03);
      const out = [];
      for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.5; cyl(0.15, 0.15, 0.04, M.steel(), xx, 0.95, 0, t, 16); box(0.2, 0.01, 0.04, M.black(), xx, 0.991, 0, t); out.push(V(xx, 0.99, 0)); }
      t.position.set(x, top, z); t.rotation.y = rot; g.add(t);
      t.updateMatrix();
      return out.map((p) => p.applyMatrix4(t.matrix));
    };
    const outA = term(-S / 2 + 0.4, -0.4, 2, Math.PI / 2);
    const outB = term(S / 2 - 0.4, -0.4, 2, Math.PI / 2);
    const pw = term(-0.9, S / 2 - 0.4, 3);
    const names = ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'];
    const tips = maleHeader(g, { n: 6, x0: 0.25, z: S / 2 - 0.35, y: top, pinLen: 0.75 });
    // ENA/ENB 5 V pins (jumpers removed so the enables can take PWM)
    maleHeader(g, { n: 1, x0: tips[0].x, z: tips[0].z - P, y: top, pinLen: 0.75 });
    maleHeader(g, { n: 1, x0: tips[5].x, z: tips[5].z - P, y: top, pinLen: 0.75 });
    // 5V-EN jumper pins (jumper removed)
    maleHeader(g, { n: 2, x0: -1.9, z: S / 2 - 0.35, y: top, pinLen: 0.6 });
    const pins = {};
    names.forEach((n, i) => (pins[n] = { pos: tips[i], dir: V(0, 1, 0), kind: 'male', label: n }));
    pins.OUT1 = { pos: outA[1], dir: V(0, 1, 0), kind: 'terminal', label: 'OUT1 (motor A)' };
    pins.OUT2 = { pos: outA[0], dir: V(0, 1, 0), kind: 'terminal', label: 'OUT2 (motor A)' };
    pins.OUT3 = { pos: outB[0], dir: V(0, 1, 0), kind: 'terminal', label: 'OUT3 (motor B)' };
    pins.OUT4 = { pos: outB[1], dir: V(0, 1, 0), kind: 'terminal', label: 'OUT4 (motor B)' };
    pins['12V'] = { pos: pw[0], dir: V(0, 1, 0), kind: 'terminal', label: '12V (fonte do motor)' };
    pins.GND = { pos: pw[1], dir: V(0, 1, 0), kind: 'terminal', label: 'GND' };
    pins['5V'] = { pos: pw[2], dir: V(0, 1, 0), kind: 'terminal', label: '5V' };
    label(g, S, 1.0, top + 0.001, [['ENA IN1 IN2 IN3 IN4 ENB', 2.65, 0.25, 0.09], ['12V GND 5V', 1.15, 0.75, 0.09]], { z: S / 2 - 0.85 });
    return makePart(this, g, pins);
  },
};

// ---------------------------------------------------------------- DC motor with propeller
export const dcMotor = {
  id: 'dc_motor', name: 'Motor DC 3–6 V', short: 'Motor DC', category: 'Motores',
  desc: 'Motor de corrente contínua. Precisa de driver (L298N ou transistor), nunca direto no pino.',
  build() {
    const g = new THREE.Group();
    const m = new THREE.Group();
    cyl(1.0, 1.0, 2.5, M.steel(), 0, 0, 0, m, 40);
    cyl(1.02, 1.02, 0.45, M.plastic('#1b1b1e'), 0, -0.05, 0, m, 40);
    cyl(0.35, 0.35, 0.2, M.steel(), 0, 2.5, 0, m, 24);
    cyl(0.05, 0.05, 0.8, M.steel(), 0, 2.6, 0, m, 10);
    m.rotation.z = -Math.PI / 2;
    m.position.set(-1.25, 1.0, 0);
    g.add(m);
    // cradle
    box(2.4, 0.4, 1.6, M.plastic('#3b3f46'), 0, 0, 0, g, 0.06);
    // propeller
    const prop = new THREE.Group();
    cyl(0.18, 0.18, 0.3, M.plastic('#e8e8e8'), 0, -0.15, 0, prop, 16);
    for (let i = 0; i < 3; i++) {
      const blade = mesh(rbox(0.5, 0.05, 2.0, 0.02), M.plastic('#f2f2f2'), 0, 0, 1.05, null);
      blade.rotation.z = 0.35;
      const holder = new THREE.Group(); holder.add(blade); holder.rotation.y = (i / 3) * Math.PI * 2; prop.add(holder);
    }
    prop.rotation.z = -Math.PI / 2;
    prop.position.set(1.95, 1.0, 0);
    g.add(prop);
    // tabs at the back end
    const pins = {};
    for (const [n, z] of [['+', 0.4], ['-', -0.4]]) {
      box(0.04, 0.3, 0.16, M.tin(), -1.38, 1.2, z, g);
      pins[n] = { pos: V(-1.4, 1.5, z), dir: V(-1, 0.4, 0).normalize(), kind: 'pad', label: n === '+' ? 'Terminal +' : 'Terminal −' };
    }
    return makePart(this, g, pins, { prop });
  },
};

// ---------------------------------------------------------------- Servo SG90
export const servo = {
  id: 'servo', name: 'Micro servo SG90', short: 'Servo', category: 'Motores',
  desc: 'Gira para um ângulo de 0 a 180°. Fio laranja = sinal, vermelho = 5 V, marrom = GND.',
  build() {
    const g = new THREE.Group();
    const body = new THREE.Group();
    const case_ = new THREE.MeshPhysicalMaterial({ color: '#2d63c9', roughness: 0.3, transmission: 0.0, transparent: true, opacity: 0.93, clearcoat: 0.6 });
    box(2.3, 2.25, 1.22, case_, 0, 0, 0, body, 0.05);
    box(3.2, 0.25, 1.22, case_, 0, 1.6, 0, body, 0.04);
    cyl(0.6, 0.6, 0.45, case_, 0.55, 2.25, 0, body, 32);
    cyl(0.3, 0.3, 0.3, case_, -0.15, 2.25, 0, body, 24);
    const horn = new THREE.Group();
    cyl(0.28, 0.3, 0.35, M.plastic('#f3f3f3'), 0, 0, 0, horn, 24);
    const arm = new THREE.Shape(); arm.moveTo(-0.25, 0); arm.absarc(0, 0, 0.25, Math.PI, 0, true); arm.lineTo(0.12, 1.6); arm.absarc(0, 1.6, 0.12, 0, Math.PI, false); arm.lineTo(-0.25, 0);
    const armM = mesh(new THREE.ExtrudeGeometry(arm, { depth: 0.12, bevelEnabled: false }), M.plastic('#f3f3f3'), 0, 0.35, 0, horn);
    armM.rotation.x = -Math.PI / 2;
    horn.position.set(0.55, 2.7, 0);
    body.add(horn);
    body.position.set(0, 0, 0);
    g.add(body);
    // cable to a 3-pin connector placed behind (−z)
    const conn = new THREE.Group();
    box(0.78, 0.26, 1.4, M.black(), 0, 0, 0, conn, 0.03);
    conn.position.set(-0.5, 0, -5.2);
    g.add(conn);
    const cols = ['#6b3d1f', '#d42a2a', '#f08a1c'];
    cols.forEach((c, i) => {
      const x = -0.5 + (i - 1) * P;
      const curve = new THREE.CubicBezierCurve3(V(-1.15, 0.5, (i - 1) * 0.12), V(-2.2, 0.2, (i - 1) * 0.12 - 0.5), V(x, 0.13, -2.5), V(x, 0.13, -4.5));
      mesh(new THREE.TubeGeometry(curve, 40, 0.05, 8), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.4, clearcoat: 0.3 }), 0, 0, 0, g);
    });
    const pins = {
      GND: { pos: V(-0.5 - P, 0.13, -5.9), dir: V(0, 0, -1), kind: 'female', label: 'Marrom (GND)' },
      VCC: { pos: V(-0.5, 0.13, -5.9), dir: V(0, 0, -1), kind: 'female', label: 'Vermelho (5 V)' },
      SIG: { pos: V(-0.5 + P, 0.13, -5.9), dir: V(0, 0, -1), kind: 'female', label: 'Laranja (sinal PWM)' },
    };
    return makePart(this, g, pins, { horn, needs5V: true });
  },
};

// ---------------------------------------------------------------- WS2812 ring (12 LEDs)
export const ring = {
  id: 'ws2812', name: 'Anel de LEDs WS2812 (12)', short: 'Anel RGB', category: 'Saídas',
  desc: 'LEDs RGB endereçáveis (NeoPixel). Um único pino controla todas as cores.',
  build() {
    const g = new THREE.Group();
    const ro = 1.85, ri = 1.15;
    const shape = new THREE.Shape(); shape.absarc(0, 0, ro, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.absarc(0, 0, ri, 0, Math.PI * 2, true); shape.holes.push(hole);
    const pcb = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false, curveSegments: 64 }), M.pcb('#18191c'), 0, 0.16, 0, g);
    pcb.rotation.x = -Math.PI / 2;
    pcb.position.y = 0.0;
    const leds = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const l = new THREE.Group();
      box(0.5, 0.16, 0.5, M.plastic('#f1f1ee'), 0, 0, 0, l, 0.02);
      const mat = new THREE.MeshPhysicalMaterial({ color: '#f6f2e8', roughness: 0.25, clearcoat: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
      mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 24), mat, 0, 0.165, 0, l);
      l.position.set(Math.cos(a) * 1.5, 0.16, Math.sin(a) * 1.5);
      l.rotation.y = -a;
      g.add(l);
      leds.push(mat);
    }
    const names = ['DIN', '5V', 'GND'];
    const pins = {};
    names.forEach((n, i) => {
      const a = Math.PI * 0.5 + (i - 1) * 0.22;
      const p = V(Math.cos(a) * -1.5, 0.17, -Math.sin(a) * 1.5);
      box(0.22, 0.01, 0.16, M.gold(), p.x, 0.16, p.z, g);
      pins[n] = { pos: p, dir: V(0, 1, 0), kind: 'pad', label: n === 'DIN' ? 'DIN (dados)' : n };
    });
    return makePart(this, g, pins, { pixels: leds, needs5V: true });
  },
};

// ---------------------------------------------------------------- Capacitive soil moisture sensor
export const soil = {
  id: 'soil', name: 'Sensor de umidade do solo (capacitivo)', short: 'Umidade solo', category: 'Sensores',
  desc: 'Mede umidade da terra sem corroer. Saída analógica: quanto mais seco, maior o valor.',
  build() {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-1.15, 4.9); s.lineTo(1.15, 4.9); s.lineTo(1.15, -3.6); s.lineTo(0, -4.9); s.lineTo(-1.15, -3.6); s.lineTo(-1.15, 4.9);
    const pcb = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), M.pcb('#141518'), 0, 0.05, 0, g);
    pcb.rotation.x = -Math.PI / 2;
    const top = 0.21;
    decal(2.3, 9.8, (ctx, k) => {
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.textAlign = 'center';
      ctx.font = silkFont(0.17 * k, 800);
      ctx.save(); ctx.translate(1.15 * k, 5.6 * k); ctx.rotate(-Math.PI / 2); ctx.fillText('Capacitive Soil Moisture Sensor v1.2', 0, 0); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.02 * k;
      ctx.beginPath(); ctx.moveTo(0.1 * k, 3.0 * k); ctx.lineTo(2.2 * k, 3.0 * k); ctx.stroke();
      ctx.font = silkFont(0.11 * k, 700); ctx.fillText('— nível máximo —', 1.15 * k, 2.85 * k);
    }, top + 0.003, g, { ppcm: 160, z: 0 });
    icChip(g, 0, top, -3.3, { w: 0.55, d: 0.55, h: 0.1, leadsX: 4, leadsZ: 0, label: 'TLC555' });
    const tips = [];
    const names = ['GND', 'VCC', 'AOUT'];
    const t2 = maleHeader(g, { n: 3, x0: -P, z: -4.5, y: top, pinLen: 0.75 });
    const pins = {};
    names.forEach((n, i) => (pins[n] = { pos: t2[i], dir: V(0, 1, 0), kind: 'male', label: n === 'AOUT' ? 'AOUT (analógico)' : n }));
    return makePart(this, g, pins);
  },
};

// ---------------------------------------------------------------- 4x AA battery holder
export const battery = {
  id: 'battery', name: 'Suporte para 4 pilhas AA (6 V)', short: 'Pilhas', category: 'Energia',
  desc: 'Fonte separada para motores. Vermelho = +, preto = −. Ligue o − ao GND da placa.',
  build() {
    const g = new THREE.Group();
    box(6.2, 0.25, 3.2, M.black(), 0, 0, 0, g, 0.08);
    for (const x of [-3.0, 3.0]) box(0.2, 1.1, 3.2, M.black(), x, 0, 0, g, 0.05);
    const cellMat = M.plastic('#1f6fd1');
    for (let i = 0; i < 4; i++) {
      const z = -1.2 + i * 0.8;
      const c = new THREE.Group();
      cyl(0.36, 0.36, 5.0, cellMat, 0, 0, 0, c, 32);
      cyl(0.365, 0.365, 1.2, M.plastic('#d9dde2'), 0, 3.8, 0, c, 32);
      cyl(0.13, 0.13, 0.1, M.steel(), 0, 5.0, 0, c, 16);
      c.rotation.z = (i % 2 ? 1 : -1) * Math.PI / 2;
      c.position.set(i % 2 ? 2.5 : -2.5, 0.62, z);
      g.add(c);
    }
    const pins = {};
    [['+', '#d42a2a', 0.35], ['-', '#1d1e22', -0.35]].forEach(([n, col, x]) => {
      const curve = new THREE.CubicBezierCurve3(V(x * 2 - 2.6, 0.5, -1.55), V(x * 2 - 2.6, 0.4, -2.4), V(x - 2.2, 0.15, -2.6), V(x - 2.2, 0.12, -3.4));
      mesh(new THREE.TubeGeometry(curve, 30, 0.055, 8), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.3 }), 0, 0, 0, g);
      pins[n] = { pos: V(x - 2.2, 0.12, -3.4), dir: V(0, 0, -1), kind: 'pad', label: n === '+' ? 'Fio vermelho (+)' : 'Fio preto (−)' };
    });
    return makePart(this, g, pins);
  },
};
