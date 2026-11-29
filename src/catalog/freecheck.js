// Live electrical check for free-mode benches. Pure (testable in Node).
// parts: [{ uid, type, board?: { pinName: holeName } }]   (board = holes a breadboard part is plugged into)
// wires: [{ a: [uid, pin], b: [uid, pin] }]                (breadboard pins are hole names, e.g. 'a12', 'tp3')
// Returns [{ level: 'erro' | 'aviso', msg, uids: [...] }]
import { holeNode } from './bbgeom.js';
import { PARTS_META } from './parts-meta.js';

class UF {
  constructor() { this.p = new Map(); }
  find(x) { if (!this.p.has(x)) this.p.set(x, x); let r = x; while (this.p.get(r) !== r) r = this.p.get(r); this.p.set(x, r); return r; }
  union(a, b) { this.p.set(this.find(a), this.find(b)); }
}

const MCU = new Set(['uno', 'nano', 'esp32']);
const NOT_GPIO = new Set(['RESET', 'RST', 'RST2', 'EN', 'AREF', 'REF', 'IOREF']);
const MODULES = { hcsr04: ['VCC', 'GND'], dht11: ['VCC', 'GND'], pir: ['VCC', 'GND'], oled: ['VCC', 'GND'], lcd: ['VCC', 'GND'], relay: ['VCC', 'GND'], servo: ['VCC', 'GND'], ws2812: ['5V', 'GND'], soil: ['VCC', 'GND'] };
const TWO_LEGS = { led: ['A', 'K'], resistor: ['1', '2'], buzzer: ['+', '-'], ldr: ['1', '2'] };

// I2C and analog-capable pins per board (uno: A4/A5 are wired to SDA/SCL inside the board)
const I2C = { uno: { SDA: ['A4', 'SDA'], SCL: ['A5', 'SCL'] }, nano: { SDA: ['A4'], SCL: ['A5'] }, esp32: { SDA: ['D21'], SCL: ['D22'] } };
const ANALOG = {
  uno: new Set(['A0', 'A1', 'A2', 'A3', 'A4', 'A5']),
  nano: new Set(['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7']),
  esp32: new Set(['VP', 'VN', 'D32', 'D33', 'D34', 'D35', 'D2', 'D4', 'D12', 'D13', 'D14', 'D15', 'D25', 'D26', 'D27']),
};
const ANALOG_HINT = { uno: 'A0 a A5', nano: 'A0 a A7', esp32: 'D32 a D35 (ou VP/VN)' };

// What a pin is, electrically: 'v5' / 'v3' (supply out), 'vbat' (battery +), 'gnd', 'gpio' (MCU signal) or null.
function pinRole(type, pin) {
  if (MCU.has(type)) {
    if (/^GND/.test(pin)) return 'gnd';
    if (pin === '3V3') return 'v3';
    if (pin === '5V' || pin === 'VIN') return 'v5';
    if (NOT_GPIO.has(pin)) return null;
    return 'gpio';
  }
  if (type === 'battery') return pin === '+' ? 'vbat' : 'gnd';
  return null;
}

// Electrical nets of a bench: which (uid, pin) points are connected (wires, breadboard strips, internal part nets).
// Returns { uf, node, same(a, b) } where a/b are [uid, pin].
export function buildNets(parts, wires) {
  const uf = new UF();
  const byUid = new Map(parts.map((p) => [p.uid, p]));
  const node = (uid, pin) => {
    const p = byUid.get(uid);
    if (p?.type === 'breadboard') { try { return holeNode(pin); } catch { return `${uid}.${pin}`; } }
    return `${uid}.${pin}`;
  };
  for (const p of parts) {
    const meta = PARTS_META[p.type];
    if (!meta) continue;
    for (const net of meta.nets || []) for (let i = 1; i < net.length; i++) uf.union(node(p.uid, net[0]), node(p.uid, net[i]));
    if (p.board) for (const [pin, hole] of Object.entries(p.board)) { try { uf.union(node(p.uid, pin), holeNode(hole)); } catch { /* not a hole */ } }
  }
  for (const w of wires) uf.union(node(...w.a), node(...w.b));
  return { uf, node, same: (a, b) => uf.find(node(...a)) === uf.find(node(...b)), root: (a) => uf.find(node(...a)) };
}

