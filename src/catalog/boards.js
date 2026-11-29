// Board pin knowledge + safe pin allocation (pure, no three.js).
// Roles: out (digital output), pwm, in (digital input w/ pull-up possible), ain (analog in), sda, scl.

export const BOARDS = {
  uno: {
    id: 'uno', name: 'Arduino Uno', logicV: 5, adcMax: 1023,
    power: { VL: '5V', V5: '5V', GND: 'GND1' }, gndAlt: 'GND2',
    digital: ['D2', 'D4', 'D7', 'D8', 'D12', 'D13'],
    pwm: ['D3', 'D5', 'D6', 'D9', 'D10', 'D11'],
    analog: ['A0', 'A1', 'A2', 'A3'],
    analogAsDigital: true,
    sda: 'A4', scl: 'A5',
    code: (pin) => (pin.startsWith('D') ? pin.slice(1) : pin),
    avr: true,
  },
  nano: {
    id: 'nano', name: 'Arduino Nano', logicV: 5, adcMax: 1023,
    power: { VL: '5V', V5: '5V', GND: 'GND2' }, gndAlt: 'GND',
    digital: ['D2', 'D4', 'D7', 'D8', 'D12', 'D13'],
    pwm: ['D3', 'D5', 'D6', 'D9', 'D10', 'D11'],
    analog: ['A0', 'A1', 'A2', 'A3', 'A6', 'A7'],
    analogAsDigital: true, analogOnly: ['A6', 'A7'],
    sda: 'A4', scl: 'A5',
    code: (pin) => (pin.startsWith('D') ? pin.slice(1) : pin),
    avr: true,
  },
  esp32: {
    id: 'esp32', name: 'ESP32 DevKit', logicV: 3.3, adcMax: 4095,
    power: { VL: '3V3', V5: 'VIN', GND: 'GND' }, gndAlt: 'GND2',
    // avoids flash (6–11), strapping (0, 2, 5, 12, 15), UART0 (1, 3) and I2C (21, 22)
    digital: ['D25', 'D26', 'D27', 'D14', 'D13', 'D18', 'D19', 'D23', 'D4', 'RX2', 'TX2', 'D32', 'D33'],
    pwm: [], // any output pin can do PWM (LEDC)
    analog: ['D34', 'D35', 'VP', 'VN', 'D32', 'D33'], // ADC1 only, works with Wi-Fi on
    inputOnly: ['D34', 'D35', 'VP', 'VN'],
    sda: 'D21', scl: 'D22',
    code: (pin) => ({ RX2: '16', TX2: '17', VP: '36', VN: '39' }[pin] || pin.replace(/^D/, '')),
    esp: true,
  },
};

export const BOARD_IDS = Object.keys(BOARDS);

// requests: [{ sig, role }] -> { sig: pinName } or throws.
// flags: { servo, tone } to dodge AVR timer conflicts.
export function allocatePins(boardId, requests, flags = {}) {
  const b = BOARDS[boardId];
  const used = new Set();
  const out = {};
  const avoidPwm = new Set();
  if (b.avr && flags.servo) { avoidPwm.add('D9'); avoidPwm.add('D10'); }
  if (b.avr && flags.tone) { avoidPwm.add('D3'); avoidPwm.add('D11'); }
  const take = (list, ok = () => true) => {
    const p = list.find((x) => !used.has(x) && ok(x));
    if (p) used.add(p);
    return p;
  };
  // I2C first (fixed pins), then analog, then pwm, then the rest
  const order = { sda: 0, scl: 0, ain: 1, pwm: 2, servo: 2, in: 3, out: 3 };
  const sorted = [...requests].sort((a, c) => order[a.role] - order[c.role]);
  for (const r of sorted) {
    if (out[r.sig]) continue;
    let p;
    switch (r.role) {
      case 'sda': p = b.sda; used.add(p); break;
      case 'scl': p = b.scl; used.add(p); break;
      case 'ain': p = take(b.analog); break;
      case 'pwm':
        if (b.esp) p = take(b.digital);
        else p = take(b.pwm, (x) => !avoidPwm.has(x));
        break;
      case 'servo': // any digital pin; on AVR prefer 9/10 since Servo already claims that timer
        if (b.avr) p = take(['D9', 'D10', ...b.digital, ...b.pwm]);
        else p = take(b.digital);
        break;
      case 'in':
        p = take(b.digital) || (b.pwm.length ? take(b.pwm, (x) => !avoidPwm.has(x)) : null) || (b.analogAsDigital ? take(b.analog, (x) => !(b.analogOnly || []).includes(x)) : null);
        break;
      case 'out':
      default:
        p = take(b.digital) || (b.pwm.length ? take(b.pwm) : null) || (b.analogAsDigital ? take(b.analog, (x) => !(b.analogOnly || []).includes(x)) : null);
    }
    if (!p) throw new Error(`Sem pinos livres para ${r.sig} (${r.role}) no ${b.name}`);
    out[r.sig] = p;
  }
  return out;
}
