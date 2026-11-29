// Through-hole parts that plug into the breadboard. Local origin = board surface at pin 1's hole.
import * as THREE from 'three';
import { M, P, box, cyl, mesh, V, leg, bentLeg, epoxy, rbox, decal, silkFont } from '../scene/kit.js';
import { makePart } from './core.js';

const LED_COLORS = { red: '#ff2a2a', green: '#22ff5a', yellow: '#ffd21f', blue: '#2a7bff', white: '#f4f7ff' };
export const LED_NAMES = { red: 'vermelho', green: 'verde', yellow: 'amarelo', blue: 'azul', white: 'branco' };

export const led = {
  id: 'led', name: 'LED 5 mm', short: 'LED', category: 'Saídas',
  desc: 'Diodo emissor de luz. Perna longa = ânodo (+). Sempre use um resistor em série (220 Ω).',
  build({ color = 'red' } = {}) {
    const g = new THREE.Group();
    const c = LED_COLORS[color] || color;
    const mat = epoxy(c);
    const h0 = 0.45; // body base height above board
    const body = new THREE.Group();
    // flange with a flat side (cathode)
    const fl = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 32, 1, false), mat, 0, 0.05, 0, body);
    cyl(0.25, 0.25, 0.55, mat, 0, 0.1, 0, body);
    const dome = mesh(new THREE.SphereGeometry(0.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, 0.65, 0, body);
    // inner anvil + post (visible through epoxy)
    box(0.06, 0.3, 0.05, M.tin(), -0.06, 0.1, 0, body);
    box(0.14, 0.12, 0.05, M.tin(), 0.06, 0.12, 0, body);
    body.position.set(P / 2, h0, 0);
    g.add(body);
    // legs: anode (longer, slight bend) at x=0, cathode at x=P
    bentLeg(g, [V(0, -0.5, 0), V(0, 0.15, 0), V(P / 2 - 0.06, 0.32, 0), V(P / 2 - 0.06, h0 + 0.1, 0)], 0.022);
    bentLeg(g, [V(P, -0.5, 0), V(P, 0.15, 0), V(P / 2 + 0.06, 0.32, 0), V(P / 2 + 0.06, h0 + 0.1, 0)], 0.022);
    const pins = {
      A: { pos: V(0, 0, 0), kind: 'leg', label: 'Ânodo (+)' },
      K: { pos: V(P, 0, 0), kind: 'leg', label: 'Cátodo (−)' },
    };
    return makePart(this, g, pins, { onBoard: true, lights: [mat], color });
  },
};

export const rgbLed = {
  id: 'rgb_led', name: 'LED RGB (cátodo comum)', short: 'LED RGB', category: 'Saídas',
  desc: 'Três LEDs (vermelho, verde, azul) num só. Mistura cores por PWM. Perna mais longa = GND.',
  build() {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color: '#f2f2f2', roughness: 0.35, transmission: 0, transparent: true, opacity: 0.92, clearcoat: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
    const h0 = 0.5, cx = 1.5 * P;
    const body = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 32), mat, 0, 0.05, 0, body);
    cyl(0.25, 0.25, 0.55, mat, 0, 0.1, 0, body);
    mesh(new THREE.SphereGeometry(0.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, 0.65, 0, body);
    body.position.set(cx, h0, 0);
    g.add(body);
    const names = ['R', 'K', 'G', 'B'];
    names.forEach((n, i) => bentLeg(g, [V(i * P, -0.5, 0), V(i * P, 0.18, 0), V(cx + (i - 1.5) * 0.08, 0.36, 0), V(cx + (i - 1.5) * 0.08, h0 + 0.1, 0)], 0.02));
    const pins = {
      R: { pos: V(0, 0, 0), kind: 'leg', label: 'Vermelho' },
      K: { pos: V(P, 0, 0), kind: 'leg', label: 'GND (cátodo comum)' },
      G: { pos: V(2 * P, 0, 0), kind: 'leg', label: 'Verde' },
      B: { pos: V(3 * P, 0, 0), kind: 'leg', label: 'Azul' },
    };
    return makePart(this, g, pins, { onBoard: true, lights: [mat], rgb: true });
  },
};

// Resistor colour code
const BAND = ['#111111', '#7a4a1e', '#d9241c', '#ef7d16', '#f3d417', '#2c9b37', '#2556c9', '#7d3cbf', '#8a8a8a', '#f5f5f5'];
function bands(ohms) {
  const s = String(ohms);
  const d1 = +s[0], d2 = +(s[1] || 0);
  const mult = s.length - 2;
  return [BAND[d1], BAND[d2], BAND[Math.max(0, mult)], '#c8a24a'];
}

