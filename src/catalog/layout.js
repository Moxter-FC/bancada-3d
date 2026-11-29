// Logical project + chosen board -> physical layout (part placements, breadboard holes, wires),
// expected nets (for verification) and human assembly steps. Pure: no three.js.
import { BOARDS, allocatePins } from './boards.js';
import { railHoleNear, BB_W, BB_D } from './bbgeom.js';
import { PARTS_META, footAfterYaw } from './parts-meta.js';

export const BB_POS = { x: 3, z: -1.5 };
const MCU_POS = { uno: { x: -11.4, z: -1.5 }, nano: { x: -9.0, z: -1.2 }, esp32: { x: -9.6, z: -1.2 } };
const SIG_COLORS = ['orange', 'yellow', 'green', 'blue', 'purple', 'white', 'cyan', 'pink', 'brown', 'gray'];
export const COLOR_PT = { red: 'vermelho', black: 'preto', blue: 'azul', green: 'verde', yellow: 'amarelo', orange: 'laranja', purple: 'roxo', white: 'branco', gray: 'cinza', brown: 'marrom', cyan: 'ciano', pink: 'rosa' };
const LED_PT = { red: 'vermelho', green: 'verde', yellow: 'amarelo', blue: 'azul', white: 'branco' };

// ---------------------------------------------------------------- requirements
export function blockNeeds(bl) {
  switch (bl.type) {
    case 'led': return { led: 1, resistor: 1 };
    case 'rgb': return { rgb_led: 1, resistor: 3 };
    case 'button': return { button: 1 };
    case 'pot': return { pot: 1 };
    case 'ldr': return { ldr: 1, resistor: 1 };
    case 'buzzer': return { buzzer: 1 };
    case 'module': return { [bl.part]: 1 };
    case 'motor': return { l298n: 1, dc_motor: 1, battery: 1 };
    default: return {};
  }
}

// boardId (optional): board-specific extras, e.g. the ESP32 needs a 1k+2k divider on each HC-SR04 ECHO
export function projectNeeds(project, boardId) {
  const need = { breadboard: 1 };
  for (const bl of project.blocks) {
    for (const [k, v] of Object.entries(blockNeeds(bl))) need[k] = (need[k] || 0) + v;
    if (boardId === 'esp32' && bl.type === 'module' && bl.part === 'hcsr04') need.resistor = (need.resistor || 0) + 2;
  }
  return need;
}

function blockSignals(bl) {
  switch (bl.type) {
    case 'led': return [{ sig: bl.sig, role: bl.pwm ? 'pwm' : 'out' }];
    case 'rgb': return ['R', 'G', 'B'].map((c) => ({ sig: `${bl.sig}_${c}`, role: 'pwm' }));
    case 'button': return [{ sig: bl.sig, role: 'in' }];
    case 'pot': case 'ldr': return [{ sig: bl.sig, role: 'ain' }];
    case 'buzzer': return [{ sig: bl.sig, role: 'out' }];
    case 'module': return Object.values(bl.conn).filter((c) => typeof c === 'object').map((c) => ({ sig: c.sig, role: c.role }));
    case 'motor': return [{ sig: bl.sig + '_EN', role: 'pwm' }, { sig: bl.sig + '_A', role: 'out' }, { sig: bl.sig + '_B', role: 'out' }];
    default: return [];
  }
}

