// Project catalog. Each project is logical: blocks + code template + optional 3D demo animation.
// code(p, b): p = { SIG: '9' | 'A0' | '25' ... } (pin as written in the sketch), b = board info.

import { EXTRA_PROJECTS, ECHO_NOTE } from './projects-extra.js';

const header = (title, b, extra = '') => `// ${title}\n// Placa: ${b.name}${extra ? '\n' + extra : ''}\n`;
const servoInc = (b) => (b.esp ? '#include <ESP32Servo.h>' : '#include <Servo.h>');
const servoLib = (b) => (b.esp ? 'ESP32Servo (Kevin Harrington)' : 'Servo (já vem na IDE)');
const pulse = (t, period = 1) => (Math.floor(t / period) % 2 === 0 ? 1 : 0);

export const PROJECTS = [
  {
    id: 'pisca', name: 'Pisca-pisca', level: 1, time: '10 min', tags: ['primeiro projeto'],
    summary: 'O "olá mundo" da eletrônica: um LED piscando a cada meio segundo.',
    learn: 'Saída digital, resistor limitador e o loop do Arduino.',
    blocks: [{ type: 'led', sig: 'LED', color: 'red' }],
    code: (p, b) => `${header('Pisca-pisca', b)}
const int LED = ${p.LED};

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);  // acende
  delay(500);
  digitalWrite(LED, LOW);   // apaga
  delay(500);
}
`,
    demo: (t, io) => io.led('LED', pulse(t, 0.5)),
  },
  {
    id: 'semaforo', name: 'Semáforo', level: 1, time: '20 min', tags: ['LEDs', 'temporização'],
    summary: 'Um semáforo de verdade em miniatura: verde, amarelo e vermelho em sequência.',
    learn: 'Vários pinos de saída e sequências com delay().',
    blocks: [{ type: 'led', sig: 'VERMELHO', color: 'red' }, { type: 'led', sig: 'AMARELO', color: 'yellow' }, { type: 'led', sig: 'VERDE', color: 'green' }],
    code: (p, b) => `${header('Semáforo', b)}
const int VERMELHO = ${p.VERMELHO};
const int AMARELO  = ${p.AMARELO};
const int VERDE    = ${p.VERDE};

void acende(int pino, unsigned long ms) {
  digitalWrite(VERMELHO, pino == VERMELHO);
  digitalWrite(AMARELO,  pino == AMARELO);
  digitalWrite(VERDE,    pino == VERDE);
  delay(ms);
}

void setup() {
  pinMode(VERMELHO, OUTPUT);
  pinMode(AMARELO, OUTPUT);
  pinMode(VERDE, OUTPUT);
}

void loop() {
  acende(VERDE, 4000);
  acende(AMARELO, 1500);
  acende(VERMELHO, 4000);
}
`,
    demo: (t, io) => { const c = t % 9.5; io.led('VERDE', c < 4); io.led('AMARELO', c >= 4 && c < 5.5); io.led('VERMELHO', c >= 5.5); },
  },
  {
    id: 'semaforo_pedestre', name: 'Semáforo com botão de pedestre', level: 2, time: '30 min', tags: ['LEDs', 'botão'],
    summary: 'O semáforo fica verde para os carros até alguém apertar o botão para atravessar.',
    learn: 'Entrada digital com INPUT_PULLUP e máquina de estados simples.',
    blocks: [{ type: 'led', sig: 'VERMELHO', color: 'red' }, { type: 'led', sig: 'AMARELO', color: 'yellow' }, { type: 'led', sig: 'VERDE', color: 'green' }, { type: 'button', sig: 'BOTAO', label: 'Botão de pedestre' }],
    code: (p, b) => `${header('Semáforo com botão de pedestre', b)}
const int VERMELHO = ${p.VERMELHO};
const int AMARELO  = ${p.AMARELO};
const int VERDE    = ${p.VERDE};
const int BOTAO    = ${p.BOTAO};   // botão liga o pino ao GND

void luzes(bool r, bool a, bool g) {
  digitalWrite(VERMELHO, r);
  digitalWrite(AMARELO, a);
  digitalWrite(VERDE, g);
}

void setup() {
  pinMode(VERMELHO, OUTPUT);
  pinMode(AMARELO, OUTPUT);
  pinMode(VERDE, OUTPUT);
  pinMode(BOTAO, INPUT_PULLUP);    // solto = HIGH, apertado = LOW
  luzes(0, 0, 1);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) {
    delay(1000);
    luzes(0, 1, 0); delay(2000);   // amarelo
    luzes(1, 0, 0); delay(6000);   // vermelho: pedestre atravessa
    luzes(0, 0, 1);                // volta ao verde
  }
}
`,
    demo: (t, io) => { const c = t % 12; io.press('BOTAO', c > 1 && c < 1.4); io.led('VERDE', c < 2.4 || c > 10.4); io.led('AMARELO', c >= 2.4 && c < 4.4); io.led('VERMELHO', c >= 4.4 && c <= 10.4); },
  },
  {
    id: 'dimmer', name: 'Dimmer de LED', level: 1, time: '15 min', tags: ['PWM', 'analógico'],
    summary: 'Gire o potenciômetro e o brilho do LED acompanha suavemente.',
    learn: 'analogRead, map() e PWM com analogWrite.',
    blocks: [{ type: 'led', sig: 'LED', color: 'white', pwm: true }, { type: 'pot', sig: 'POT' }],
    code: (p, b) => `${header('Dimmer de LED', b)}
const int LED = ${p.LED};   // pino com PWM
const int POT = ${p.POT};

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  int leitura = analogRead(POT);                  // 0 a ${b.adcMax}
  int brilho = map(leitura, 0, ${b.adcMax}, 0, 255);
  analogWrite(LED, brilho);
  delay(10);
}
`,
    demo: (t, io) => { const v = (Math.sin(t * 0.9) + 1) / 2; io.knob('POT', v); io.led('LED', v); },
  },
  {
    id: 'luz_noturna', name: 'Luz noturna automática', level: 1, time: '20 min', tags: ['sensor de luz'],
    summary: 'Escureceu, o LED acende sozinho. Clareou, apaga. Como um poste de rua.',
    learn: 'Divisor de tensão com LDR e limiar com histerese.',
    blocks: [{ type: 'ldr', sig: 'LDR' }, { type: 'led', sig: 'LED', color: 'yellow' }],
    code: (p, b) => `${header('Luz noturna automática', b)}
const int LDR = ${p.LDR};
const int LED = ${p.LED};
const int ESCURO = ${Math.round(b.adcMax * 0.3)};   // ajuste olhando o Monitor Serial
const int CLARO  = ${Math.round(b.adcMax * 0.4)};

bool aceso = false;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int luz = analogRead(LDR);   // mais luz = valor maior
  Serial.println(luz);
  if (!aceso && luz < ESCURO) aceso = true;
  if (aceso && luz > CLARO) aceso = false;
  digitalWrite(LED, aceso);
  delay(100);
}
`,
    demo: (t, io) => io.led('LED', Math.sin(t * 0.6) < 0 ? 1 : 0),
  },
  {
    id: 'rgb_humor', name: 'Luminária de humor RGB', level: 2, time: '25 min', tags: ['RGB', 'PWM'],
    summary: 'Um LED RGB passeando por todas as cores. O potenciômetro escolhe a velocidade.',
    learn: 'Mistura de cores por PWM e conversão de matiz (HSV) para RGB.',
    blocks: [{ type: 'rgb', sig: 'RGB' }, { type: 'pot', sig: 'POT' }],
    code: (p, b) => `${header('Luminária de humor RGB', b)}
const int PINO_R = ${p.RGB_R};
const int PINO_G = ${p.RGB_G};
const int PINO_B = ${p.RGB_B};
const int POT    = ${p.POT};

float matiz = 0;

void cor(float h) {               // h de 0 a 360
  float x = 1 - fabs(fmod(h / 60.0, 2) - 1);
  float r = 0, g = 0, b = 0;
  if (h < 60)       { r = 1; g = x; }
  else if (h < 120) { r = x; g = 1; }
  else if (h < 180) { g = 1; b = x; }
  else if (h < 240) { g = x; b = 1; }
  else if (h < 300) { r = x; b = 1; }
  else              { r = 1; b = x; }
  analogWrite(PINO_R, r * 255);
  analogWrite(PINO_G, g * 255);
  analogWrite(PINO_B, b * 255);
}

void setup() {
  pinMode(PINO_R, OUTPUT);
  pinMode(PINO_G, OUTPUT);
  pinMode(PINO_B, OUTPUT);
}

void loop() {
  float velocidade = map(analogRead(POT), 0, ${b.adcMax}, 1, 40) / 10.0;
  matiz = fmod(matiz + velocidade, 360);
  cor(matiz);
  delay(20);
}
`,
    demo: (t, io) => { io.knob('POT', 0.6); io.rgbHue('RGB', (t * 60) % 360); },
  },
  {
    id: 'piano', name: 'Mini piano de botões', level: 2, time: '30 min', tags: ['som', 'botões'],
    summary: 'Três botões, três notas. Toque Dó, Mi e Sol, ou invente suas melodias.',
    learn: 'tone() para gerar frequências e leitura de vários botões.',
    blocks: [{ type: 'button', sig: 'DO', label: 'Botão Dó' }, { type: 'button', sig: 'MI', label: 'Botão Mi' }, { type: 'button', sig: 'SOL', label: 'Botão Sol' }, { type: 'buzzer', sig: 'BUZZER' }],
    notes: ['Para notas afinadas, use um buzzer passivo. O ativo também toca, mas com timbre fixo.'],
    code: (p, b) => `${header('Mini piano de botões', b)}
const int BUZZER = ${p.BUZZER};
const int BOTOES[] = { ${p.DO}, ${p.MI}, ${p.SOL} };
const int NOTAS[]  = { 262, 330, 392 };   // Dó, Mi, Sol (Hz)

void setup() {
  for (int i = 0; i < 3; i++) pinMode(BOTOES[i], INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  int nota = 0;
  for (int i = 0; i < 3; i++) {
    if (digitalRead(BOTOES[i]) == LOW) nota = NOTAS[i];
  }
  if (nota) tone(BUZZER, nota);
  else noTone(BUZZER);
  delay(5);
}
`,
    demo: (t, io) => { const k = Math.floor(t * 2) % 4; io.press('DO', k === 0); io.press('MI', k === 1); io.press('SOL', k === 2); io.buzz('BUZZER', k < 3); },
  },
  {
    id: 'reflexo', name: 'Jogo de reflexo para 2', level: 2, time: '35 min', tags: ['jogo', 'botões'],
    summary: 'O LED acende num momento aleatório: quem apertar primeiro ganha. Apertou antes, perdeu!',
    learn: 'random(), millis() e lógica de jogo.',
    blocks: [{ type: 'led', sig: 'LED', color: 'blue' }, { type: 'button', sig: 'J1', label: 'Botão jogador 1' }, { type: 'button', sig: 'J2', label: 'Botão jogador 2' }, { type: 'buzzer', sig: 'BUZZER' }],
    code: (p, b) => `${header('Jogo de reflexo para 2', b)}
const int LED = ${p.LED};
const int J1 = ${p.J1};
const int J2 = ${p.J2};
const int BUZZER = ${p.BUZZER};

void bip(int vezes) {
  for (int i = 0; i < vezes; i++) { tone(BUZZER, 1500, 120); delay(220); }
}

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(J1, INPUT_PULLUP);
  pinMode(J2, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(115200);
  randomSeed(${b.esp ? 'esp_random()' : 'analogRead(A0)'});
}

void loop() {
  digitalWrite(LED, LOW);
  unsigned long espera = millis() + random(2000, 6000);
  while (millis() < espera) {          // apertou antes da luz = queimou a largada
    if (digitalRead(J1) == LOW) { Serial.println("J1 queimou!"); bip(2); return; }
    if (digitalRead(J2) == LOW) { Serial.println("J2 queimou!"); bip(2); return; }
  }
  digitalWrite(LED, HIGH);
  unsigned long t0 = millis();
  while (true) {
    if (digitalRead(J1) == LOW) { Serial.print("Jogador 1 venceu em "); break; }
    if (digitalRead(J2) == LOW) { Serial.print("Jogador 2 venceu em "); break; }
  }
  Serial.print(millis() - t0); Serial.println(" ms");
  bip(1);
  delay(3000);
}
`,
    demo: (t, io) => { const c = t % 6; io.led('LED', c > 3 && c < 5); io.press('J1', c > 3.3 && c < 3.6); io.buzz('BUZZER', c > 3.3 && c < 3.5); },
  },
  {
    id: 'estacionamento', name: 'Sensor de estacionamento', level: 2, time: '40 min', tags: ['distância', 'som'],
    summary: 'Quanto mais perto o obstáculo, mais rápido o bipe. LEDs indicam verde, amarelo e vermelho.',
    learn: 'Medir distância com pulseIn() e mapear para som e luz.',
    blocks: [
      { type: 'module', part: 'hcsr04', conn: { VCC: 'V5', Trig: { sig: 'TRIG', role: 'out' }, Echo: { sig: 'ECHO', role: 'in' }, GND: 'GND' } },
      { type: 'led', sig: 'VERDE', color: 'green' }, { type: 'led', sig: 'AMARELO', color: 'yellow' }, { type: 'led', sig: 'VERMELHO', color: 'red' }, { type: 'buzzer', sig: 'BUZZER' }],
    boardNotes: ECHO_NOTE,
    code: (p, b) => `${header('Sensor de estacionamento', b)}
const int TRIG = ${p.TRIG};
const int ECHO = ${p.ECHO};
const int VERDE = ${p.VERDE}, AMARELO = ${p.AMARELO}, VERMELHO = ${p.VERMELHO};
const int BUZZER = ${p.BUZZER};

float distanciaCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 30000);   // timeout = ~5 m
  return us ? us / 58.0 : 999;
}

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  pinMode(VERDE, OUTPUT); pinMode(AMARELO, OUTPUT); pinMode(VERMELHO, OUTPUT);
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  float d = distanciaCm();
  digitalWrite(VERDE, d > 40);
  digitalWrite(AMARELO, d <= 40 && d > 15);
  digitalWrite(VERMELHO, d <= 15);
  if (d < 60) {
    int pausa = map(constrain(d, 5, 60), 5, 60, 40, 600);
    tone(BUZZER, 2000, 60);
    delay(pausa);
  } else {
    delay(100);
  }
}
`,
    demo: (t, io) => { const d = 35 + Math.sin(t * 0.7) * 30; io.led('VERDE', d > 40); io.led('AMARELO', d <= 40 && d > 15); io.led('VERMELHO', d <= 15); const per = 0.06 + (d / 60) * 0.5; io.buzz('BUZZER', d < 60 && (t % per) < 0.05); },
  },
  {
    id: 'trena', name: 'Trena digital', level: 2, time: '30 min', tags: ['distância', 'display'],
    summary: 'Aponte para uma parede e veja a distância em centímetros na telinha OLED.',
    learn: 'I2C, biblioteca de display e medição por ultrassom.',
    blocks: [
      { type: 'module', part: 'hcsr04', conn: { VCC: 'V5', Trig: { sig: 'TRIG', role: 'out' }, Echo: { sig: 'ECHO', role: 'in' }, GND: 'GND' } },
      { type: 'module', part: 'oled', conn: { GND: 'GND', VCC: 'VL', SCL: { sig: 'SCL', role: 'scl' }, SDA: { sig: 'SDA', role: 'sda' } } }],
    libs: () => ['Adafruit SSD1306', 'Adafruit GFX Library'],
    boardNotes: ECHO_NOTE,
    code: (p, b) => `${header('Trena digital', b)}
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 tela(128, 64, &Wire, -1);
const int TRIG = ${p.TRIG};
const int ECHO = ${p.ECHO};
// I2C: SDA = ${p.SDA}, SCL = ${p.SCL}

float distanciaCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 30000);
  return us ? us / 58.0 : -1;
}

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  tela.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  tela.setTextColor(SSD1306_WHITE);
}

void loop() {
  float d = distanciaCm();
  tela.clearDisplay();
  tela.setTextSize(1); tela.setCursor(0, 0); tela.print("TRENA DIGITAL");
  tela.setTextSize(3); tela.setCursor(0, 24);
  if (d < 0) tela.print("---"); else { tela.print(d, 1); tela.setTextSize(1); tela.print(" cm"); }
  tela.display();
  delay(150);
}
`,
    demo: (t, io) => { const d = (62 + Math.sin(t * 0.5) * 40).toFixed(1); io.screen(['TRENA DIGITAL', { t: d + ' cm', big: true }]); },
  },
  {
    id: 'estacao', name: 'Mini estação meteorológica', level: 2, time: '30 min', tags: ['clima', 'display'],
    summary: 'Temperatura e umidade do ambiente sempre à vista num display OLED.',
    learn: 'Sensores digitais de um fio e formatação de texto em display.',
    blocks: [
      { type: 'module', part: 'dht11', conn: { DATA: { sig: 'DHT', role: 'in' }, VCC: 'VL', GND: 'GND' } },
      { type: 'module', part: 'oled', conn: { GND: 'GND', VCC: 'VL', SCL: { sig: 'SCL', role: 'scl' }, SDA: { sig: 'SDA', role: 'sda' } } }],
    libs: () => ['DHT sensor library (Adafruit)', 'Adafruit Unified Sensor', 'Adafruit SSD1306', 'Adafruit GFX Library'],
    code: (p, b) => `${header('Mini estação meteorológica', b)}
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

DHT dht(${p.DHT}, DHT11);
Adafruit_SSD1306 tela(128, 64, &Wire, -1);

void setup() {
  dht.begin();
  tela.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  tela.setTextColor(SSD1306_WHITE);
}

void loop() {
  float t = dht.readTemperature();
  float u = dht.readHumidity();
  tela.clearDisplay();
  tela.setTextSize(1); tela.setCursor(0, 0); tela.print("ESTACAO DO TEMPO");
  if (isnan(t) || isnan(u)) {
    tela.setCursor(0, 30); tela.print("Erro no sensor");
  } else {
    tela.setTextSize(2);
    tela.setCursor(0, 20); tela.print(t, 1); tela.print(" C");
    tela.setCursor(0, 44); tela.print(u, 0); tela.print(" %");
  }
  tela.display();
  delay(2000);   // DHT11 lê no máximo a cada 1 s
}
`,
    demo: (t, io) => { const temp = (24.6 + Math.sin(t * 0.2) * 0.8).toFixed(1); io.screen(['ESTACAO DO TEMPO', `${temp} C`, `${Math.round(58 + Math.sin(t * 0.13) * 4)} %`]); },
  },
  {
    id: 'termometro_lcd', name: 'Termômetro de parede LCD', level: 2, time: '25 min', tags: ['clima', 'LCD'],
    summary: 'Temperatura e umidade em letras grandes num LCD 16×2 com luz de fundo.',
    learn: 'LCD por I2C e leitura de sensor DHT.',
    blocks: [
      { type: 'module', part: 'dht11', conn: { DATA: { sig: 'DHT', role: 'in' }, VCC: 'VL', GND: 'GND' } },
      { type: 'module', part: 'lcd', conn: { GND: 'GND', VCC: 'V5', SDA: { sig: 'SDA', role: 'sda' }, SCL: { sig: 'SCL', role: 'scl' } } }],
    libs: () => ['DHT sensor library (Adafruit)', 'Adafruit Unified Sensor', 'LiquidCrystal I2C (Frank de Brabander)'],
    notes: ['Se a tela acender sem texto, gire o trimpot azul atrás do LCD (contraste) ou troque o endereço 0x27 por 0x3F.'],
    code: (p, b) => `${header('Termômetro de parede LCD', b)}
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);   // tente 0x3F se não aparecer nada
DHT dht(${p.DHT}, DHT11);

void setup() {
  lcd.init();
  lcd.backlight();
  dht.begin();
}

void loop() {
  float t = dht.readTemperature();
  float u = dht.readHumidity();
  lcd.setCursor(0, 0);
  lcd.print("Temp: "); lcd.print(t, 1); lcd.print((char)223); lcd.print("C   ");
  lcd.setCursor(0, 1);
  lcd.print("Umid: "); lcd.print(u, 0); lcd.print(" %     ");
  delay(2000);
}
`,
    demo: (t, io) => io.lcd(`Temp: ${(24.8 + Math.sin(t * 0.3) * 0.5).toFixed(1)}°C`, `Umid: ${Math.round(61 + Math.sin(t * 0.2) * 3)} %`),
  },
  {
    id: 'alarme', name: 'Alarme de presença', level: 1, time: '20 min', tags: ['segurança', 'som'],
    summary: 'Alguém passou na frente do sensor? Sirene e luz vermelha piscando.',
    learn: 'Sensor PIR e sirene com tone() variando a frequência.',
    blocks: [
      { type: 'module', part: 'pir', conn: { VCC: 'V5', OUT: { sig: 'PIR', role: 'in' }, GND: 'GND' } },
      { type: 'buzzer', sig: 'BUZZER' }, { type: 'led', sig: 'LED', color: 'red' }],
    notes: ['O PIR leva uns 30 a 60 segundos para estabilizar depois de ligado. Os trimpots ajustam sensibilidade e tempo.'],
    code: (p, b) => `${header('Alarme de presença', b)}
const int PIR = ${p.PIR};
const int BUZZER = ${p.BUZZER};
const int LED = ${p.LED};

void setup() {
  pinMode(PIR, INPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
  delay(30000);              // aquecimento do sensor
}

void loop() {
  if (digitalRead(PIR) == HIGH) {
    for (int f = 800; f < 2000; f += 40) { tone(BUZZER, f); digitalWrite(LED, f % 400 < 200); delay(8); }
    for (int f = 2000; f > 800; f -= 40) { tone(BUZZER, f); digitalWrite(LED, f % 400 < 200); delay(8); }
  } else {
    noTone(BUZZER);
    digitalWrite(LED, LOW);
  }
}
`,
    demo: (t, io) => { const on = t % 8 > 3; io.led('LED', on && pulse(t, 0.15)); io.buzz('BUZZER', on); },
  },
  {
    id: 'radar', name: 'Radar ultrassônico', level: 3, time: '50 min', tags: ['servo', 'distância'],
    summary: 'O servo varre 180° como um radar e o sensor mede a distância em cada ângulo.',
    learn: 'Controle de servo, varredura e envio de dados pela serial.',
    blocks: [
      { type: 'module', part: 'servo', conn: { GND: 'GND', VCC: 'V5', SIG: { sig: 'SERVO', role: 'servo' } } },
      { type: 'module', part: 'hcsr04', conn: { VCC: 'V5', Trig: { sig: 'TRIG', role: 'out' }, Echo: { sig: 'ECHO', role: 'in' }, GND: 'GND' } }],
    libs: (b) => [servoLib(b)],
    mount: { part: 'hcsr04', on: 'servo' },
    notes: ['Prenda o HC-SR04 no braço do servo com fita dupla-face ou um suporte impresso.', 'Abra o Plotter Serial (115200) para ver as leituras.'],
    boardNotes: ECHO_NOTE,
    code: (p, b) => `${header('Radar ultrassônico', b)}
${servoInc(b)}

Servo servo;
const int TRIG = ${p.TRIG};
const int ECHO = ${p.ECHO};

float distanciaCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 30000);
  return us ? us / 58.0 : 400;
}

void medir(int ang) {
  servo.write(ang);
  delay(30);
  Serial.print(ang); Serial.print(","); Serial.println(distanciaCm());
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  servo.attach(${p.SERVO});
}

void loop() {
  for (int a = 0; a <= 180; a += 2) medir(a);
  for (int a = 180; a >= 0; a -= 2) medir(a);
}
`,
    demo: (t, io) => io.servo('SERVO', 90 + Math.sin(t * 0.9) * 90),
  },
  {
    id: 'servo_pot', name: 'Braço controlado por potenciômetro', level: 1, time: '15 min', tags: ['servo'],
    summary: 'O servo copia o movimento do potenciômetro. Base para garras, cancelas e braços robóticos.',
    learn: 'Mapear leitura analógica para ângulo de servo.',
    blocks: [{ type: 'module', part: 'servo', conn: { GND: 'GND', VCC: 'V5', SIG: { sig: 'SERVO', role: 'servo' } } }, { type: 'pot', sig: 'POT' }],
    libs: (b) => [servoLib(b)],
    code: (p, b) => `${header('Braço controlado por potenciômetro', b)}
${servoInc(b)}

Servo servo;
const int POT = ${p.POT};

void setup() {
  servo.attach(${p.SERVO});
}

void loop() {
  int angulo = map(analogRead(POT), 0, ${b.adcMax}, 0, 180);
  servo.write(angulo);
  delay(15);
}
`,
    demo: (t, io) => { const v = (Math.sin(t * 0.8) + 1) / 2; io.knob('POT', v); io.servo('SERVO', v * 180); },
  },
  {
    id: 'termostato', name: 'Termostato com relé', level: 3, time: '40 min', tags: ['automação', 'relé'],
    summary: 'Liga um ventilador ou aquecedor sozinho quando a temperatura passa do limite.',
    learn: 'Controle liga/desliga com histerese e acionamento de relé.',
    blocks: [
      { type: 'module', part: 'dht11', conn: { DATA: { sig: 'DHT', role: 'in' }, VCC: 'VL', GND: 'GND' } },
      { type: 'module', part: 'relay', conn: { IN: { sig: 'RELE', role: 'out' }, VCC: 'V5', GND: 'GND' } },
      { type: 'led', sig: 'LED', color: 'blue' }],
    libs: () => ['DHT sensor library (Adafruit)', 'Adafruit Unified Sensor'],
    notes: ['PERIGO: o lado do relé (COM/NA/NF) pode chavear 127/220 V. Faça os testes com uma carga de baixa tensão (fita de LED 12 V, ventoinha) e só mexa em rede elétrica se souber o que está fazendo.'],
    code: (p, b) => `${header('Termostato com relé', b)}
#include <DHT.h>

DHT dht(${p.DHT}, DHT11);
const int RELE = ${p.RELE};
const int LED = ${p.LED};
const float LIGA = 28.0;     // liga o ventilador acima disso
const float DESLIGA = 26.5;  // desliga abaixo disso
bool ligado = false;

void setup() {
  pinMode(RELE, OUTPUT);
  pinMode(LED, OUTPUT);
  dht.begin();
  Serial.begin(115200);
}

void loop() {
  float t = dht.readTemperature();
  if (!isnan(t)) {
    if (!ligado && t >= LIGA) ligado = true;
    if (ligado && t <= DESLIGA) ligado = false;
    digitalWrite(RELE, ligado);   // alguns módulos ligam com LOW: inverta se precisar
    digitalWrite(LED, ligado);
    Serial.print(t); Serial.println(ligado ? " C  ventilador ON" : " C  ventilador OFF");
  }
  delay(2000);
}
`,
    demo: (t, io) => { const on = t % 10 > 5; io.relay(on); io.led('LED', on); },
  },
  {
    id: 'ventilador', name: 'Ventilador com controle de velocidade', level: 3, time: '45 min', tags: ['motor', 'PWM'],
    summary: 'Um motor DC com hélice e velocidade ajustada no potenciômetro, via ponte H.',
    learn: 'Ponte H, PWM de potência e alimentação separada para motores.',
    blocks: [{ type: 'motor', sig: 'MOTOR' }, { type: 'pot', sig: 'POT' }],
    code: (p, b) => `${header('Ventilador com controle de velocidade', b)}
const int ENA = ${p.MOTOR_EN};   // PWM: tire o jumper do ENA
const int IN1 = ${p.MOTOR_A};
const int IN2 = ${p.MOTOR_B};
const int POT = ${p.POT};

void setup() {
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  digitalWrite(IN1, HIGH);   // sentido de giro
  digitalWrite(IN2, LOW);
}

void loop() {
  int v = map(analogRead(POT), 0, ${b.adcMax}, 0, 255);
  if (v < 40) v = 0;           // zona morta: motor parado
  analogWrite(ENA, v);
  delay(20);
}
`,
    demo: (t, io) => { const v = (Math.sin(t * 0.4) + 1) / 2; io.knob('POT', v); io.motor(v); },
  },
  {
    id: 'anel_arcoiris', name: 'Anel arco-íris', level: 2, time: '25 min', tags: ['NeoPixel', 'efeitos'],
    summary: 'Doze LEDs endereçáveis girando um arco-íris. O botão troca de efeito.',
    learn: 'LEDs WS2812 (NeoPixel) e efeitos de animação.',
    blocks: [
      { type: 'module', part: 'ws2812', conn: { DIN: { sig: 'ANEL', role: 'out' }, '5V': 'V5', GND: 'GND' } },
      { type: 'button', sig: 'BOTAO', label: 'Botão de efeito' }],
    libs: () => ['Adafruit NeoPixel'],
    notes: ['Um resistor de 330 Ω em série no fio DIN e um capacitor de 1000 µF no 5 V deixam o anel mais estável (opcional).'],
    code: (p, b) => `${header('Anel arco-íris', b)}
#include <Adafruit_NeoPixel.h>

const int PINO_ANEL = ${p.ANEL};
const int BOTAO = ${p.BOTAO};
Adafruit_NeoPixel anel(12, PINO_ANEL, NEO_GRB + NEO_KHZ800);
int efeito = 0;
uint16_t passo = 0;

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  anel.begin();
  anel.setBrightness(60);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) { efeito = (efeito + 1) % 3; delay(250); }
  for (int i = 0; i < 12; i++) {
    uint32_t cor;
    if (efeito == 0) cor = anel.ColorHSV((passo * 256) + i * 65536L / 12);          // arco-íris
    else if (efeito == 1) cor = (i == (passo / 4) % 12) ? anel.Color(0, 180, 255) : 0; // cometa
    else cor = anel.ColorHSV(passo * 128, 255, (sin(passo / 20.0) + 1) * 127);          // respiração
    anel.setPixelColor(i, cor);
  }
  anel.show();
  passo++;
  delay(15);
}
`,
    demo: (t, io) => io.pixels((i) => ({ h: ((i / 12) * 360 + t * 120) % 360, v: 1 })),
  },
  {
    id: 'planta', name: 'Vaso que pede água', level: 1, time: '20 min', tags: ['jardim', 'sensor'],
    summary: 'Espete o sensor na terra: LED verde = tudo bem, vermelho = sua planta está com sede.',
    learn: 'Calibração de sensor analógico e faixas de valores.',
    blocks: [
      { type: 'module', part: 'soil', conn: { GND: 'GND', VCC: 'VL', AOUT: { sig: 'SOLO', role: 'ain' } } },
      { type: 'led', sig: 'VERDE', color: 'green' }, { type: 'led', sig: 'VERMELHO', color: 'red' }],
    notes: ['Calibre: anote o valor com o sensor no ar (seco) e num copo d\'água (molhado) e ajuste SECO/MOLHADO no código.'],
    code: (p, b) => `${header('Vaso que pede água', b)}
const int SOLO = ${p.SOLO};
const int VERDE = ${p.VERDE};
const int VERMELHO = ${p.VERMELHO};
const int SECO = ${Math.round(b.adcMax * 0.62)};     // leitura no ar
const int MOLHADO = ${Math.round(b.adcMax * 0.29)};  // leitura na água

void setup() {
  pinMode(VERDE, OUTPUT);
  pinMode(VERMELHO, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int bruto = analogRead(SOLO);
  int umidade = constrain(map(bruto, SECO, MOLHADO, 0, 100), 0, 100);
  Serial.print("Umidade: "); Serial.print(umidade); Serial.println(" %");
  bool sede = umidade < 35;
  digitalWrite(VERMELHO, sede);
  digitalWrite(VERDE, !sede);
  delay(1000);
}
`,
    demo: (t, io) => { const sede = t % 10 > 6; io.led('VERMELHO', sede && pulse(t, 0.4)); io.led('VERDE', !sede); },
  },
  {
    id: 'regador', name: 'Regador automático', level: 3, time: '45 min', tags: ['jardim', 'relé'],
    summary: 'Solo seco? O relé liga uma mini bomba d\'água por alguns segundos.',
    learn: 'Automação com sensor + atuador e proteção contra regar demais.',
    blocks: [
      { type: 'module', part: 'soil', conn: { GND: 'GND', VCC: 'VL', AOUT: { sig: 'SOLO', role: 'ain' } } },
      { type: 'module', part: 'relay', conn: { IN: { sig: 'BOMBA', role: 'out' }, VCC: 'V5', GND: 'GND' } }],
    notes: ['Use uma mini bomba de 5–12 V com fonte própria no lado COM/NA do relé. Nada de 127/220 V perto de água.'],
    code: (p, b) => `${header('Regador automático', b)}
const int SOLO = ${p.SOLO};
const int BOMBA = ${p.BOMBA};
const int SECO = ${Math.round(b.adcMax * 0.62)};
const int MOLHADO = ${Math.round(b.adcMax * 0.29)};
unsigned long ultimaRega = 0;

void setup() {
  pinMode(BOMBA, OUTPUT);
  digitalWrite(BOMBA, LOW);
}

void loop() {
  int umidade = constrain(map(analogRead(SOLO), SECO, MOLHADO, 0, 100), 0, 100);
  bool podeRegar = millis() - ultimaRega > 10UL * 60 * 1000 || ultimaRega == 0;  // no máx. a cada 10 min
  if (umidade < 30 && podeRegar) {
    digitalWrite(BOMBA, HIGH);
    delay(3000);                // 3 s de água
    digitalWrite(BOMBA, LOW);
    ultimaRega = millis();
  }
  delay(2000);
}
`,
    demo: (t, io) => io.relay(t % 8 > 5),
  },
  {
    id: 'dado', name: 'Dado eletrônico', level: 1, time: '20 min', tags: ['jogo', 'display'],
    summary: 'Aperte o botão e o OLED sorteia um número de 1 a 6 com animação.',
    learn: 'Números aleatórios e desenho em display.',
    blocks: [{ type: 'button', sig: 'BOTAO', label: 'Botão rolar' }, { type: 'module', part: 'oled', conn: { GND: 'GND', VCC: 'VL', SCL: { sig: 'SCL', role: 'scl' }, SDA: { sig: 'SDA', role: 'sda' } } }],
    libs: () => ['Adafruit SSD1306', 'Adafruit GFX Library'],
    code: (p, b) => `${header('Dado eletrônico', b)}
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 tela(128, 64, &Wire, -1);
const int BOTAO = ${p.BOTAO};

void mostra(int n) {
  tela.clearDisplay();
  tela.setTextSize(1); tela.setCursor(0, 0); tela.print("DADO");
  tela.setTextSize(5); tela.setCursor(50, 18); tela.print(n);
  tela.display();
}

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  tela.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  tela.setTextColor(SSD1306_WHITE);
  randomSeed(micros());
  mostra(1);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) {
    for (int i = 0; i < 12; i++) { mostra(random(1, 7)); delay(40 + i * 15); }
    mostra(random(1, 7));
    while (digitalRead(BOTAO) == LOW) {}
  }
}
`,
    demo: (t, io) => { const c = t % 4; io.press('BOTAO', c < 0.3); const n = c < 1.5 ? 1 + Math.floor((t * 12) % 6) : 1 + (Math.floor(t / 4) * 5) % 6; io.screen(['DADO', { t: '   ' + n, big: true }]); },
  },
  {
    id: 'led_wifi', name: 'Luz controlada pelo celular', level: 2, time: '30 min', tags: ['Wi-Fi', 'IoT'], boards: ['esp32'],
    summary: 'O ESP32 cria uma página web: abra no celular e acenda ou apague a luz pelo Wi-Fi.',
    learn: 'Servidor web no ESP32 e controle remoto pela rede.',
    blocks: [{ type: 'led', sig: 'LED', color: 'white' }],
    code: (p, b) => `${header('Luz controlada pelo celular', b)}
#include <WiFi.h>
#include <WebServer.h>

const char* REDE  = "NOME_DA_SUA_REDE";
const char* SENHA = "SENHA_DA_REDE";
const int LED = ${p.LED};
WebServer server(80);
bool aceso = false;

String pagina() {
  return String("<html><head><meta name='viewport' content='width=device-width'>") +
    "<style>body{font-family:sans-serif;text-align:center;background:#111;color:#eee}" +
    "a{display:block;margin:24px auto;width:70%;padding:28px;border-radius:16px;font-size:28px;" +
    "text-decoration:none;color:#111;background:" + (aceso ? "#ffd21f" : "#555") + "}</style></head>" +
    "<body><h2>Minha luz</h2><a href='/toggle'>" + (aceso ? "APAGAR" : "ACENDER") + "</a></body></html>";
}

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  WiFi.begin(REDE, SENHA);
  while (WiFi.status() != WL_CONNECTED) { delay(300); Serial.print("."); }
  Serial.print("\\nAbra no celular: http://"); Serial.println(WiFi.localIP());
  server.on("/", []() { server.send(200, "text/html", pagina()); });
  server.on("/toggle", []() {
    aceso = !aceso;
    digitalWrite(LED, aceso);
    server.sendHeader("Location", "/"); server.send(303);
  });
  server.begin();
}

void loop() {
  server.handleClient();
}
`,
    demo: (t, io) => { io.led('LED', t % 6 > 3); io.builtin(t % 1 < 0.1); },
  },
  {
    id: 'clima_wifi', name: 'Termômetro na nuvem de casa', level: 3, time: '40 min', tags: ['Wi-Fi', 'clima'], boards: ['esp32'],
    summary: 'Veja temperatura e umidade de qualquer celular da sua rede, numa página que se atualiza sozinha.',
    learn: 'Servidor web + sensor, página com auto-atualização.',
    blocks: [{ type: 'module', part: 'dht11', conn: { DATA: { sig: 'DHT', role: 'in' }, VCC: 'VL', GND: 'GND' } }],
    libs: () => ['DHT sensor library (Adafruit)', 'Adafruit Unified Sensor'],
    code: (p, b) => `${header('Termômetro na nuvem de casa', b)}
#include <WiFi.h>
#include <WebServer.h>
#include <DHT.h>

const char* REDE  = "NOME_DA_SUA_REDE";
const char* SENHA = "SENHA_DA_REDE";
DHT dht(${p.DHT}, DHT11);
WebServer server(80);

void setup() {
  Serial.begin(115200);
  dht.begin();
  WiFi.begin(REDE, SENHA);
  while (WiFi.status() != WL_CONNECTED) { delay(300); Serial.print("."); }
  Serial.print("\\nAbra: http://"); Serial.println(WiFi.localIP());
  server.on("/", []() {
    float t = dht.readTemperature(), u = dht.readHumidity();
    String h = "<html><head><meta http-equiv='refresh' content='5'><meta name='viewport' content='width=device-width'>";
    h += "<style>body{font-family:sans-serif;background:#0d1117;color:#e6edf3;text-align:center;padding-top:40px}";
    h += "b{font-size:64px;display:block}</style></head><body>";
    h += "<b>" + String(t, 1) + " &deg;C</b><p>Umidade " + String(u, 0) + " %</p></body></html>";
    server.send(200, "text/html", h);
  });
  server.begin();
}

void loop() {
  server.handleClient();
}
`,
    demo: (t, io) => io.builtin(t % 2 < 0.1),
  },
];

PROJECTS.push(...EXTRA_PROJECTS);

export function projectBoards(p) { return p.boards || ['uno', 'nano', 'esp32']; }

export function projectLibs(p, b) {
  return p.libs ? p.libs(b) : [];
}