export function checkBench(parts, wires) {
  const { uf, node } = buildNets(parts, wires);
  const byUid = new Map(parts.map((p) => [p.uid, p]));

  // what each net touches
  const nets = new Map();
  const info = (n) => { const r = uf.find(n); if (!nets.has(r)) nets.set(r, { roles: new Set(), mcu: new Set(), pins: [] }); return nets.get(r); };
  for (const p of parts) {
    const meta = PARTS_META[p.type];
    if (!meta || !Array.isArray(meta.pins)) continue;
    for (const pin of meta.pins) {
      const n = info(node(p.uid, pin));
      const role = pinRole(p.type, pin);
      if (role) { n.roles.add(role); if (MCU.has(p.type)) n.mcu.add(p.type); }
      n.pins.push({ uid: p.uid, type: p.type, pin });
    }
  }
  const netOf = (uid, pin) => info(node(uid, pin));
  const touched = (uid, pin) => netOf(uid, pin).pins.length > 1;
  const issues = [];
  const add = (level, msg, uids) => issues.push({ level, msg, uids: [...new Set(uids)] });
  const holders = (n, roles) => n.pins.filter((x) => roles.includes(pinRole(x.type, x.pin))).map((x) => x.uid);

  for (const n of nets.values()) {
    const pos = ['v5', 'v3', 'vbat'].filter((r) => n.roles.has(r));
    if (pos.length && n.roles.has('gnd')) add('erro', 'Curto-circuito: um fio liga a alimentação (+) direto no GND. Isso esquenta e pode queimar a placa ou a porta USB.', holders(n, ['v5', 'v3', 'vbat', 'gnd']));
    if (n.roles.has('v5') && n.roles.has('v3')) add('erro', 'O 5V e o 3V3 da placa estão ligados juntos. Separe os dois.', holders(n, ['v5', 'v3']));
    if (n.roles.has('vbat') && (n.roles.has('v5') || n.roles.has('v3'))) add('aviso', 'As pilhas estão ligadas direto no 5V/3V3 da placa. 4 pilhas dão 6 V: ligue no VIN ou use a ponte H.', holders(n, ['vbat', 'v5', 'v3']));
    const espGpio = n.pins.filter((x) => x.type === 'esp32' && pinRole('esp32', x.pin) === 'gpio');
    const fiveV = n.pins.filter((x) => (x.type !== 'esp32' && pinRole(x.type, x.pin) === 'v5') || (x.type === 'esp32' && x.pin === 'VIN') || pinRole(x.type, x.pin) === 'vbat');
    if (espGpio.length && fiveV.length) add('erro', `5 V num pino do ESP32 (${espGpio.map((x) => x.pin).join(', ')}). Os pinos do ESP32 aguentam só 3,3 V — isso pode queimá-lo.`, [...espGpio, ...fiveV].map((x) => x.uid));
    const motorOnGpio = n.pins.some((x) => x.type === 'dc_motor') && n.roles.has('gpio');
    if (motorOnGpio) add('erro', 'Motor ligado direto num pino da placa. O pino não aguenta a corrente do motor: use a ponte H L298N.', n.pins.filter((x) => x.type === 'dc_motor' || x.type in { uno: 1, nano: 1, esp32: 1 }).map((x) => x.uid));
  }

  for (const p of parts) {
    const legs = TWO_LEGS[p.type];
    if (legs) {
      const a = netOf(p.uid, legs[0]), k = netOf(p.uid, legs[1]);
      if (a === k && (touched(p.uid, legs[0]) || p.board)) add('aviso', `${PARTS_META[p.type].short}: as duas pernas estão na mesma fileira de furos, então estão em curto e ele não vai funcionar. Coloque cada perna numa coluna diferente.`, [p.uid]);
      if (p.type === 'led' && a !== k) {
        const src = (n) => n.roles.has('gpio') || n.roles.has('v5') || n.roles.has('v3') || n.roles.has('vbat');
        const hasRes = (n) => n.pins.some((x) => x.type === 'resistor');
        if (src(a) && k.roles.has('gnd') && !hasRes(a) && !hasRes(k)) add('aviso', 'LED sem resistor: ele vai acender forte e queimar (e pode estragar o pino). Coloque um resistor de 220 Ω em série.', [p.uid]);
        if (a.roles.has('gnd') && (src(k) && !k.roles.has('gnd'))) add('aviso', 'LED invertido: a perna comprida (A, +) está no GND. Ele não vai acender — vire o LED.', [p.uid]);
      }
    }
    const mod = MODULES[p.type];
    if (mod) {
      const used = PARTS_META[p.type].pins.some((pin) => touched(p.uid, pin));
      if (!used) continue;
      const vcc = netOf(p.uid, mod[0]), gnd = netOf(p.uid, mod[1]);
      const isPos = (n) => n.roles.has('v5') || n.roles.has('v3') || n.roles.has('vbat');
      if (vcc.roles.has('gnd') && isPos(gnd)) add('erro', `${PARTS_META[p.type].short} ligado ao contrário (VCC no GND e GND no +). Desligue já: isso pode queimar o módulo.`, [p.uid]);
      else if (!isPos(vcc) || !gnd.roles.has('gnd')) add('aviso', `${PARTS_META[p.type].short} sem alimentação: ligue o ${mod[0]} no 5V/3V3 e o GND no GND da placa.`, [p.uid]);
      else if (p.type === 'hcsr04' && (vcc.roles.has('v5') || vcc.pins.some((x) => x.type === 'esp32' && x.pin === 'VIN')) && netOf(p.uid, 'Echo').pins.some((x) => x.type === 'esp32' && pinRole('esp32', x.pin) === 'gpio')) add('aviso', 'O ECHO do HC-SR04 sai com 5 V e está ligado direto num pino do ESP32. Use um divisor (1 kΩ do ECHO até o pino, 2 kΩ do pino até o GND) para não queimar o pino.', [p.uid]);
      else if (p.type !== 'oled' && p.type !== 'dht11' && p.type !== 'soil' && vcc.roles.has('v3') && !vcc.roles.has('v5')) add('aviso', `${PARTS_META[p.type].short} alimentado com 3,3 V. Ele precisa de 5 V para funcionar direito (no ESP32, use o VIN).`, [p.uid]);
    }
  }

  // MCU signal pins in a net
  const gpios = (n) => n.pins.filter((x) => MCU.has(x.type) && pinRole(x.type, x.pin) === 'gpio');
  const powered = (n) => n.roles.has('v5') || n.roles.has('v3') || n.roles.has('vbat');

  for (const p of parts) {
    // (a) I2C screens: SDA/SCL must go to the board's I2C pins
    if (p.type === 'oled' || p.type === 'lcd') {
      for (const sig of ['SDA', 'SCL']) {
        const g = gpios(netOf(p.uid, sig));
        if (!g.length) continue;
        if (g.some((x) => I2C[x.type][sig].includes(x.pin))) continue;
        const other = sig === 'SDA' ? 'SCL' : 'SDA';
        const swapped = g.some((x) => I2C[x.type][other].includes(x.pin));
        const want = [...new Set(g.map((x) => I2C[x.type][sig][0]))].join(' / ');
        add('aviso', swapped
          ? `${PARTS_META[p.type].short}: SDA e SCL estão trocados. Inverta os dois fios (o ${sig} vai no ${want}).`
          : `${PARTS_META[p.type].short}: o ${sig} está no pino ${g.map((x) => x.pin).join(', ')}, mas a tela só conversa pelo pino ${want} desta placa.`, [p.uid, ...g.map((x) => x.uid)]);
        break;
      }
    }
    // (b) potentiometer: the signal is the middle leg
    if (p.type === 'pot') {
      const w = netOf(p.uid, 'W');
      const outerOnPin = ['1', '2'].some((l) => gpios(netOf(p.uid, l)).length);
      if (outerOnPin && (powered(w) || w.roles.has('gnd'))) add('aviso', 'Potenciômetro: o fio do pino da placa tem que ir na perna do meio. As pernas das pontas vão no 5V/3V3 e no GND.', [p.uid]);
    }
    // (c) push button: our sketches use INPUT_PULLUP, so the other side goes to GND
    if (p.type === 'button') {
      const s1 = netOf(p.uid, '1a'), s2 = netOf(p.uid, '2a');
      if (s1 !== s2 && ((gpios(s1).length && powered(s2) && !s2.roles.has('gnd')) || (gpios(s2).length && powered(s1) && !s1.roles.has('gnd')))) add('aviso', 'Botão ligado no 5V/3V3: os códigos daqui usam INPUT_PULLUP, então o outro lado do botão vai no GND. Do jeito que está, ele nunca vai mudar de estado.', [p.uid]);
    }
    // (d) analog sensors must reach an analog-capable pin
    const analogPins = p.type === 'pot' ? ['W'] : p.type === 'soil' ? ['AOUT'] : p.type === 'ldr' ? ['1', '2'] : [];
    for (const pin of analogPins) {
      const g = gpios(netOf(p.uid, pin));
      if (!g.length || g.some((x) => ANALOG[x.type].has(x.pin))) continue;
      add('aviso', `${PARTS_META[p.type].short}: o pino ${g.map((x) => x.pin).join(', ')} não lê valores analógicos. Use um dos pinos ${[...new Set(g.map((x) => ANALOG_HINT[x.type]))].join(' / ')}.`, [p.uid, ...g.map((x) => x.uid)]);
      break;
    }
  }
  return issues;
}