// ---------------------------------------------------------------- layout
export function buildLayout(project, boardId) {
  const B = BOARDS[boardId];
  const reqs = project.blocks.flatMap(blockSignals);
  const flags = {
    servo: project.blocks.some((b) => b.part === 'servo'),
    tone: project.blocks.some((b) => b.type === 'buzzer'),
  };
  const pinMap = allocatePins(boardId, reqs, flags);
  const L = { boardId, projectId: project.id, parts: [], wires: [], expected: [], pinMap, notes: [...(project.notes || [])], railsUsed: new Set() };
  const mcuPos = MCU_POS[boardId];
  L.parts.push({ id: 'mcu', type: boardId, at: { x: mcuPos.x, z: mcuPos.z, yaw: 0 } });
  L.parts.push({ id: 'bb', type: 'breadboard', at: { x: BB_POS.x, z: BB_POS.z, yaw: 0 } });

  const P = B.power;
  const NET = { VL: 'mcu.' + P.VL, V5: 'mcu.' + P.V5, GND: 'mcu.' + P.GND };
  // which rail carries what: t+ = logic V, b+ = 5 V (same on Arduino), both − rails = GND
  const RAIL = { VL: 't+', V5: 'b+', GND_T: 't-', GND_B: 'b-' };
  const needs5V = project.blocks.some((bl) => bl.type === 'motor' || (bl.type === 'module' && Object.values(bl.conn).includes('V5')));
  const needsVL = project.blocks.some((bl) => ['pot', 'ldr'].includes(bl.type) || (bl.type === 'module' && Object.values(bl.conn).includes('VL')));

  let sigColor = 0;
  const colorOf = {};
  const sigCol = (sig) => (colorOf[sig] ||= SIG_COLORS[sigColor++ % SIG_COLORS.length]);
  const rail = (r, col) => { const h = railHoleNear(r, col, L.railsUsed); L.railsUsed.add(h); return 'bb.' + h; };
  const wire = (a, b, color, kind = 'signal') => L.wires.push({ a, b, color, kind });
  const expect = (a, b) => L.expected.push([a, b]);
  const pinOf = (sig) => 'mcu.' + pinMap[sig];

  // power distribution
  if (B.avr) {
    wire('mcu.' + P.V5, rail('b+', 2), 'red', 'power');
    wire('mcu.' + P.GND, rail('b-', 2), 'black', 'power');
    wire(rail('b+', 5), rail('t+', 5), 'red', 'power');
    wire(rail('b-', 7), rail('t-', 7), 'black', 'power');
  } else {
    if (needsVL || true) wire('mcu.' + P.VL, rail('t+', 2), 'red', 'power');
    if (needs5V) wire('mcu.' + P.V5, rail('b+', 2), 'orange', 'power');
    wire('mcu.' + P.GND, rail('b-', 2), 'black', 'power');
    wire(rail('b-', 7), rail('t-', 7), 'black', 'power');
    if (needs5V) L.notes.push('No ESP32 o trilho + de cima é 3,3 V (pino 3V3) e o de baixo é 5 V (pino VIN, vindo do USB). Não troque!');
  }

  if (!B.avr || boardId === 'nano') L.notes.push(`Na bancada o ${B.name} aparece com os pinos para cima. Se a sua placa tem os pinos para baixo (o normal), use jumpers fêmea-macho direto nos pinos ou encaixe a placa numa segunda protoboard.`);
  let col = 9;
  let n = 0;
  const uid = (p) => `${p}${++n}`;
  const modules = [];

  for (const bl of project.blocks) {
    const c = col;
    switch (bl.type) {
      case 'led': {
        const led = uid('led'), r = uid('r');
        L.parts.push({ id: led, type: 'led', opts: { color: bl.color || 'red' }, holes: { A: `c${c}`, K: `c${c + 1}` }, sig: bl.sig, label: `LED ${LED_PT[bl.color || 'red']}` });
        L.parts.push({ id: r, type: 'resistor', opts: { ohms: 220, span: 5 }, holes: { 1: `d${c}`, 2: `g${c}` } });
        wire(pinOf(bl.sig), `bb.j${c}`, sigCol(bl.sig));
        // LED in row c, GND jumper in row a: one free row between them, so the plug clears the 5.8 mm flange
        wire(`bb.a${c + 1}`, rail(RAIL.GND_T, c + 1), 'black', 'power');
        expect(pinOf(bl.sig), `${r}.2`); expect(`${r}.1`, `${led}.A`); expect(`${led}.K`, NET.GND);
        col += 3;
        break;
      }
      case 'rgb': {
        const led = uid('rgb');
        L.parts.push({ id: led, type: 'rgb_led', holes: { R: `c${c}`, K: `c${c + 1}`, G: `c${c + 2}`, B: `c${c + 3}` }, sig: bl.sig, label: 'LED RGB' });
        for (const [ch, cc] of [['R', c], ['G', c + 2], ['B', c + 3]]) {
          const r = uid('r');
          L.parts.push({ id: r, type: 'resistor', opts: { ohms: 220, span: 5 }, holes: { 1: `d${cc}`, 2: `g${cc}` } });
          const sig = `${bl.sig}_${ch}`;
          wire(pinOf(sig), `bb.j${cc}`, { R: 'pink', G: 'green', B: 'blue' }[ch]);
          expect(pinOf(sig), `${r}.2`); expect(`${r}.1`, `${led}.${ch}`);
        }
        wire(`bb.a${c + 1}`, rail(RAIL.GND_T, c + 1), 'black', 'power');
        expect(`${led}.K`, NET.GND);
        col += 5;
        break;
      }
      case 'button': {
        const bt = uid('btn');
        L.parts.push({ id: bt, type: 'button', holes: { '1a': `e${c}`, '1b': `f${c}`, '2a': `e${c + 2}`, '2b': `f${c + 2}` }, sig: bl.sig, label: bl.label || 'Botão' });
        wire(pinOf(bl.sig), `bb.j${c}`, sigCol(bl.sig));
        wire(`bb.a${c + 2}`, rail(RAIL.GND_T, c + 2), 'black', 'power');
        expect(pinOf(bl.sig), `${bt}.1a`); expect(`${bt}.2a`, NET.GND);
        col += 4;
        break;
      }
      case 'pot': {
        const pt = uid('pot');
        // rotated 180° so the knob sits over the channel; terminal 1 (VCC) at c+4, terminal 2 (GND) at c
        // legs in row c: the body sticks out ~3 mm towards the channel, so jumpers in row a stay clear of it
        L.parts.push({ id: pt, type: 'pot', holes: { 1: `c${c + 4}`, W: `c${c + 2}`, 2: `c${c}` }, sig: bl.sig, label: 'Potenciômetro' });
        wire(`bb.a${c + 4}`, rail(RAIL.VL, c + 4), 'red', 'power');
        wire(`bb.a${c}`, rail(RAIL.GND_T, c), 'black', 'power');
        wire(pinOf(bl.sig), `bb.a${c + 2}`, sigCol(bl.sig));
        expect(`${pt}.1`, NET.VL); expect(`${pt}.2`, NET.GND); expect(`${pt}.W`, pinOf(bl.sig));
        col += 6;
        break;
      }
      case 'ldr': {
        const ld = uid('ldr'), r = uid('r');
        L.parts.push({ id: ld, type: 'ldr', holes: { 1: `b${c}`, 2: `b${c + 2}` }, sig: bl.sig, label: 'LDR' });
        L.parts.push({ id: r, type: 'resistor', opts: { ohms: 10000, span: 3 }, holes: { 1: `e${c + 2}`, 2: `f${c + 2}` } });
        // jumpers in row d: row a would touch the LDR head
        wire(`bb.d${c}`, rail(RAIL.VL, c), 'red', 'power');
        wire(pinOf(bl.sig), `bb.d${c + 2}`, sigCol(bl.sig));
        wire(`bb.j${c + 2}`, rail(RAIL.GND_B, c + 2), 'black', 'power');
        expect(`${ld}.1`, NET.VL); expect(`${ld}.2`, pinOf(bl.sig)); expect(`${r}.1`, pinOf(bl.sig)); expect(`${r}.2`, NET.GND);
        col += 4;
        break;
      }
      case 'buzzer': {
        const bz = uid('bz');
        // legs in row f: the 12 mm body covers about two rows around them, so the jumpers in row j stay clear
        L.parts.push({ id: bz, type: 'buzzer', holes: { '+': `f${c}`, '-': `f${c + 3}` }, sig: bl.sig, label: 'Buzzer' });
        wire(pinOf(bl.sig), `bb.j${c}`, sigCol(bl.sig));
        wire(`bb.j${c + 3}`, rail(RAIL.GND_B, c + 3), 'black', 'power');
        expect(pinOf(bl.sig), `${bz}.+`); expect(`${bz}.-`, NET.GND);
        col += 6;
        break;
      }
      case 'module': {
        const id = uid(bl.part);
        modules.push({ id, type: bl.part });
        for (const [pin, c2] of Object.entries(bl.conn)) {
          if (c2 === 'GND') { wire(`${id}.${pin}`, 'RAIL:' + RAIL.GND_B, 'black', 'power'); expect(`${id}.${pin}`, NET.GND); }
          else if (c2 === 'V5') { wire(`${id}.${pin}`, 'RAIL:' + RAIL.V5, 'red', 'power'); expect(`${id}.${pin}`, NET.V5); }
          else if (c2 === 'VL') { wire(`${id}.${pin}`, 'RAIL:' + RAIL.VL, 'red', 'power'); expect(`${id}.${pin}`, NET.VL); }
          else if (boardId === 'esp32' && bl.part === 'hcsr04' && pin === 'Echo') {
            // ECHO is a 5 V output: 1 kΩ + 2 kΩ divider on the breadboard brings it to ~3.3 V for the ESP32
            const c = col, r1 = uid('r'), r2 = uid('r'), color = sigCol(c2.sig);
            L.parts.push({ id: r1, type: 'resistor', opts: { ohms: 1000, span: 5 }, holes: { 1: `d${c}`, 2: `g${c}` }, divider: true });
            L.parts.push({ id: r2, type: 'resistor', opts: { ohms: 2000, span: 3 }, holes: { 1: `h${c}`, 2: `h${c + 3}` }, divider: true });
            wire(`${id}.${pin}`, `bb.a${c}`, color);
            wire(pinOf(c2.sig), `bb.j${c}`, color);
            wire(`bb.j${c + 3}`, rail(RAIL.GND_B, c + 3), 'black', 'power');
            expect(`${id}.${pin}`, `${r1}.1`); expect(`${r1}.2`, pinOf(c2.sig)); expect(`${r2}.1`, pinOf(c2.sig)); expect(`${r2}.2`, NET.GND);
            col += 5;
          } else {
            const color = c2.role === 'sda' ? 'blue' : c2.role === 'scl' ? 'yellow' : sigCol(c2.sig);
            wire(pinOf(c2.sig), `${id}.${pin}`, color); expect(pinOf(c2.sig), `${id}.${pin}`);
          }
        }
        L.parts.push({ id, type: bl.part, sig: bl.sig, label: PARTS_META[bl.part].short, module: true });
        break;
      }
      case 'motor': {
        const drv = uid('l298n'), mot = uid('motor'), bat = uid('bat');
        modules.push({ id: drv, type: 'l298n' }, { id: mot, type: 'dc_motor' }, { id: bat, type: 'battery' });
        L.parts.push({ id: drv, type: 'l298n', module: true, label: 'L298N' }, { id: mot, type: 'dc_motor', module: true, label: 'Motor', sig: bl.sig }, { id: bat, type: 'battery', module: true, label: 'Pilhas' });
        wire(pinOf(bl.sig + '_EN'), `${drv}.ENA`, sigCol(bl.sig + '_EN'));
        wire(pinOf(bl.sig + '_A'), `${drv}.IN1`, sigCol(bl.sig + '_A'));
        wire(pinOf(bl.sig + '_B'), `${drv}.IN2`, sigCol(bl.sig + '_B'));
        wire(`${mot}.+`, `${drv}.OUT1`, 'red', 'motor');
        wire(`${mot}.-`, `${drv}.OUT2`, 'black', 'motor');
        wire(`${bat}.+`, `${drv}.12V`, 'red', 'motor');
        wire(`${bat}.-`, `${drv}.GND`, 'black', 'motor');
        wire(`${drv}.GND`, 'RAIL:' + RAIL.GND_B, 'black', 'power');
        wire(`${drv}.5V`, 'RAIL:' + RAIL.V5, 'red', 'power');
        expect(`${drv}.5V`, NET.V5);
        expect(pinOf(bl.sig + '_EN'), `${drv}.ENA`); expect(pinOf(bl.sig + '_A'), `${drv}.IN1`); expect(pinOf(bl.sig + '_B'), `${drv}.IN2`);
        expect(`${mot}.+`, `${drv}.OUT1`); expect(`${mot}.-`, `${drv}.OUT2`);
        expect(`${bat}.+`, `${drv}.12V`); expect(`${bat}.-`, NET.GND); expect(`${drv}.GND`, NET.GND);
        L.notes.push('Retire o jumper "5V-EN" da L298N: com 4 pilhas o regulador dela não dá 5 V, então a lógica é alimentada pelo fio do trilho de 5 V.');
        L.notes.push('Tire o jumper do ENA na L298N para controlar a velocidade por PWM. O GND das pilhas tem que estar ligado ao GND da placa.');
        break;
      }
    }
  }
  if (boardId === 'esp32' && modules.some((m) => m.type === 'lcd')) L.notes.push('O módulo I2C do LCD (placa preta atrás dele) puxa o SDA e o SCL para 5 V. Quase sempre funciona no ESP32, mas o mais seguro é usar um conversor de nível lógico (custa poucos reais) entre o LCD e os pinos 21/22.');
  if (col > 63) throw new Error(`Projeto ${project.id} não cabe na protoboard (${col} colunas)`);

  // place off-board modules in rows in front of the breadboard
  const frontZ = BB_POS.z + BB_D / 2 + 1.6;
  let x = BB_POS.x - BB_W / 2 - 1.5, rowZ = frontZ, rowDepth = 0;
  const maxX = BB_POS.x + BB_W / 2 + 6;
  for (const m of modules) {
    const yaw = PARTS_META[m.type].yaw || 0;
    const f = footAfterYaw(m.type, yaw);
    const w = f.x[1] - f.x[0];
    if (x + w > maxX && x > BB_POS.x - BB_W / 2) { x = BB_POS.x - BB_W / 2 - 1.5; rowZ += rowDepth + 1.5; rowDepth = 0; }
    const part = L.parts.find((p) => p.id === m.id);
    part.at = { x: x - f.x[0], z: rowZ - f.z[0], yaw };
    x += w + 1.4;
    rowDepth = Math.max(rowDepth, f.z[1] - f.z[0]);
  }

  // resolve rail placeholders now that module x positions are known (pick the closest free rail hole)
  for (const w of L.wires) {
    for (const end of ['a', 'b']) {
      if (!w[end].startsWith('RAIL:')) continue;
      const r = w[end].slice(5);
      const other = w[end === 'a' ? 'b' : 'a'];
      const part = L.parts.find((p) => p.id === other.split('.')[0]);
      const px = part?.at ? part.at.x : BB_POS.x;
      const colGuess = Math.max(1, Math.min(63, Math.round((px - BB_POS.x) / 0.254 + 32)));
      w[end] = rail(r, colGuess);
    }
  }

  L.railsUsed = [...L.railsUsed];
  L.steps = buildSteps(L, project);
  return L;
}

