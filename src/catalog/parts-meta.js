// Pure part metadata shared by layout + tests: pin names, internal nets, footprints, inventory info.

export const PARTS_META = {
  uno: { name: 'Arduino Uno R3', short: 'Uno', cat: 'Placas', mcu: true,
    pins: ['SCL', 'SDA', 'AREF', 'GND', 'D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0', 'IOREF', 'RESET', '3V3', '5V', 'GND1', 'GND2', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
    nets: [['GND', 'GND1', 'GND2'], ['A4', 'SDA'], ['A5', 'SCL']], foot: { x: [-3.6, 3.6], z: [-2.8, 2.8] } },
  nano: { name: 'Arduino Nano', short: 'Nano', cat: 'Placas', mcu: true,
    pins: ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RST', 'RX0', 'TX1', 'D13', '3V3', 'REF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'RST2', 'GND2', 'VIN'],
    nets: [['GND', 'GND2'], ['RST', 'RST2']], foot: { x: [-2.2, 2.2], z: [-0.9, 0.9] } },
  esp32: { name: 'ESP32 DevKit V1', short: 'ESP32', cat: 'Placas', mcu: true,
    pins: ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN', 'D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND2', '3V3'],
    nets: [['GND', 'GND2']], foot: { x: [-2.6, 2.6], z: [-1.4, 1.4] } },
  breadboard: { name: 'Protoboard 830 furos', short: 'Protoboard', cat: 'Montagem', pins: 'holes' },
  led: { name: 'LED 5 mm', short: 'LED', cat: 'Saídas', pins: ['A', 'K'], onBoard: true },
  rgb_led: { name: 'LED RGB cátodo comum', short: 'LED RGB', cat: 'Saídas', pins: ['R', 'K', 'G', 'B'], onBoard: true },
  resistor: { name: 'Resistores (kit)', short: 'Resistor', cat: 'Passivos', pins: ['1', '2'], onBoard: true },
  button: { name: 'Botão táctil', short: 'Botão', cat: 'Entradas', pins: ['1a', '1b', '2a', '2b'], nets: [['1a', '1b'], ['2a', '2b']], onBoard: true },
  pot: { name: 'Potenciômetro 10 kΩ', short: 'Potenciômetro', cat: 'Entradas', pins: ['1', 'W', '2'], onBoard: true },
  ldr: { name: 'LDR (fotoresistor)', short: 'LDR', cat: 'Sensores', pins: ['1', '2'], onBoard: true },
  buzzer: { name: 'Buzzer', short: 'Buzzer', cat: 'Saídas', pins: ['+', '-'], onBoard: true },
  hcsr04: { name: 'Ultrassônico HC-SR04', short: 'HC-SR04', cat: 'Sensores', pins: ['VCC', 'Trig', 'Echo', 'GND'], foot: { x: [-2.5, 2.5], z: [-0.8, 0.8] } },
  dht11: { name: 'Sensor DHT11', short: 'DHT11', cat: 'Sensores', pins: ['DATA', 'VCC', 'GND'], foot: { x: [-0.8, 0.8], z: [-2.2, 1.4] } },
  pir: { name: 'Sensor PIR HC-SR501', short: 'PIR', cat: 'Sensores', pins: ['VCC', 'OUT', 'GND'], foot: { x: [-1.6, 1.6], z: [-2.0, 1.3] } },
  oled: { name: 'Display OLED 0,96"', short: 'OLED', cat: 'Displays', pins: ['GND', 'VCC', 'SCL', 'SDA'], foot: { x: [-1.35, 1.35], z: [-2.3, 1.4] } },
  lcd: { name: 'LCD 16×2 I2C', short: 'LCD', cat: 'Displays', pins: ['GND', 'VCC', 'SDA', 'SCL'], foot: { x: [-4.4, 4.0], z: [-1.8, 1.8] } },
  relay: { name: 'Módulo relé 5 V', short: 'Relé', cat: 'Saídas', pins: ['IN', 'VCC', 'GND', 'COM', 'NO', 'NC'], multi: ['COM', 'NO', 'NC'], foot: { x: [-3.0, 2.5], z: [-1.3, 1.3] } },
  l298n: { name: 'Ponte H L298N', short: 'L298N', cat: 'Motores', pins: ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB', 'OUT1', 'OUT2', 'OUT3', 'OUT4', '12V', 'GND', '5V'], multi: ['GND', '12V', '5V', 'OUT1', 'OUT2', 'OUT3', 'OUT4'], foot: { x: [-2.2, 2.2], z: [-2.2, 2.2] } },
  dc_motor: { name: 'Motor DC', short: 'Motor', cat: 'Motores', pins: ['+', '-'], foot: { x: [-1.6, 3.0], z: [-2.1, 2.1] } },
  servo: { name: 'Micro servo SG90', short: 'Servo', cat: 'Motores', pins: ['GND', 'VCC', 'SIG'], foot: { x: [-1.7, 1.7], z: [-6.3, 0.7] } },
  ws2812: { name: 'Anel WS2812 (12 LEDs)', short: 'Anel RGB', cat: 'Saídas', pins: ['DIN', '5V', 'GND'], foot: { x: [-1.9, 1.9], z: [-1.9, 1.9] } },
  soil: { name: 'Sensor de umidade do solo', short: 'Umidade', cat: 'Sensores', pins: ['GND', 'VCC', 'AOUT'], foot: { x: [-1.2, 1.2], z: [-5.0, 4.9] } },
  battery: { name: 'Suporte 4 pilhas AA', short: 'Pilhas', cat: 'Energia', pins: ['+', '-'], foot: { x: [-3.2, 3.2], z: [-3.5, 1.7] } },
};

export function footAfterYaw(id, yaw = PARTS_META[id].yaw || 0) {
  const f = PARTS_META[id].foot;
  const c = Math.round(Math.cos(yaw)), s = Math.round(Math.sin(yaw));
  // rotate rectangle corners by yaw about y: x' = x c + z s ; z' = -x s + z c
  const xs = [], zs = [];
  for (const x of f.x) for (const z of f.z) { xs.push(x * c + z * s); zs.push(-x * s + z * c); }
  return { x: [Math.min(...xs), Math.max(...xs)], z: [Math.min(...zs), Math.max(...zs)] };
}
