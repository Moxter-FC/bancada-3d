// Microcontroller boards: Arduino Uno, Arduino Nano, ESP32 DevKit V1.
import * as THREE from 'three';
import { M, P, box, cyl, mesh, decal, V, femaleHeader, maleHeader, icChip, smd, eCap, silkFont, instanced, rbox } from '../scene/kit.js';
import { makePart } from './core.js';

const mmX = (x, W) => (x - W / 2) / 10;
const mmZ = (y, D) => -(y - D / 2) / 10;

function pcbFromOutline(outlineMM, holesMM, W, D, thick, mat, parent, y) {
  const s = new THREE.Shape();
  outlineMM.forEach(([x, yy], i) => {
    const X = (x - W / 2) / 10, Y = (yy - D / 2) / 10;
    i ? s.lineTo(X, Y) : s.moveTo(X, Y);
  });
  for (const [x, yy, r] of holesMM) {
    const h = new THREE.Path();
    h.absarc((x - W / 2) / 10, (yy - D / 2) / 10, r / 10, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 24 });
  const m = mesh(geo, mat, 0, y, 0, parent);
  m.rotation.x = -Math.PI / 2;
  return m;
}

function drawTraces(ctx, s, segs, color) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const pts of segs) {
    ctx.lineWidth = (pts.w || 0.035) * s;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
    ctx.stroke();
  }
}

function vtext(ctx, t, x, y, px, color = '#f4f6f5', align = 'left') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = color;
  ctx.font = silkFont(px, 700);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(t, 0, 0);
  ctx.restore();
}

// ---------------------------------------------------------------- Arduino Uno R3
const UNO_DIGITAL = [['SCL', 18.8], ['SDA', 21.34], ['AREF', 23.88], ['GND', 26.42], ['D13', 28.96], ['D12', 31.5], ['D11', 34.04], ['D10', 36.58], ['D9', 39.12], ['D8', 41.66],
  ['D7', 45.72], ['D6', 48.26], ['D5', 50.8], ['D4', 53.34], ['D3', 55.88], ['D2', 58.42], ['D1', 60.96], ['D0', 63.5]];
const UNO_POWER = [['NC', 27.94], ['IOREF', 30.48], ['RESET', 33.02], ['3V3', 35.56], ['5V', 38.1], ['GND1', 40.64], ['GND2', 43.18], ['VIN', 45.72],
  ['A0', 50.8], ['A1', 53.34], ['A2', 55.88], ['A3', 58.42], ['A4', 60.96], ['A5', 63.5]];
const PWM_UNO = new Set(['D3', 'D5', 'D6', 'D9', 'D10', 'D11']);

function unoLabel(n) {
  if (n.startsWith('GND')) return 'GND';
  if (n === '3V3') return '3.3V';
  if (/^D\d+$/.test(n)) return (PWM_UNO.has(n) ? '~' : '') + n.slice(1);
  return n;
}