// ---------------------------------------------------------------- human-readable steps
export function refLabel(L, ref) {
  const [pid, pin] = splitRef(ref);
  const B = BOARDS[L.boardId];
  if (pid === 'mcu') return `pino ${pinPretty(L.boardId, pin)} do ${B.name}`;
  if (pid === 'bb') {
    if (/^[tb][+-]/.test(pin)) return `trilho ${pin[1] === '+' ? '+' : '−'} ${pin[0] === 't' ? 'de cima' : 'de baixo'}`;
    return `furo ${pin.toUpperCase()}`;
  }
  const part = L.parts.find((p) => p.id === pid);
  return `${pin.replace('-', '−')} do ${part.label || PARTS_META[part.type].short}`;
}

export function splitRef(ref) {
  const i = ref.indexOf('.');
  return [ref.slice(0, i), ref.slice(i + 1)];
}

export function pinPretty(boardId, pin) {
  if (pin.startsWith('GND')) return 'GND';
  if (boardId === 'esp32') {
    const m = { RX2: 'RX2 (GPIO16)', TX2: 'TX2 (GPIO17)', VP: 'VP (GPIO36)', VN: 'VN (GPIO39)' };
    if (m[pin]) return m[pin];
    if (/^D\d+$/.test(pin)) return `D${pin.slice(1)} (GPIO${pin.slice(1)})`;
  }
  return pin;
}