export const resistor = {
  id: 'resistor', name: 'Resistor', short: 'Resistor', category: 'Passivos',
  desc: 'Limita corrente. 220 Ω para LEDs, 10 kΩ para divisores e pull-down.',
  variants: [220, 1000, 10000],
  build({ ohms = 220, span = 5 } = {}) {
    const g = new THREE.Group();
    const L = span * P;
    const bodyLen = 0.62, r = 0.11, hy = 0.32;
    const bodyMat = M.ceramic('#d9c49a');
    const body = new THREE.Group();
    const prof = [];
    // dog-bone profile
    const pts = [[0, -bodyLen / 2], [r * 0.6, -bodyLen / 2], [r, -bodyLen / 2 + 0.06], [r, -bodyLen / 2 + 0.16], [r * 0.86, -bodyLen / 2 + 0.2], [r * 0.86, bodyLen / 2 - 0.2], [r, bodyLen / 2 - 0.16], [r, bodyLen / 2 - 0.06], [r * 0.6, bodyLen / 2], [0, bodyLen / 2]];
    for (const [a, b] of pts) prof.push(new THREE.Vector2(a, b));
    const lathe = mesh(new THREE.LatheGeometry(prof, 32), bodyMat, 0, 0, 0, body);
    const cols = bands(ohms);
    const bandX = [-0.2, -0.1, 0.0, 0.2];
    cols.forEach((c, i) => {
      const rr = Math.abs(bandX[i]) > 0.15 ? r * 1.005 : r * 0.865;
      const b = mesh(new THREE.CylinderGeometry(rr, rr, 0.045, 32, 1, true), M.ceramic(c), 0, bandX[i], 0, body);
      b.castShadow = false;
    });
    body.rotation.z = Math.PI / 2;
    body.position.set(L / 2, hy, 0);
    g.add(body);
    bentLeg(g, [V(0, -0.5, 0), V(0, hy - 0.06, 0), V(0.06, hy, 0), V(L / 2 - bodyLen / 2 + 0.02, hy, 0)], 0.022);
    bentLeg(g, [V(L, -0.5, 0), V(L, hy - 0.06, 0), V(L - 0.06, hy, 0), V(L / 2 + bodyLen / 2 - 0.02, hy, 0)], 0.022);
    const label = ohms >= 1000 ? `${ohms / 1000} kΩ` : `${ohms} Ω`;
    const pins = { 1: { pos: V(0, 0, 0), kind: 'leg', label: `Terminal 1 (${label})` }, 2: { pos: V(L, 0, 0), kind: 'leg', label: `Terminal 2 (${label})` } };
    return makePart(this, g, pins, { onBoard: true, ohms });
  },
};

export const button = {
  id: 'button', name: 'Botão táctil 6 mm', short: 'Botão', category: 'Entradas',
  desc: 'Push-button de 4 pernas. Encaixe atravessando o canal central da protoboard.',
  build() {
    const g = new THREE.Group();
    // pins: 1a/1b internally joined (across the channel), 2a/2b likewise. Pressing joins 1 and 2.
    const W = 2 * P, D = 3 * P;
    const hb = 0.35;
    const base = new THREE.Group();
    box(0.62, hb, 0.62, M.black(), 0, 0, 0, base, 0.03);
    box(0.6, 0.03, 0.6, M.steel(), 0, hb, 0, base, 0.01);
    const cap = cyl(0.18, 0.19, 0.18, M.black(), 0, hb + 0.03, 0, base, 24);
    for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) cyl(0.035, 0.035, 0.02, M.black(), x, hb + 0.03, z, base, 10);
    base.position.set(W / 2, 0.02, D / 2);
    g.add(base);
    const legPos = [[0, 0], [0, D], [W, 0], [W, D]];
    for (const [x, z] of legPos) {
      const sx = Math.sign(x - W / 2) * 0.31 + W / 2;
      bentLeg(g, [V(x, -0.5, z), V(x, 0.05, z), V(sx, 0.18, z)], 0.03, M.steel());
    }
    const pins = {
      '1a': { pos: V(0, 0, 0), kind: 'leg', label: 'Terminal 1' },
      '1b': { pos: V(0, 0, D), kind: 'leg', label: 'Terminal 1' },
      '2a': { pos: V(W, 0, 0), kind: 'leg', label: 'Terminal 2' },
      '2b': { pos: V(W, 0, D), kind: 'leg', label: 'Terminal 2' },
    };
    const y0 = cap.position.y;
    return makePart(this, g, pins, { onBoard: true, internalNets: [['1a', '1b'], ['2a', '2b']], btnDown: (d) => (cap.position.y = y0 - (d ? 0.07 : 0)) });
  },
};