export const uno = {
  id: 'uno', name: 'Arduino Uno R3', short: 'Uno', category: 'Placas', mcu: true,
  desc: 'ATmega328P, 5 V, 14 pinos digitais (6 PWM) e 6 analógicos. A placa clássica para começar.',
  build() {
    const g = new THREE.Group();
    const W = 68.58, D = 53.34, T = 0.16, y0 = 0.12;
    const top = y0 + T;
    const outline = [[0, 0], [66.04, 0], [66.04, 1.27], [68.58, 3.81], [68.58, 35.56], [66.04, 38.1], [66.04, 50.8], [64.52, 53.34], [0, 53.34]];
    const holes = [[13.97, 2.54, 1.6], [15.24, 50.8, 1.6], [66.04, 7.62, 1.6], [66.04, 35.56, 1.6]];
    pcbFromOutline(outline, holes, W, D, T, M.pcb('#00838c'), g, y0);
    // rubber feet
    for (const [x, yy] of [[8, 8], [8, 46], [60, 8], [60, 46]]) cyl(0.18, 0.18, y0, M.rubber(), mmX(x, W), 0, mmZ(yy, D), g, 16);

    // silkscreen + copper traces
    decal(W / 10, D / 10, (ctx, s) => {
      const k = s / 10; // px per mm
      const Y = (y) => (D - y) * k;
      ctx.save();
      ctx.beginPath(); outline.forEach(([x, yy], i) => (i ? ctx.lineTo(x * k, Y(yy)) : ctx.moveTo(x * k, Y(yy)))); ctx.closePath(); ctx.clip();
      // traces (pseudo-routed)
      const tr = [];
      UNO_DIGITAL.forEach(([, x], i) => tr.push([[x, 49], [x, 42 - (i % 4)], [44 + i * 0.9, 30 - (i % 3)], [44 + i * 0.9, 24]].map(([a, b]) => [a / 10, (D - b) / 10])));
      UNO_POWER.forEach(([, x], i) => tr.push([[x, 4.5], [x, 9 + (i % 3)], [32 + i * 2, 13], [32 + i * 2, 15.5]].map(([a, b]) => [a / 10, (D - b) / 10])));
      for (let i = 0; i < 9; i++) tr.push([[8 + i * 1.2, 38], [8 + i * 1.2, 30], [20 + i, 22], [24 + i, 22]].map(([a, b]) => [a / 10, (D - b) / 10]));
      drawTraces(ctx, s, tr, 'rgba(120,230,225,0.16)');
      // ground pour hatch
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(2 * k, Y(36), 14 * k, 20 * k);
      // pads around header pins
      ctx.fillStyle = 'rgba(255,255,255,0.0)';
      // labels
      UNO_DIGITAL.forEach(([n, x]) => vtext(ctx, n === 'D1' ? 'TX→1' : n === 'D0' ? 'RX←0' : unoLabel(n), x * k, Y(47.6), 1.15 * k, '#f2f6f6', 'right'));
      UNO_POWER.forEach(([n, x]) => n !== 'NC' && vtext(ctx, unoLabel(n), x * k, Y(5.6), 1.15 * k, '#f2f6f6', 'left'));
      ctx.fillStyle = '#f2f6f6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = silkFont(1.3 * k, 700);
      ctx.fillText('DIGITAL (PWM~)', 48 * k, Y(39.4));
      ctx.fillText('POWER', 37 * k, Y(13.2));
      ctx.fillText('ANALOG IN', 57 * k, Y(13.2));
      ctx.strokeStyle = '#f2f6f6'; ctx.lineWidth = 0.22 * k;
      ctx.beginPath(); ctx.moveTo(29 * k, Y(41.2)); ctx.lineTo(64 * k, Y(41.2)); ctx.stroke();
      // big model badge
      ctx.save(); ctx.translate(34 * k, Y(27)); ctx.transform(1, 0, -0.18, 1, 0, 0);
      ctx.font = `800 ${7.5 * k}px "Space Grotesk Variable", sans-serif`;
      ctx.fillStyle = '#f2f6f6'; ctx.fillText('UNO', 0, 0);
      ctx.font = `700 ${2.2 * k}px "Space Grotesk Variable", sans-serif`;
      ctx.fillText('R3', 11 * k, 2.4 * k);
      ctx.restore();
      ctx.font = silkFont(1.0 * k, 600);
      ctx.fillText('ON', 58 * k, Y(37.5)); ctx.fillText('L', 22 * k, Y(45.6)); ctx.fillText('TX', 22 * k, Y(40)); ctx.fillText('RX', 22 * k, Y(37.6));
      ctx.fillText('ICSP', 60.2 * k, Y(31.5)); ctx.fillText('RESET', 6 * k, Y(36.8));
      // mounting hole rings
      for (const [x, yy] of holes) { ctx.beginPath(); ctx.arc(x * k, Y(yy), 2.4 * k, 0, Math.PI * 2); ctx.fillStyle = 'rgba(232,196,120,0.9)'; ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x * k, Y(yy), 1.65 * k, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore();
    }, top + 0.003, g, { ppcm: 260 });

    // USB-B
    const usb = new THREE.Group();
    box(1.62, 1.09, 1.2, M.steel(), 0, 0, 0, usb, 0.03);
    box(0.02, 0.75, 0.86, M.black(), -0.81, 0.17, 0, usb);
    box(0.4, 0.42, 0.5, M.plastic('#e9e9e9'), -0.6, 0.33, 0, usb);
    usb.position.set(mmX(1.9, W), top, mmZ(44, D));
    g.add(usb);
    // DC barrel jack
    const jack = new THREE.Group();
    box(1.42, 1.1, 0.9, M.blackGloss(), 0, 0, 0, jack, 0.04);
    const hole = cyl(0.3, 0.3, 0.05, M.black(), -0.72, 0.55, 0, jack, 24); hole.rotation.z = Math.PI / 2;
    const pinj = cyl(0.1, 0.1, 0.06, M.tin(), -0.74, 0.55, 0, jack, 12); pinj.rotation.z = Math.PI / 2;
    jack.position.set(mmX(5.3, W), top, mmZ(7.8, D));
    g.add(jack);
    // ATmega328P DIP-28 in socket
    const dip = new THREE.Group();
    box(3.6, 0.28, 0.98, M.plastic('#1e1f22'), 0, 0, 0, dip, 0.01);
    box(3.56, 0.36, 0.74, M.chip(), 0, 0.28, 0, dip, 0.015);
    const legs = [];
    for (let i = 0; i < 14; i++) { const x = -1.65 + i * P; legs.push(V(x, 0.36, 0.4), V(x, 0.36, -0.4)); }
    instanced(new THREE.BoxGeometry(0.05, 0.18, 0.1), M.tin(), legs, dip);
    decal(3.4, 0.6, (ctx, s) => {
      ctx.fillStyle = 'rgba(205,205,205,0.8)'; ctx.font = silkFont(0.13 * s, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ATMEGA328P-PU', 1.7 * s, 0.22 * s); ctx.font = silkFont(0.09 * s, 500); ctx.fillText('1946  AU  0x3A', 1.7 * s, 0.4 * s);
      ctx.beginPath(); ctx.arc(0.1 * s, 0.3 * s, 0.06 * s, Math.PI * 1.5, Math.PI * 0.5); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fill();
    }, 0.641, dip, { ppcm: 300 });
    dip.position.set(mmX(45.5, W), top, mmZ(19.2, D));
    g.add(dip);
    // USB interface chip, regulator, crystal, caps, smd bits
    icChip(g, mmX(24.5, W), top, mmZ(42.5, D), { w: 0.5, d: 0.5, h: 0.09, leadsX: 8, leadsZ: 8, label: '16U2' });
    const reg = new THREE.Group(); box(0.65, 0.16, 0.35, M.chip(), 0, 0, 0, reg, 0.01); box(0.3, 0.02, 0.4, M.tin(), 0, 0, -0.2, reg); reg.position.set(mmX(18, W), top, mmZ(6, D)); g.add(reg);
    eCap(g, mmX(18.5, W), top, mmZ(11.6, D), { r: 0.3, h: 0.6 });
    eCap(g, mmX(24.5, W), top, mmZ(11.6, D), { r: 0.3, h: 0.6 });
    const xtal = new THREE.Group(); box(1.1, 0.32, 0.45, M.steel(), 0, 0, 0, xtal, 0.2); xtal.position.set(mmX(30.5, W), top, mmZ(31.5, D)); g.add(xtal);
    box(0.32, 0.12, 0.32, M.plastic('#cfc6a3'), mmX(38, W), top, mmZ(30, D), g, 0.02); // resonator
    // reset button
    const rst = new THREE.Group(); box(0.6, 0.15, 0.6, M.steel(), 0, 0, 0, rst, 0.02); cyl(0.17, 0.17, 0.12, M.rubber('#7c2326'), 0, 0.15, 0, rst, 20); rst.position.set(mmX(6, W), top, mmZ(40.5, D)); g.add(rst);
    // smd scatter
    const smdSpots = [[31, 45], [33, 45], [35, 45], [31, 41], [33, 40.5], [40, 36], [42, 36], [52, 27], [54, 27], [57, 25], [28, 26], [26, 18], [26, 15], [56, 33], [20, 18], [12, 19], [14, 15]];
    smdSpots.forEach(([x, yy], i) => smd(g, mmX(x, W), top, mmZ(yy, D), { body: i % 3 ? '#16171a' : '#c7a77a', rot: (i % 2) * Math.PI / 2 }));
    // status LEDs
    const ledOn = smd(g, mmX(58, W), top, mmZ(39.4, D), { body: '#35e06b', w: 0.18, d: 0.1, h: 0.07 });
    const ledL = smd(g, mmX(24.5, W), top, mmZ(47.3, D), { body: '#ffb02e', w: 0.18, d: 0.1, h: 0.07 });
    const onMat = new THREE.MeshStandardMaterial({ color: '#4dff86', emissive: '#4dff86', emissiveIntensity: 8 });
    ledOn.children[0].material = onMat;
    const lMat = new THREE.MeshStandardMaterial({ color: '#ffb02e', emissive: '#ffb02e', emissiveIntensity: 0 });
    ledL.children[0].material = lMat;
    // ICSP headers
    maleHeader(g, { n: 2, rows: 3, x0: mmX(63.6, W), z: mmZ(29.2, D), y: top, pitch: P, pinLen: 0.75 }).length;
    maleHeader(g, { n: 2, rows: 3, x0: mmX(17, W), z: mmZ(48.5, D), y: top, pitch: P, pinLen: 0.75 });

    const pins = {};
    const dTips = [
      ...femaleHeader(g, { n: 10, x0: mmX(18.8, W), z: mmZ(50.8, D), y: top }),
      ...femaleHeader(g, { n: 8, x0: mmX(45.72, W), z: mmZ(50.8, D), y: top }),
    ];
    UNO_DIGITAL.forEach(([n], i) => (pins[n] = { pos: dTips[i], kind: 'female', label: unoLabel(n) }));
    const pTips = [
      ...femaleHeader(g, { n: 8, x0: mmX(27.94, W), z: mmZ(2.54, D), y: top }),
      ...femaleHeader(g, { n: 6, x0: mmX(50.8, W), z: mmZ(2.54, D), y: top }),
    ];
    UNO_POWER.forEach(([n], i) => n !== 'NC' && (pins[n] = { pos: pTips[i], kind: 'female', label: unoLabel(n) }));
    for (const n of Object.keys(pins)) if (PWM_UNO.has(n)) pins[n].func = 'PWM';
    pins.A4.label = 'A4 / SDA'; pins.A5.label = 'A5 / SCL';
    return makePart(this, g, pins, {
      internalNets: [['GND', 'GND1', 'GND2'], ['A4', 'SDA'], ['A5', 'SCL']],
      builtinLed: lMat,
    });
  },
};

// ---------------------------------------------------------------- Arduino Nano (headers pointing up)
const NANO_TOP = ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RST', 'RX0', 'TX1'];
const NANO_BOT = ['D13', '3V3', 'REF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'RST2', 'GND2', 'VIN'];

export const nano = {
  id: 'nano', name: 'Arduino Nano', short: 'Nano', category: 'Placas', mcu: true,
  desc: 'O mesmo ATmega328P do Uno num formato compacto. 5 V, com 8 entradas analógicas.',
  build() {
    const g = new THREE.Group();
    const W = 4.32, D = 1.78, T = 0.16, y0 = 0.05;
    box(W, T, D, M.pcb('#123f8f'), 0, y0, 0, g, 0.02);
    const top = y0 + T;
    const pins = {};
    const x0 = -7 * P;
    const backT = maleHeader(g, { n: 15, x0, z: -3 * P, y: top });
    const frontT = maleHeader(g, { n: 15, x0, z: 3 * P, y: top });
    NANO_TOP.forEach((n, i) => (pins[n] = { pos: backT[i], kind: 'male', label: n.replace('RX0', 'RX ←0').replace('TX1', 'TX →1') }));
    NANO_BOT.forEach((n, i) => (pins[n] = { pos: frontT[i], kind: 'male', label: n === 'RST2' ? 'RST' : n === 'GND2' ? 'GND' : n }));
    for (const n of ['D3', 'D5', 'D6', 'D9', 'D10', 'D11']) pins[n].func = 'PWM';
    // mini USB at -x end
    const usb = new THREE.Group(); box(0.92, 0.4, 0.78, M.steel(), 0, 0, 0, usb, 0.03); box(0.02, 0.22, 0.6, M.black(), -0.46, 0.09, 0, usb); usb.position.set(-W / 2 + 0.3, top, 0); g.add(usb);
    icChip(g, 0.35, top, 0, { w: 0.7, d: 0.7, h: 0.1, leadsX: 8, leadsZ: 8, label: 'MEGA\n328P', rot: Math.PI / 4 });
    icChip(g, -0.9, top, 0.2, { w: 0.55, d: 0.3, h: 0.1, leadsX: 6, leadsZ: 0, label: 'CH340' });
    const rst = new THREE.Group(); box(0.35, 0.15, 0.3, M.plastic('#e8e8e8'), 0, 0, 0, rst, 0.02); cyl(0.07, 0.07, 0.08, M.plastic('#e8e8e8'), 0, 0.15, 0, rst); rst.position.set(1.0, top, 0); g.add(rst);
    eCap(g, -0.35, top, -0.2, { r: 0.12, h: 0.25, color: '#222' });
    ;[[1.5, 0.25], [1.5, -0.25], [-0.2, 0.35], [-0.2, -0.4], [0.9, -0.38]].forEach(([x, z], i) => smd(g, x, top, z, { body: i % 2 ? '#c7a77a' : '#17181b' }));
    const onLed = smd(g, 1.55, top, 0, { body: '#4dff86', w: 0.14, d: 0.08, h: 0.06 });
    onLed.children[0].material = new THREE.MeshStandardMaterial({ color: '#4dff86', emissive: '#4dff86', emissiveIntensity: 8 });
    decal(W, D, (ctx, s) => {
      ctx.fillStyle = '#f0f4ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = silkFont(0.075 * s, 700);
      NANO_TOP.forEach((n, i) => ctx.fillText(n.replace('RST', 'RST').replace('RX0', 'RX0').replace('TX1', 'TX1').replace('D', ''), (W / 2 + x0 + i * P) * s, (D / 2 - 3 * P + 0.25) * s));
      NANO_BOT.forEach((n, i) => ctx.fillText(n.replace('RST2', 'RST').replace('GND2', 'GND').replace('D13', '13'), (W / 2 + x0 + i * P) * s, (D / 2 + 3 * P - 0.25) * s));
      ctx.font = `800 ${0.2 * s}px "Space Grotesk Variable", sans-serif`;
      ctx.fillText('NANO', (W / 2 + 1.25) * s, (D / 2 + 0.03) * s);
    }, top + 0.002, g, { ppcm: 500 });
    return makePart(this, g, pins, { internalNets: [['GND', 'GND2'], ['RST', 'RST2']] });
  },
};

// ---------------------------------------------------------------- ESP32 DevKit V1 (30 pinos, headers up)
const ESP_LEFT = ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN'];
const ESP_RIGHT = ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND2', '3V3'];

export const esp32 = {
  id: 'esp32', name: 'ESP32 DevKit V1', short: 'ESP32', category: 'Placas', mcu: true,
  desc: 'Dual-core 240 MHz com Wi-Fi e Bluetooth. Lógica de 3,3 V. Ideal para projetos conectados.',
  build() {
    const g = new THREE.Group();
    const W = 5.15, D = 2.8, T = 0.16, y0 = 0.05;
    box(W, T, D, M.pcb('#1c1d20'), 0, y0, 0, g, 0.03);
    const top = y0 + T;
    const pins = {};
    const x0 = -7 * P + 0.25;
    const backT = maleHeader(g, { n: 15, x0, z: -5 * P, y: top });
    const frontT = maleHeader(g, { n: 15, x0, z: 5 * P, y: top });
    // left column of the real board = back row here, reading from the antenna side (+x) to USB (−x)
    ESP_LEFT.forEach((n, i) => (pins[n] = { pos: backT[14 - i], kind: 'male', label: n.replace(/^D(\d+)$/, 'GPIO$1').replace('VP', 'VP (GPIO36)').replace('VN', 'VN (GPIO39)').replace('GND2', 'GND') }));
    ESP_RIGHT.forEach((n, i) => (pins[n] = { pos: frontT[14 - i], kind: 'male', label: n.replace(/^D(\d+)$/, 'GPIO$1').replace('GND2', 'GND').replace('TX2', 'TX2 (GPIO17)').replace('RX2', 'RX2 (GPIO16)') }));
    // WROOM module with metal can + PCB antenna at +x
    const mod = new THREE.Group();
    box(2.55, 0.08, 1.8, M.pcb('#1a1b1e'), 0, 0, 0, mod, 0.01);
    box(1.75, 0.24, 1.6, M.steel(), -0.32, 0.08, 0, mod, 0.02);
    decal(1.6, 1.4, (ctx, s) => {
      ctx.fillStyle = 'rgba(40,40,40,0.75)'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = silkFont(0.13 * s, 700); ctx.fillText('ESP32-WROOM-32', 0.08 * s, 0.12 * s);
      ctx.font = silkFont(0.09 * s, 500); ['FCC ID: 2AC7Z-ESPWROOM32', 'CE  R 211-161007', '4MB FLASH'].forEach((l, i) => ctx.fillText(l, 0.08 * s, (0.4 + i * 0.16) * s));
      ctx.strokeStyle = 'rgba(40,40,40,0.5)'; ctx.lineWidth = 0.01 * s; ctx.strokeRect(1.05 * s, 0.85 * s, 0.4 * s, 0.4 * s);
    }, 0.33, mod, { ppcm: 400, x: -0.32 });
    decal(0.7, 1.7, (ctx, s) => {
      ctx.strokeStyle = '#c9a25a'; ctx.lineWidth = 0.05 * s; ctx.beginPath();
      let x = 0.12 * s; ctx.moveTo(x, 1.6 * s);
      for (let i = 0; i < 5; i++) { ctx.lineTo(x, 0.15 * s); x += 0.1 * s; ctx.lineTo(x, 0.15 * s); ctx.lineTo(x, 1.4 * s); x += 0.1 * s; ctx.lineTo(x, 1.4 * s); }
      ctx.stroke();
    }, 0.082, mod, { ppcm: 300, x: 0.9 });
    mod.position.set(1.15, top, 0);
    g.add(mod);
    // micro USB, buttons, regulator, CP2102
    const usb = new THREE.Group(); box(0.6, 0.28, 0.75, M.steel(), 0, 0, 0, usb, 0.03); usb.position.set(-W / 2 + 0.25, top, 0); g.add(usb);
    icChip(g, -1.15, top, 0, { w: 0.5, d: 0.5, h: 0.09, leadsX: 7, leadsZ: 7, label: 'CP2102' });
    for (const [x, z, t] of [[-1.95, -0.85, 'EN'], [-1.95, 0.85, 'BOOT']]) { const b = new THREE.Group(); box(0.42, 0.14, 0.32, M.steel(), 0, 0, 0, b, 0.02); box(0.18, 0.1, 0.14, M.black(), 0, 0.14, 0, b, 0.02); b.position.set(x, top, z); g.add(b); }
    const reg = new THREE.Group(); box(0.65, 0.16, 0.35, M.chip(), 0, 0, 0, reg, 0.01); reg.position.set(-0.45, top, -0.45); g.add(reg);
    ;[[-0.4, 0.45], [-0.6, 0.6], [-1.7, -0.3], [-1.7, 0.3], [-0.25, 0.1]].forEach(([x, z], i) => smd(g, x, top, z, { body: i % 2 ? '#c7a77a' : '#17181b' }));
    const pwr = smd(g, -1.55, top, -0.6, { body: '#ff3040', w: 0.14, d: 0.08, h: 0.06 });
    pwr.children[0].material = new THREE.MeshStandardMaterial({ color: '#ff3040', emissive: '#ff3040', emissiveIntensity: 7 });
    const blue = smd(g, -1.55, top, 0.6, { body: '#3a7bff', w: 0.14, d: 0.08, h: 0.06 });
    const blueMat = new THREE.MeshStandardMaterial({ color: '#3a7bff', emissive: '#3a7bff', emissiveIntensity: 0 });
    blue.children[0].material = blueMat;
    decal(W, D, (ctx, s) => {
      ctx.fillStyle = '#e9ecef'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = silkFont(0.07 * s, 700);
      ESP_LEFT.forEach((n, i) => ctx.fillText(n.replace('GND2', 'GND'), (W / 2 + x0 + (14 - i) * P) * s, (D / 2 - 5 * P + 0.24) * s));
      ESP_RIGHT.forEach((n, i) => ctx.fillText(n.replace('GND2', 'GND'), (W / 2 + x0 + (14 - i) * P) * s, (D / 2 + 5 * P - 0.24) * s));
      ctx.font = `700 ${0.12 * s}px "Space Grotesk Variable", sans-serif`;
      ctx.fillText('ESP32 DEVKIT V1', (W / 2 - 1.2) * s, (D / 2 + 0.85) * s);
    }, top + 0.002, g, { ppcm: 500 });
    return makePart(this, g, pins, { internalNets: [['GND', 'GND2']], builtinLed: blueMat });
  },
};