function buildSteps(L, project) {
  const B = BOARDS[L.boardId];
  const steps = [];
  steps.push({ phase: 'Preparação', text: `Coloque o ${B.name} à esquerda e a protoboard ao lado, com a linha azul (−) do lado de trás, longe de você.` });
  steps.push({ phase: 'Preparação', text: 'Se as linhas dos trilhos (+ e −) tiverem uma falha no meio, a sua protoboard tem trilhos divididos: ligue as duas metades de cada trilho com um jumper.' });
  const powerWires = L.wires.filter((w) => w.kind === 'power' && (w.a.startsWith('mcu.') || (w.a.startsWith('bb.') && w.b.startsWith('bb.') && /^bb\.[tb][+-]/.test(w.a) && /^bb\.[tb][+-]/.test(w.b))));
  for (const w of powerWires) steps.push({ phase: 'Alimentação', text: `Fio ${COLOR_PT[w.color]}: ${refLabel(L, w.a)} → ${refLabel(L, w.b)}.`, wire: w });
  for (const p of L.parts) {
    if (!p.holes) continue;
    const H = Object.fromEntries(Object.entries(p.holes).map(([k, v]) => [k, v.toUpperCase()]));
    let t = '';
    switch (p.type) {
      case 'led': t = `${p.label}: perna longa (ânodo +) no ${H.A}, perna curta (−) no ${H.K}.`; break;
      case 'resistor': {
        const across = H[1][0] !== H[2][0];
        t = `Resistor ${p.opts.ohms >= 1000 ? p.opts.ohms / 1000 + ' kΩ' : p.opts.ohms + ' Ω'} (faixas ${bandsPT(p.opts.ohms)}) entre ${H[1]} e ${H[2]}${across ? ', atravessando o canal central' : ''}. Tanto faz o lado.`;
        if (p.divider) t += p.opts.ohms === 2000 ? ' Sem um de 2 kΩ? Use dois de 1 kΩ em fila.' : ' Ele e o próximo formam o divisor que baixa o ECHO do sensor de 5 V para 3,3 V e protege o ESP32.';
        break;
      }
      case 'rgb_led': t = `LED RGB: vermelho no ${H.R}, perna longa (GND) no ${H.K}, verde no ${H.G}, azul no ${H.B}.`; break;
      case 'button': t = `${p.label}: atravessando o canal, pernas em ${H['1a']}, ${H['1b']}, ${H['2a']} e ${H['2b']}.`; break;
      case 'pot': t = `Potenciômetro: pinos em ${H[2]}, ${H.W} (meio) e ${H[1]}, com o eixo virado para o canal.`; break;
      case 'ldr': t = `LDR entre ${H[1]} e ${H[2]} (não tem polaridade).`; break;
      case 'buzzer': t = `Buzzer: perna + no ${H['+']}, perna − no ${H['-']}.`; break;
    }
    steps.push({ phase: 'Componentes', text: t, part: p.id });
  }
  for (const p of L.parts.filter((q) => q.module)) steps.push({ phase: 'Módulos', text: `Posicione o ${PARTS_META[p.type].name} na frente da protoboard.`, part: p.id });
  for (const w of L.wires) {
    if (powerWires.includes(w)) continue;
    steps.push({ phase: 'Ligações', text: `Fio ${COLOR_PT[w.color]}: ${refLabel(L, w.a)} → ${refLabel(L, w.b)}.`, wire: w });
  }
  steps.push({ phase: 'Programar', text: `Conecte o USB, cole o código na Arduino IDE, selecione a placa "${L.boardId === 'esp32' ? 'ESP32 Dev Module' : L.boardId === 'nano' ? 'Arduino Nano' : 'Arduino Uno'}" e clique em Carregar.` });
  return steps;
}

// Resistor colour code in words, e.g. 220 -> "vermelho, vermelho, marrom" (+ dourado = 5 %).
const BAND_PT = ['preto', 'marrom', 'vermelho', 'laranja', 'amarelo', 'verde', 'azul', 'violeta', 'cinza', 'branco'];
export function bandsPT(ohms) {
  const e = Math.floor(Math.log10(ohms)) - 1;
  const two = Math.round(ohms / 10 ** e);
  return `${BAND_PT[Math.floor(two / 10)]}, ${BAND_PT[two % 10]}, ${BAND_PT[e]}`;
}