export const pot = {
  id: 'pot', name: 'Potenciômetro 10 kΩ', short: 'Potenciômetro', category: 'Entradas',
  desc: 'Resistor variável. Pinos externos em 5 V e GND, o do meio dá uma tensão proporcional ao giro.',
  build() {
    const g = new THREE.Group();
    const L = 4 * P;
    const body = new THREE.Group();
    box(1.0, 0.55, 0.95, M.plastic('#1f4fa8'), 0, 0, 0, body, 0.04);
    const shaft = cyl(0.36, 0.36, 0.25, M.plastic('#f2f2f2'), 0, 0.55, 0, body, 32);
    const knob = new THREE.Group();
    cyl(0.32, 0.34, 0.55, M.plastic('#222'), 0, 0, 0, knob, 32);
    // grip ridges
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; box(0.04, 0.5, 0.04, M.plastic('#2a2a2a'), Math.cos(a) * 0.33, 0.02, Math.sin(a) * 0.33, knob); }
    box(0.05, 0.02, 0.26, M.plastic('#f2f2f2'), 0, 0.551, -0.12, knob);
    knob.position.y = 0.8;
    body.add(knob);
    body.position.set(L / 2, 0.15, -0.3);
    g.add(body);
    for (let i = 0; i < 3; i++) bentLeg(g, [V(i * 2 * P, -0.5, 0), V(i * 2 * P, 0.2, 0), V(i * 2 * P, 0.2, -0.3)], 0.03, M.tin());
    const pins = {
      1: { pos: V(0, 0, 0), kind: 'leg', label: 'Extremo 1 (VCC)' },
      W: { pos: V(2 * P, 0, 0), kind: 'leg', label: 'Cursor (sinal)' },
      2: { pos: V(4 * P, 0, 0), kind: 'leg', label: 'Extremo 2 (GND)' },
    };
    return makePart(this, g, pins, { onBoard: true, knob });
  },
};

export const ldr = {
  id: 'ldr', name: 'LDR (fotoresistor)', short: 'LDR', category: 'Sensores',
  desc: 'Resistência cai com a luz. Use em divisor com um resistor de 10 kΩ numa entrada analógica.',
  build() {
    const g = new THREE.Group();
    const L = 2 * P, h = 0.55;
    const head = new THREE.Group();
    const disk = cyl(0.25, 0.25, 0.18, M.ceramic('#d9c7a4'), 0, 0, 0, head, 32);
    decal(0.5, 0.5, (ctx, s) => {
      ctx.save(); ctx.beginPath(); ctx.arc(0.25 * s, 0.25 * s, 0.24 * s, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#b5532c'; ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#e3c890'; ctx.lineWidth = 0.035 * s;
      ctx.beginPath(); let y = 0.06 * s; ctx.moveTo(0.05 * s, y);
      for (let i = 0; i < 6; i++) { ctx.lineTo(0.45 * s, y); y += 0.035 * s; ctx.lineTo(0.45 * s, y + 0.035 * s); y += 0.035 * s; ctx.lineTo(0.05 * s, y); }
      ctx.stroke(); ctx.restore();
    }, 0.182, head, { ppcm: 800 });
    head.rotation.x = -Math.PI / 2 + 0.25;
    head.position.set(L / 2, h, 0.05);
    g.add(head);
    bentLeg(g, [V(0, -0.5, 0), V(0, h - 0.1, 0), V(L / 2 - 0.12, h - 0.02, 0)], 0.02);
    bentLeg(g, [V(L, -0.5, 0), V(L, h - 0.1, 0), V(L / 2 + 0.12, h - 0.02, 0)], 0.02);
    const pins = { 1: { pos: V(0, 0, 0), kind: 'leg', label: 'Terminal 1' }, 2: { pos: V(L, 0, 0), kind: 'leg', label: 'Terminal 2' } };
    return makePart(this, g, pins, { onBoard: true });
  },
};

export const buzzer = {
  id: 'buzzer', name: 'Buzzer ativo 5 V', short: 'Buzzer', category: 'Saídas',
  desc: 'Faz bipes. Com tone() dá até para tocar melodias. Perna longa (+) no pino digital.',
  build() {
    const g = new THREE.Group();
    const L = 3 * P;
    const body = new THREE.Group();
    cyl(0.6, 0.6, 0.85, M.blackGloss(), 0, 0, 0, body, 40);
    cyl(0.12, 0.12, 0.005, M.black(), 0, 0.85, 0, body, 20);
    const ring = mesh(new THREE.TorusGeometry(0.42, 0.012, 6, 48), M.black(), 0, 0.852, 0, body); ring.rotation.x = Math.PI / 2;
    decal(1.0, 1.0, (ctx, s) => { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = silkFont(0.18 * s, 800); ctx.textAlign = 'center'; ctx.fillText('+', 0.15 * s, 0.55 * s); }, 0.853, body, { ppcm: 300 });
    body.position.set(L / 2, 0.05, 0);
    g.add(body);
    bentLeg(g, [V(0, -0.5, 0), V(0, 0.08, 0)], 0.025);
    bentLeg(g, [V(L, -0.5, 0), V(L, 0.08, 0)], 0.025);
    const pins = { '+': { pos: V(0, 0, 0), kind: 'leg', label: 'Positivo (+)' }, '-': { pos: V(L, 0, 0), kind: 'leg', label: 'Negativo (−)' } };
    return makePart(this, g, pins, { onBoard: true, buzz: body });
  },
};
