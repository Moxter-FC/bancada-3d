// More projects, picked from popular beginner lists (YouTube, Instructables, kit manuals, maker blogs)
// and rewritten for the parts this app models. Same format as projects.js.

const header = (title, b, extra = '') => `// ${title}\n// Placa: ${b.name}${extra ? '\n' + extra : ''}\n`;
const servoInc = (b) => (b.esp ? '#include <ESP32Servo.h>' : '#include <Servo.h>');
const servoLib = (b) => (b.esp ? 'ESP32Servo (Kevin Harrington)' : 'Servo (já vem na IDE)');
const pulse = (t, period = 1) => (Math.floor(t / period) % 2 === 0 ? 1 : 0);

const HC = (trig = 'TRIG', echo = 'ECHO') => ({ type: 'module', part: 'hcsr04', conn: { VCC: 'V5', Trig: { sig: trig, role: 'out' }, Echo: { sig: echo, role: 'in' }, GND: 'GND' } });
const SERVO = (sig = 'SERVO') => ({ type: 'module', part: 'servo', conn: { GND: 'GND', VCC: 'V5', SIG: { sig, role: 'servo' } } });
const LCD = () => ({ type: 'module', part: 'lcd', conn: { GND: 'GND', VCC: 'V5', SDA: { sig: 'SDA', role: 'sda' }, SCL: { sig: 'SCL', role: 'scl' } } });
const OLED = () => ({ type: 'module', part: 'oled', conn: { GND: 'GND', VCC: 'VL', SCL: { sig: 'SCL', role: 'scl' }, SDA: { sig: 'SDA', role: 'sda' } } });
const DHT = () => ({ type: 'module', part: 'dht11', conn: { DATA: { sig: 'DHT', role: 'in' }, VCC: 'VL', GND: 'GND' } });
const PIR = () => ({ type: 'module', part: 'pir', conn: { VCC: 'V5', OUT: { sig: 'PIR', role: 'in' }, GND: 'GND' } });
const RING = () => ({ type: 'module', part: 'ws2812', conn: { DIN: { sig: 'ANEL', role: 'out' }, '5V': 'V5', GND: 'GND' } });
export const ECHO_NOTE = { esp32: ['O ECHO do HC-SR04 sai com 5 V, e o ESP32 aguenta só 3,3 V. Por isso a montagem tem dois resistores (1 kΩ e 2 kΩ) entre o ECHO e o pino: não pule essa parte.'] };
const LCD_LIB = 'LiquidCrystal I2C (Frank de Brabander)';
const LCD_NOTE = 'Se o LCD acender sem texto, gire o trimpot azul atrás dele (contraste) ou troque o endereço 0x27 por 0x3F.';
const DHT_LIBS = ['DHT sensor library (Adafruit)', 'Adafruit Unified Sensor'];
const OLED_LIBS = ['Adafruit SSD1306', 'Adafruit GFX Library'];

const DIST_FN = `float distanciaCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 30000);   // sem eco em 30 ms = nada na frente
  return us ? us / 58.0 : 999;
}`;

export const EXTRA_PROJECTS = [
  // ------------------------------------------------------------------ só LEDs, botões e potenciômetro
  {
    id: 'barra_leds', name: 'Medidor de nível com LEDs', level: 1, time: '20 min', tags: ['LEDs', 'analógico'],
    summary: 'Gire o potenciômetro e uma barra de 5 LEDs sobe e desce, como o volume de um som.',
    learn: 'Ler um valor analógico e transformar em vários LEDs com map() e um laço for.',
    blocks: [{ type: 'pot', sig: 'POT' }, { type: 'led', sig: 'L1', color: 'green' }, { type: 'led', sig: 'L2', color: 'green' }, { type: 'led', sig: 'L3', color: 'yellow' }, { type: 'led', sig: 'L4', color: 'yellow' }, { type: 'led', sig: 'L5', color: 'red' }],
    code: (p, b) => `${header('Medidor de nível com LEDs', b)}
const int POT = ${p.POT};
const int LEDS[] = { ${p.L1}, ${p.L2}, ${p.L3}, ${p.L4}, ${p.L5} };

void setup() {
  for (int i = 0; i < 5; i++) pinMode(LEDS[i], OUTPUT);
}

void loop() {
  int nivel = map(analogRead(POT), 0, ${b.adcMax}, 0, 5);   // 0 a 5 LEDs acesos
  for (int i = 0; i < 5; i++) digitalWrite(LEDS[i], i < nivel);
  delay(20);
}
`,
    demo: (t, io) => { const v = (Math.sin(t * 0.9) + 1) / 2; io.knob('POT', v); const n = Math.round(v * 5); ['L1', 'L2', 'L3', 'L4', 'L5'].forEach((s, i) => io.led(s, i < n)); },
  },
  {
    id: 'sirene', name: 'Sirene de polícia', level: 1, time: '15 min', tags: ['LEDs', 'som'],
    summary: 'Luzes vermelha e azul piscando alternadas e o som de sirene subindo e descendo.',
    learn: 'tone() com frequência variando e duas saídas alternadas.',
    blocks: [{ type: 'led', sig: 'VERMELHO', color: 'red' }, { type: 'led', sig: 'AZUL', color: 'blue' }, { type: 'buzzer', sig: 'BUZZER' }],
    notes: ['Funciona melhor com buzzer passivo (sem adesivo em cima). O ativo só faz um bipe fixo.'],
    code: (p, b) => `${header('Sirene de polícia', b)}
const int VERMELHO = ${p.VERMELHO};
const int AZUL = ${p.AZUL};
const int BUZZER = ${p.BUZZER};

void setup() {
  pinMode(VERMELHO, OUTPUT);
  pinMode(AZUL, OUTPUT);
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  for (int f = 650; f <= 1400; f += 10) {     // sobe
    tone(BUZZER, f);
    digitalWrite(VERMELHO, (f / 150) % 2);
    digitalWrite(AZUL, !((f / 150) % 2));
    delay(6);
  }
  for (int f = 1400; f >= 650; f -= 10) {     // desce
    tone(BUZZER, f);
    digitalWrite(VERMELHO, (f / 150) % 2);
    digitalWrite(AZUL, !((f / 150) % 2));
    delay(6);
  }
}
`,
    demo: (t, io) => { const a = pulse(t, 0.25); io.led('VERMELHO', a); io.led('AZUL', !a); io.buzz('BUZZER', true); },
  },
  {
    id: 'metronomo', name: 'Metrônomo', level: 1, time: '20 min', tags: ['música', 'som'],
    summary: 'Marca o ritmo para quem estuda música: o potenciômetro escolhe de 40 a 200 batidas por minuto.',
    learn: 'Converter BPM em milissegundos e usar millis() sem travar o programa.',
    blocks: [{ type: 'pot', sig: 'POT' }, { type: 'buzzer', sig: 'BUZZER' }, { type: 'led', sig: 'LED', color: 'green' }],
    code: (p, b) => `${header('Metrônomo', b)}
const int POT = ${p.POT};
const int BUZZER = ${p.BUZZER};
const int LED = ${p.LED};
unsigned long ultima = 0;
int batida = 0;

void setup() {
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int bpm = map(analogRead(POT), 0, ${b.adcMax}, 40, 200);
  unsigned long intervalo = 60000UL / bpm;
  if (millis() - ultima >= intervalo) {
    ultima = millis();
    bool forte = (batida % 4 == 0);           // 1ª batida do compasso mais aguda
    tone(BUZZER, forte ? 1800 : 1000, 40);
    digitalWrite(LED, HIGH);
    batida++;
    Serial.print(bpm); Serial.println(" BPM");
  }
  if (millis() - ultima > 60) digitalWrite(LED, LOW);
}
`,
    demo: (t, io) => { io.knob('POT', 0.45); const ph = (t * 1.6) % 1; io.led('LED', ph < 0.15); io.buzz('BUZZER', ph < 0.08); },
  },
  {
    id: 'morse', name: 'Telégrafo Morse', level: 1, time: '15 min', tags: ['comunicação', 'som'],
    summary: 'Aperte o botão para mandar mensagens em código Morse com luz e som, como nos navios antigos.',
    learn: 'Ler um botão e acionar duas saídas ao mesmo tempo.',
    blocks: [{ type: 'button', sig: 'BOTAO', label: 'Chave Morse' }, { type: 'buzzer', sig: 'BUZZER' }, { type: 'led', sig: 'LED', color: 'yellow' }],
    notes: ['Ponto = toque curto, traço = toque longo. SOS é · · · — — — · · ·'],
    code: (p, b) => `${header('Telégrafo Morse', b)}
const int BOTAO = ${p.BOTAO};
const int BUZZER = ${p.BUZZER};
const int LED = ${p.LED};

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) {   // apertado
    tone(BUZZER, 700);
    digitalWrite(LED, HIGH);
  } else {
    noTone(BUZZER);
    digitalWrite(LED, LOW);
  }
}
`,
    demo: (t, io) => {
      const sos = [1, 0, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0];
      const on = !!sos[Math.floor(t * 6) % sos.length]; io.press('BOTAO', on); io.led('LED', on); io.buzz('BUZZER', on);
    },
  },
  {
    id: 'dado_leds', name: 'Dado de LEDs', level: 2, time: '30 min', tags: ['jogo', 'LEDs'],
    summary: 'Sete LEDs arrumados como a face de um dado. Aperte o botão, eles giram e param num número de 1 a 6.',
    learn: 'random(), vetores (arrays) e desenhar padrões com vários LEDs.',
    blocks: [{ type: 'button', sig: 'BOTAO', label: 'Botão rolar' }, ...[1, 2, 3, 4, 5, 6, 7].map((i) => ({ type: 'led', sig: 'P' + i, color: 'red' }))],
    notes: ['Na montagem real, arrume os LEDs no formato de um dado: P1 P2 / P3 P4 P5 (meio = P4) / P6 P7 — 3 colunas e o do meio sozinho no centro.'],
    code: (p, b) => `${header('Dado de LEDs', b)}
// Posições:   P1 . P2
//             P3 P4 P5     (P4 é o ponto do meio)
//             P6 . P7
const int BOTAO = ${p.BOTAO};
const int LEDS[7] = { ${p.P1}, ${p.P2}, ${p.P3}, ${p.P4}, ${p.P5}, ${p.P6}, ${p.P7} };
const byte FACES[7] = {          // bit i = LED i aceso
  0,
  0b0001000,                     // 1: meio
  0b0100010,                     // 2: diagonal  (P2, P6)
  0b0101010,                     // 3: diagonal + meio
  0b1100011,                     // 4: cantos
  0b1101011,                     // 5
  0b1110111,                     // 6: colunas
};

void mostra(int n) {
  for (int i = 0; i < 7; i++) digitalWrite(LEDS[i], (FACES[n] >> i) & 1);
}

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  for (int i = 0; i < 7; i++) pinMode(LEDS[i], OUTPUT);
  randomSeed(analogRead(${b.esp ? '36' : 'A5'}));    // pino solto = semente aleatória
  mostra(1);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) {
    for (int k = 0; k < 15; k++) { mostra(random(1, 7)); delay(40 + k * 12); }   // "rolando"
    mostra(random(1, 7));
    while (digitalRead(BOTAO) == LOW) delay(10);
  }
}
`,
    demo: (t, io) => {
      const faces = [0, 0b0001000, 0b0100010, 0b0101010, 0b1100011, 0b1101011, 0b1110111];
      const c = t % 4; const n = c < 1.2 ? 1 + (Math.floor(t * 12) % 6) : 1 + (Math.floor(t / 4) * 5 % 6);
      io.press('BOTAO', c < 0.2);
      for (let i = 0; i < 7; i++) io.led('P' + (i + 1), (faces[n] >> i) & 1);
    },
  },
  {
    id: 'genius', name: 'Genius: jogo da memória', level: 3, time: '60 min', tags: ['jogo', 'botões', 'som'],
    summary: 'O clássico dos anos 80: o jogo mostra uma sequência de cores e sons, você repete. A cada rodada fica maior.',
    learn: 'Vetores, funções, random() e a lógica completa de um jogo.',
    blocks: [
      { type: 'led', sig: 'LED_VM', color: 'red' }, { type: 'led', sig: 'LED_VD', color: 'green' }, { type: 'led', sig: 'LED_AZ', color: 'blue' }, { type: 'led', sig: 'LED_AM', color: 'yellow' },
      { type: 'button', sig: 'BT_VM', label: 'Botão vermelho' }, { type: 'button', sig: 'BT_VD', label: 'Botão verde' }, { type: 'button', sig: 'BT_AZ', label: 'Botão azul' }, { type: 'button', sig: 'BT_AM', label: 'Botão amarelo' },
      { type: 'buzzer', sig: 'BUZZER' }],
    notes: ['Coloque cada botão logo abaixo do LED da mesma cor: fica muito mais fácil de jogar.'],
    code: (p, b) => `${header('Genius: jogo da memória', b)}
const int LEDS[4]   = { ${p.LED_VM}, ${p.LED_VD}, ${p.LED_AZ}, ${p.LED_AM} };
const int BOTOES[4] = { ${p.BT_VM}, ${p.BT_VD}, ${p.BT_AZ}, ${p.BT_AM} };
const int NOTAS[4]  = { 262, 330, 392, 523 };
const int BUZZER = ${p.BUZZER};
int sequencia[50];
int tamanho = 0;

void toca(int cor, int ms) {
  digitalWrite(LEDS[cor], HIGH);
  tone(BUZZER, NOTAS[cor]);
  delay(ms);
  digitalWrite(LEDS[cor], LOW);
  noTone(BUZZER);
  delay(120);
}

int esperaBotao() {
  unsigned long t0 = millis();
  while (millis() - t0 < 4000) {             // 4 s para responder
    for (int i = 0; i < 4; i++) {
      if (digitalRead(BOTOES[i]) == LOW) {
        toca(i, 250);
        while (digitalRead(BOTOES[i]) == LOW) delay(5);
        return i;
      }
    }
  }
  return -1;                                 // demorou demais
}

void perdeu() {
  for (int f = 400; f > 100; f -= 10) { tone(BUZZER, f); delay(10); }
  noTone(BUZZER);
  for (int k = 0; k < 3; k++) {
    for (int i = 0; i < 4; i++) digitalWrite(LEDS[i], HIGH);
    delay(200);
    for (int i = 0; i < 4; i++) digitalWrite(LEDS[i], LOW);
    delay(200);
  }
  tamanho = 0;
  delay(1000);
}

void setup() {
  for (int i = 0; i < 4; i++) { pinMode(LEDS[i], OUTPUT); pinMode(BOTOES[i], INPUT_PULLUP); }
  pinMode(BUZZER, OUTPUT);
  randomSeed(analogRead(${b.esp ? '36' : 'A5'}));
}

void loop() {
  sequencia[tamanho++] = random(4);                         // nova cor no fim
  for (int i = 0; i < tamanho; i++) toca(sequencia[i], 400); // mostra tudo
  for (int i = 0; i < tamanho; i++) {
    if (esperaBotao() != sequencia[i]) { perdeu(); return; }
  }
  if (tamanho == 50) tamanho = 0;
  delay(700);
}
`,
    demo: (t, io) => {
      const seq = [0, 2, 1, 3, 2]; const L = ['VM', 'VD', 'AZ', 'AM'];
      const c = t % 7; const k = Math.floor(c / 0.6) % 10; const on = (c % 0.6) < 0.4;
      const cor = seq[k % 5]; const mine = k >= 5;
      L.forEach((s, i) => { io.led('LED_' + s, on && i === cor); io.press('BT_' + s, mine && on && i === cor); });
      io.buzz('BUZZER', on);
    },
  },
  {
    id: 'mixer_rgb', name: 'Misturador de cores RGB', level: 2, time: '25 min', tags: ['RGB', 'PWM', 'cores'],
    summary: 'Três potenciômetros, um para cada cor (vermelho, verde, azul). Misture e descubra milhões de cores.',
    learn: 'Como cores são formadas por luz (RGB) e PWM em três canais.',
    blocks: [{ type: 'rgb', sig: 'RGB' }, { type: 'pot', sig: 'POT_R' }, { type: 'pot', sig: 'POT_G' }, { type: 'pot', sig: 'POT_B' }],
    code: (p, b) => `${header('Misturador de cores RGB', b)}
const int R = ${p.RGB_R}, G = ${p.RGB_G}, B = ${p.RGB_B};          // pinos PWM
const int POT_R = ${p.POT_R}, POT_G = ${p.POT_G}, POT_B = ${p.POT_B};

int le(int pino) { return map(analogRead(pino), 0, ${b.adcMax}, 0, 255); }

void setup() {
  pinMode(R, OUTPUT); pinMode(G, OUTPUT); pinMode(B, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int r = le(POT_R), g = le(POT_G), b = le(POT_B);
  analogWrite(R, r); analogWrite(G, g); analogWrite(B, b);
  Serial.print("RGB("); Serial.print(r); Serial.print(", "); Serial.print(g); Serial.print(", "); Serial.print(b); Serial.println(")");
  delay(50);
}
`,
    demo: (t, io) => { const r = (Math.sin(t * 0.7) + 1) / 2, g = (Math.sin(t * 0.5 + 2) + 1) / 2, b = (Math.sin(t * 0.9 + 4) + 1) / 2; io.knob('POT_R', r); io.knob('POT_G', g); io.knob('POT_B', b); io.rgbHue('RGB', (t * 40) % 360); },
  },
  // ------------------------------------------------------------------ luz (LDR)
  {
    id: 'teremim', name: 'Teremim de luz', level: 1, time: '15 min', tags: ['música', 'sensor de luz'],
    summary: 'Um instrumento que se toca sem encostar: mexa a mão em cima do sensor de luz e o som muda de tom.',
    learn: 'Transformar a leitura de um sensor em frequência de som.',
    blocks: [{ type: 'ldr', sig: 'LDR' }, { type: 'buzzer', sig: 'BUZZER' }],
    notes: ['Precisa de buzzer passivo. Ajuste MIN e MAX olhando o Monitor Serial com a mão perto e longe.'],
    code: (p, b) => `${header('Teremim de luz', b)}
const int LDR = ${p.LDR};
const int BUZZER = ${p.BUZZER};
const int MIN = ${Math.round(b.adcMax * 0.15)};   // leitura com a mão cobrindo
const int MAX = ${Math.round(b.adcMax * 0.8)};    // leitura sem a mão

void setup() {
  pinMode(BUZZER, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int luz = analogRead(LDR);
  Serial.println(luz);
  int nota = map(constrain(luz, MIN, MAX), MIN, MAX, 150, 1500);
  tone(BUZZER, nota);
  delay(10);
}
`,
    demo: (t, io) => io.buzz('BUZZER', true),
  },
  {
    id: 'gaveta', name: 'Alarme de gaveta secreta', level: 1, time: '15 min', tags: ['segurança', 'sensor de luz'],
    summary: 'Fica escondido dentro da gaveta. Se alguém abrir e entrar luz, dispara o bipe e o LED vermelho.',
    learn: 'Usar um sensor de luz como detector de abertura.',
    blocks: [{ type: 'ldr', sig: 'LDR' }, { type: 'buzzer', sig: 'BUZZER' }, { type: 'led', sig: 'LED', color: 'red' }],
    code: (p, b) => `${header('Alarme de gaveta secreta', b)}
const int LDR = ${p.LDR};
const int BUZZER = ${p.BUZZER};
const int LED = ${p.LED};
const int LIMITE = ${Math.round(b.adcMax * 0.35)};   // acima disso = gaveta aberta (ajuste no Monitor Serial)

void setup() {
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int luz = analogRead(LDR);
  Serial.println(luz);
  if (luz > LIMITE) {
    tone(BUZZER, 2500, 100);
    digitalWrite(LED, HIGH); delay(150);
    digitalWrite(LED, LOW);  delay(100);
  } else {
    noTone(BUZZER);
    digitalWrite(LED, LOW);
    delay(100);
  }
}
`,
    demo: (t, io) => { const open = t % 7 > 3.5; io.led('LED', open && pulse(t, 0.12)); io.buzz('BUZZER', open && pulse(t, 0.12)); },
  },
  {
    id: 'girassol', name: 'Girassol seguidor de luz', level: 2, time: '40 min', tags: ['servo', 'sensor de luz'],
    summary: 'Dois sensores de luz e um servo: ele vira sozinho para o lado mais claro, como um girassol ou um painel solar.',
    learn: 'Comparar dois sensores e corrigir a posição aos poucos (controle por realimentação).',
    blocks: [SERVO(), { type: 'ldr', sig: 'LDR_E' }, { type: 'ldr', sig: 'LDR_D' }],
    libs: (b) => [servoLib(b)],
    notes: ['Prenda os dois LDRs no braço do servo, um virado um pouco para a esquerda e outro para a direita, com uma divisória de papelão entre eles.', 'Teste com a lanterna do celular.'],
    code: (p, b) => `${header('Girassol seguidor de luz', b)}
${servoInc(b)}

Servo servo;
const int LDR_E = ${p.LDR_E};   // sensor da esquerda
const int LDR_D = ${p.LDR_D};   // sensor da direita
const int FOLGA = ${Math.round(b.adcMax * 0.03)};      // diferença mínima para mexer
int angulo = 90;

void setup() {
  servo.attach(${p.SERVO});
  servo.write(angulo);
}

void loop() {
  int e = analogRead(LDR_E);
  int d = analogRead(LDR_D);
  if (e - d > FOLGA && angulo < 180) angulo++;   // mais luz na esquerda
  if (d - e > FOLGA && angulo > 0)   angulo--;   // mais luz na direita
  servo.write(angulo);
  delay(15);
}
`,
    demo: (t, io) => io.servo('SERVO', 90 + Math.sin(t * 0.35) * 60),
  },
  {
    id: 'luximetro', name: 'Medidor de luz', level: 2, time: '25 min', tags: ['sensor de luz', 'display'],
    summary: 'Mostra no OLED quanta luz tem no ambiente, com número e barra. Bom para achar o melhor lugar para uma planta.',
    learn: 'Desenhar barras e texto num display gráfico.',
    blocks: [{ type: 'ldr', sig: 'LDR' }, OLED()],
    libs: () => OLED_LIBS,
    code: (p, b) => `${header('Medidor de luz', b)}
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 tela(128, 64, &Wire, -1);
const int LDR = ${p.LDR};
// I2C: SDA = ${p.SDA}, SCL = ${p.SCL}

void setup() {
  tela.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  tela.setTextColor(SSD1306_WHITE);
}

void loop() {
  int luz = analogRead(LDR);
  int pct = map(luz, 0, ${b.adcMax}, 0, 100);
  tela.clearDisplay();
  tela.setTextSize(1); tela.setCursor(0, 0); tela.print("LUZ AMBIENTE");
  tela.setTextSize(3); tela.setCursor(0, 18); tela.print(pct); tela.print("%");
  tela.drawRect(0, 52, 128, 10, SSD1306_WHITE);
  tela.fillRect(2, 54, map(pct, 0, 100, 0, 124), 6, SSD1306_WHITE);
  tela.setTextSize(1); tela.setCursor(80, 26);
  tela.print(pct < 20 ? "escuro" : pct < 60 ? "meia luz" : "claro");
  tela.display();
  delay(200);
}
`,
    demo: (t, io) => { const v = Math.round(55 + Math.sin(t * 0.6) * 35); io.screen(['LUZ AMBIENTE', { t: v + '%', big: true }, v < 20 ? 'escuro' : v < 60 ? 'meia luz' : 'claro']); },
  },
  // ------------------------------------------------------------------ ultrassom
  {
    id: 'distancia_leds', name: 'Régua de luz por distância', level: 2, time: '30 min', tags: ['distância', 'LEDs'],
    summary: 'Cinco LEDs acendem conforme você aproxima a mão do sensor: quanto mais perto, mais LEDs.',
    learn: 'Medir distância com ultrassom e mostrar em uma barra de LEDs.',
    blocks: [HC(), { type: 'led', sig: 'L1', color: 'green' }, { type: 'led', sig: 'L2', color: 'green' }, { type: 'led', sig: 'L3', color: 'yellow' }, { type: 'led', sig: 'L4', color: 'yellow' }, { type: 'led', sig: 'L5', color: 'red' }],
    boardNotes: ECHO_NOTE,
    code: (p, b) => `${header('Régua de luz por distância', b)}
const int TRIG = ${p.TRIG};
const int ECHO = ${p.ECHO};
const int LEDS[] = { ${p.L1}, ${p.L2}, ${p.L3}, ${p.L4}, ${p.L5} };

${DIST_FN}

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  for (int i = 0; i < 5; i++) pinMode(LEDS[i], OUTPUT);
}

void loop() {
  float d = distanciaCm();
  int n = 0;
  if (d < 50) n = map(constrain(d, 5, 50), 50, 5, 1, 5);   // 50 cm = 1 LED, 5 cm = 5 LEDs
  for (int i = 0; i < 5; i++) digitalWrite(LEDS[i], i < n);
  delay(60);
}
`,
    demo: (t, io) => { const d = 30 + Math.sin(t * 0.8) * 26; const n = d < 50 ? Math.round(1 + ((50 - Math.max(5, d)) / 45) * 4) : 0; ['L1', 'L2', 'L3', 'L4', 'L5'].forEach((s, i) => io.led(s, i < n)); },
  },
  {
    id: 'lixeira', name: 'Lixeira que abre sozinha', level: 2, time: '40 min', tags: ['servo', 'distância', 'casa'],
    summary: 'Aproxime a mão e a tampa da lixeira abre sozinha. Fecha depois de 3 segundos. Sucesso garantido em vídeo!',
    learn: 'Juntar sensor e atuador: medir distância e mover um servo.',
    blocks: [HC(), SERVO()],
    libs: (b) => [servoLib(b)],
    notes: ['Cole o servo na lateral da lixeira e prenda o braço dele na tampa com um arame ou palito.', 'O HC-SR04 vai na frente da tampa, olhando para fora.'],
    boardNotes: ECHO_NOTE,
    code: (p, b) => `${header('Lixeira que abre sozinha', b)}
${servoInc(b)}

Servo tampa;
const int TRIG = ${p.TRIG};
const int ECHO = ${p.ECHO};
const int FECHADA = 0, ABERTA = 100;      // ângulos: ajuste para sua lixeira

${DIST_FN}

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  tampa.attach(${p.SERVO});
  tampa.write(FECHADA);
}

void loop() {
  if (distanciaCm() < 20) {        // mão a menos de 20 cm
    tampa.write(ABERTA);
    delay(3000);
    tampa.write(FECHADA);
    delay(800);
  }
  delay(80);
}
`,
    demo: (t, io) => { const c = t % 6; io.servo('SERVO', c > 1 && c < 4 ? 100 : 0); },
  },
  {
    id: 'cancela', name: 'Cancela de estacionamento', level: 2, time: '40 min', tags: ['servo', 'distância', 'LEDs'],
    summary: 'Chegou um carrinho na frente do sensor? A cancela sobe, o sinal fica verde e depois volta a fechar.',
    learn: 'Sequência de ações com sensor, servo e LEDs (como num shopping).',
    blocks: [HC(), SERVO(), { type: 'led', sig: 'VERMELHO', color: 'red' }, { type: 'led', sig: 'VERDE', color: 'green' }],
    libs: (b) => [servoLib(b)],
    boardNotes: ECHO_NOTE,
    code: (p, b) => `${header('Cancela de estacionamento', b)}
${servoInc(b)}

Servo cancela;
const int TRIG = ${p.TRIG};
const int ECHO = ${p.ECHO};
const int VERMELHO = ${p.VERMELHO};
const int VERDE = ${p.VERDE};

${DIST_FN}

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  pinMode(VERMELHO, OUTPUT); pinMode(VERDE, OUTPUT);
  cancela.attach(${p.SERVO});
  cancela.write(0);                 // abaixada
  digitalWrite(VERMELHO, HIGH);
}

void loop() {
  if (distanciaCm() < 10) {         // carro na frente
    delay(500);
    for (int a = 0; a <= 90; a += 2) { cancela.write(a); delay(15); }   // sobe devagar
    digitalWrite(VERMELHO, LOW); digitalWrite(VERDE, HIGH);
    delay(4000);
    digitalWrite(VERDE, LOW); digitalWrite(VERMELHO, HIGH);
    for (int a = 90; a >= 0; a -= 2) { cancela.write(a); delay(15); }   // desce
  }
  delay(100);
}
`,
    demo: (t, io) => { const c = t % 8; const up = c > 1 && c < 6; io.servo('SERVO', up ? 90 * Math.min(1, (c - 1) * 2, (6 - c) * 2) : 0); io.led('VERDE', c > 1.5 && c < 5.5); io.led('VERMELHO', !(c > 1.5 && c < 5.5)); },
  },
  {
    id: 'contador_pessoas', name: 'Contador de pessoas', level: 2, time: '35 min', tags: ['distância', 'LCD'],
    summary: 'Coloque na porta: cada vez que alguém passa na frente do sensor, o número no LCD aumenta.',
    learn: 'Detectar um evento (borda) e não contar a mesma pessoa duas vezes.',
    blocks: [HC(), LCD()],
    libs: () => [LCD_LIB],
    notes: [LCD_NOTE],
    boardNotes: ECHO_NOTE,
    code: (p, b) => `${header('Contador de pessoas', b)}
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const int TRIG = ${p.TRIG};
const int ECHO = ${p.ECHO};
const float PORTA = 60;          // menos que isso = alguém passando (cm)
long total = 0;
bool passando = false;

${DIST_FN}

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  lcd.init(); lcd.backlight();
  lcd.print("Contador");
}

void loop() {
  float d = distanciaCm();
  if (!passando && d < PORTA) { passando = true; total++; }   // entrou na frente
  if (passando && d > PORTA + 10) passando = false;           // saiu da frente
  lcd.setCursor(0, 1);
  lcd.print("Pessoas: "); lcd.print(total); lcd.print("    ");
  delay(50);
}
`,
    demo: (t, io) => io.lcd('Contador', `Pessoas: ${Math.floor(t / 2.5) + 12}`),
  },
  {
    id: 'anel_distancia', name: 'Anel de proximidade', level: 2, time: '30 min', tags: ['NeoPixel', 'distância'],
    summary: 'O anel de LEDs vai enchendo e mudando de verde para vermelho conforme algo se aproxima.',
    learn: 'Juntar sensor de distância com LEDs endereçáveis e cores HSV.',
    blocks: [HC(), RING()],
    libs: () => ['Adafruit NeoPixel'],
    boardNotes: ECHO_NOTE,
    code: (p, b) => `${header('Anel de proximidade', b)}
#include <Adafruit_NeoPixel.h>

const int TRIG = ${p.TRIG};
const int ECHO = ${p.ECHO};
Adafruit_NeoPixel anel(12, ${p.ANEL}, NEO_GRB + NEO_KHZ800);

${DIST_FN}

void setup() {
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  anel.begin();
  anel.setBrightness(50);
}

void loop() {
  float d = constrain(distanciaCm(), 5, 60);
  int acesos = map(d, 60, 5, 0, 12);
  uint16_t cor = map(d, 60, 5, 21000, 0);      // verde (longe) -> vermelho (perto)
  for (int i = 0; i < 12; i++) anel.setPixelColor(i, i < acesos ? anel.ColorHSV(cor) : 0);
  anel.show();
  delay(50);
}
`,
    demo: (t, io) => { const d = 32 + Math.sin(t * 0.7) * 27; const n = Math.round(((60 - d) / 55) * 12); const h = (d / 60) * 115; io.pixels((i) => ({ h, v: i < n ? 1 : 0 })); },
  },
  // ------------------------------------------------------------------ presença (PIR)
  {
    id: 'robo_tchau', name: 'Robô que dá tchau', level: 1, time: '20 min', tags: ['servo', 'presença'],
    summary: 'Passou alguém na frente? O bracinho do servo acena dando oi. Faça um bonequinho de papelão em volta!',
    learn: 'Sensor de presença acionando movimento.',
    blocks: [PIR(), SERVO()],
    libs: (b) => [servoLib(b)],
    notes: ['O PIR leva uns 30 segundos para estabilizar depois de ligado.'],
    code: (p, b) => `${header('Robô que dá tchau', b)}
${servoInc(b)}

Servo braco;
const int PIR = ${p.PIR};

void acenar() {
  for (int k = 0; k < 4; k++) {
    braco.write(130); delay(250);
    braco.write(50);  delay(250);
  }
  braco.write(90);
}

void setup() {
  pinMode(PIR, INPUT);
  braco.attach(${p.SERVO});
  braco.write(90);
  delay(30000);                  // aquecimento do PIR
}

void loop() {
  if (digitalRead(PIR) == HIGH) {
    acenar();
    delay(3000);
  }
}
`,
    demo: (t, io) => { const c = t % 6; io.servo('SERVO', c < 2 ? (pulse(c, 0.25) ? 130 : 50) : 90); },
  },
  {
    id: 'luz_corredor', name: 'Luz de corredor inteligente', level: 1, time: '25 min', tags: ['presença', 'sensor de luz', 'casa'],
    summary: 'Acende só quando está escuro E tem alguém passando. De dia ou sem ninguém, fica apagada.',
    learn: 'Condições com E lógico (&&) juntando dois sensores.',
    blocks: [PIR(), { type: 'ldr', sig: 'LDR' }, { type: 'led', sig: 'LED', color: 'white' }],
    code: (p, b) => `${header('Luz de corredor inteligente', b)}
const int PIR = ${p.PIR};
const int LDR = ${p.LDR};
const int LED = ${p.LED};
const int ESCURO = ${Math.round(b.adcMax * 0.3)};      // ajuste no Monitor Serial
const unsigned long TEMPO = 15000;                       // fica acesa 15 s
unsigned long acendeu = 0;

void setup() {
  pinMode(PIR, INPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int luz = analogRead(LDR);
  bool escuro = luz < ESCURO;
  if (escuro && digitalRead(PIR) == HIGH) acendeu = millis();
  digitalWrite(LED, acendeu && millis() - acendeu < TEMPO);
  Serial.println(luz);
  delay(100);
}
`,
    demo: (t, io) => io.led('LED', t % 9 > 3 && t % 9 < 8),
  },
  {
    id: 'luz_presenca', name: 'Lâmpada com sensor de presença', level: 2, time: '30 min', tags: ['presença', 'relé', 'casa'],
    summary: 'Liga uma lâmpada (ou fita de LED) por um relé quando detecta alguém, e desliga sozinha depois de um tempo.',
    learn: 'Acionar cargas maiores com relé e temporizar com millis().',
    blocks: [PIR(), { type: 'module', part: 'relay', conn: { IN: { sig: 'RELE', role: 'out' }, VCC: 'V5', GND: 'GND' } }],
    notes: ['PERIGO: o lado do relé (COM/NA/NF) pode chavear 127/220 V. Teste primeiro com uma fita de LED 12 V e só ligue na tomada se souber o que está fazendo.'],
    code: (p, b) => `${header('Lâmpada com sensor de presença', b)}
const int PIR = ${p.PIR};
const int RELE = ${p.RELE};
const unsigned long TEMPO = 60000;   // 1 minuto acesa depois do último movimento
unsigned long ultimo = 0;

void setup() {
  pinMode(PIR, INPUT);
  pinMode(RELE, OUTPUT);
  digitalWrite(RELE, LOW);
}

void loop() {
  if (digitalRead(PIR) == HIGH) ultimo = millis();
  bool liga = ultimo && (millis() - ultimo < TEMPO);
  digitalWrite(RELE, liga);          // alguns módulos ligam com LOW: inverta se precisar
  delay(50);
}
`,
    demo: (t, io) => io.relay(t % 10 > 3),
  },
  // ------------------------------------------------------------------ displays
  {
    id: 'placar', name: 'Placar de jogo', level: 2, time: '30 min', tags: ['jogo', 'LCD', 'botões'],
    summary: 'Placar para futebol de botão, pebolim ou ping-pong: um botão para cada time e bipe a cada ponto.',
    learn: 'Contadores, LCD e evitar contagem dupla (debounce).',
    blocks: [{ type: 'button', sig: 'TIME_A', label: 'Botão time A' }, { type: 'button', sig: 'TIME_B', label: 'Botão time B' }, { type: 'buzzer', sig: 'BUZZER' }, LCD()],
    libs: () => [LCD_LIB],
    notes: [LCD_NOTE, 'Segure os dois botões juntos para zerar o placar.'],
    code: (p, b) => `${header('Placar de jogo', b)}
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const int TIME_A = ${p.TIME_A};
const int TIME_B = ${p.TIME_B};
const int BUZZER = ${p.BUZZER};
int a = 0, b = 0;

void mostra() {
  lcd.clear();
  lcd.setCursor(0, 0); lcd.print(" TIME A  TIME B");
  lcd.setCursor(3, 1); lcd.print(a);
  lcd.setCursor(11, 1); lcd.print(b);
}

void setup() {
  pinMode(TIME_A, INPUT_PULLUP);
  pinMode(TIME_B, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
  lcd.init(); lcd.backlight();
  mostra();
}

void loop() {
  bool pa = digitalRead(TIME_A) == LOW, pb = digitalRead(TIME_B) == LOW;
  if (pa && pb) { a = b = 0; tone(BUZZER, 400, 400); mostra(); delay(800); return; }
  if (pa) { a++; tone(BUZZER, 1500, 120); mostra(); while (digitalRead(TIME_A) == LOW) delay(10); }
  if (pb) { b++; tone(BUZZER, 1100, 120); mostra(); while (digitalRead(TIME_B) == LOW) delay(10); }
  delay(20);
}
`,
    demo: (t, io) => { const c = t % 3; io.press('TIME_A', c < 0.25 && Math.floor(t / 3) % 2 === 0); io.press('TIME_B', c < 0.25 && Math.floor(t / 3) % 2 === 1); io.buzz('BUZZER', c < 0.2); io.lcd(' TIME A  TIME B', `   ${Math.ceil(t / 6)}       ${Math.floor(t / 6)}`); },
  },
  {
    id: 'timer_cozinha', name: 'Timer de cozinha', level: 2, time: '35 min', tags: ['LCD', 'casa', 'som'],
    summary: 'Gire o potenciômetro para escolher de 1 a 60 minutos, aperte o botão e ele avisa quando acabar.',
    learn: 'Contagem regressiva com millis() e formatar minutos:segundos.',
    blocks: [{ type: 'pot', sig: 'POT' }, { type: 'button', sig: 'BOTAO', label: 'Botão iniciar' }, { type: 'buzzer', sig: 'BUZZER' }, LCD()],
    libs: () => [LCD_LIB],
    notes: [LCD_NOTE],
    code: (p, b) => `${header('Timer de cozinha', b)}
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const int POT = ${p.POT};
const int BOTAO = ${p.BOTAO};
const int BUZZER = ${p.BUZZER};
bool rodando = false;
unsigned long fim = 0;

void tempo(long s) {
  lcd.setCursor(4, 1);
  if (s / 60 < 10) lcd.print('0');
  lcd.print(s / 60); lcd.print(':');
  if (s % 60 < 10) lcd.print('0');
  lcd.print(s % 60); lcd.print("   ");
}

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
  lcd.init(); lcd.backlight();
}

void loop() {
  if (!rodando) {
    int minutos = map(analogRead(POT), 0, ${b.adcMax}, 1, 60);
    lcd.setCursor(0, 0); lcd.print("Escolha o tempo ");
    tempo(minutos * 60L);
    if (digitalRead(BOTAO) == LOW) {
      rodando = true;
      fim = millis() + minutos * 60000UL;
      lcd.setCursor(0, 0); lcd.print("Contando...     ");
      delay(300);
    }
  } else {
    long resta = (long)(fim - millis()) / 1000;
    if (resta <= 0) {
      lcd.setCursor(0, 0); lcd.print("ACABOU!         ");
      tempo(0);
      for (int k = 0; k < 3; k++) { tone(BUZZER, 2000, 200); delay(300); }
      if (digitalRead(BOTAO) == LOW) { rodando = false; noTone(BUZZER); delay(400); }
      delay(400);
    } else {
      tempo(resta);
      if (digitalRead(BOTAO) == LOW) { rodando = false; delay(400); }   // cancela
    }
  }
  delay(50);
}
`,
    demo: (t, io) => { const s = Math.max(0, 300 - Math.floor(t * 12)); const mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0'); io.knob('POT', 0.08); io.lcd(s ? 'Contando...' : 'ACABOU!', `    ${mm}:${ss}`); io.buzz('BUZZER', !s && pulse(t, 0.3)); },
  },
  {
    id: 'rgb_temp', name: 'Luz que mostra a temperatura', level: 2, time: '30 min', tags: ['clima', 'RGB'],
    summary: 'O LED RGB fica azul quando está frio, verde quando está agradável e vermelho quando está quente.',
    learn: 'Ler o DHT11 e transformar um número em cor.',
    blocks: [DHT(), { type: 'rgb', sig: 'RGB' }],
    libs: () => DHT_LIBS,
    code: (p, b) => `${header('Luz que mostra a temperatura', b)}
#include <DHT.h>

DHT dht(${p.DHT}, DHT11);
const int R = ${p.RGB_R}, G = ${p.RGB_G}, B = ${p.RGB_B};

void cor(int r, int g, int b) { analogWrite(R, r); analogWrite(G, g); analogWrite(B, b); }

void setup() {
  pinMode(R, OUTPUT); pinMode(G, OUTPUT); pinMode(B, OUTPUT);
  dht.begin();
  Serial.begin(115200);
}

void loop() {
  float t = dht.readTemperature();
  if (isnan(t)) return;
  Serial.println(t);
  // 18 °C ou menos = azul · 24 °C = verde · 30 °C ou mais = vermelho
  float k = constrain((t - 18) / 12.0, 0, 1);
  if (k < 0.5) cor(0, k * 2 * 255, (1 - k * 2) * 255);
  else         cor((k - 0.5) * 2 * 255, (1 - (k - 0.5) * 2) * 255, 0);
  delay(2000);
}
`,
    demo: (t, io) => io.rgbHue('RGB', 240 - ((Math.sin(t * 0.4) + 1) / 2) * 240),
  },
  {
    id: 'ampulheta', name: 'Ampulheta de LEDs', level: 2, time: '25 min', tags: ['NeoPixel', 'tempo'],
    summary: 'Uma ampulheta de 1 minuto no anel de LEDs: as luzes vão apagando uma a uma. Ótima para escovar os dentes!',
    learn: 'Dividir um tempo em partes e animar LEDs endereçáveis.',
    blocks: [RING(), { type: 'button', sig: 'BOTAO', label: 'Botão iniciar' }],
    libs: () => ['Adafruit NeoPixel'],
    code: (p, b) => `${header('Ampulheta de LEDs', b)}
#include <Adafruit_NeoPixel.h>

Adafruit_NeoPixel anel(12, ${p.ANEL}, NEO_GRB + NEO_KHZ800);
const int BOTAO = ${p.BOTAO};
const unsigned long DURACAO = 60000;    // 1 minuto (mude à vontade)
unsigned long inicio = 0;
bool rodando = false;

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  anel.begin();
  anel.setBrightness(50);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) { inicio = millis(); rodando = true; delay(300); }
  anel.clear();
  if (rodando) {
    unsigned long passou = millis() - inicio;
    if (passou >= DURACAO) {
      rodando = false;
      for (int k = 0; k < 6; k++) { anel.fill(k % 2 ? 0 : anel.Color(0, 255, 0)); anel.show(); delay(250); }
    } else {
      int restam = 12 - passou * 12 / DURACAO;
      for (int i = 0; i < restam; i++) anel.setPixelColor(i, anel.Color(255, 140, 0));
    }
  }
  anel.show();
  delay(30);
}
`,
    demo: (t, io) => { const c = t % 13; const n = Math.max(0, 12 - Math.floor(c)); io.press('BOTAO', c < 0.3); io.pixels((i) => (c > 12 ? { h: 120, v: pulse(t, 0.25) } : { h: 33, v: i < n ? 1 : 0 })); },
  },
  // ------------------------------------------------------------------ jardim / casa / pets
  {
    id: 'alarme_agua', name: 'Alarme de vazamento de água', level: 1, time: '15 min', tags: ['casa', 'sensor', 'som'],
    summary: 'Deixe o sensor no chão perto da máquina de lavar ou do filtro. Se molhar, apita e acende o LED.',
    learn: 'Usar o sensor de umidade como detector de água.',
    blocks: [{ type: 'module', part: 'soil', conn: { GND: 'GND', VCC: 'VL', AOUT: { sig: 'SENSOR', role: 'ain' } } }, { type: 'buzzer', sig: 'BUZZER' }, { type: 'led', sig: 'LED', color: 'blue' }],
    notes: ['O sensor capacitivo dá um número MENOR quando está molhado. Veja no Monitor Serial o valor seco e o molhado e ajuste MOLHADO.'],
    code: (p, b) => `${header('Alarme de vazamento de água', b)}
const int SENSOR = ${p.SENSOR};
const int BUZZER = ${p.BUZZER};
const int LED = ${p.LED};
const int MOLHADO = ${Math.round(b.adcMax * 0.5)};   // abaixo disso = água!

void setup() {
  pinMode(BUZZER, OUTPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int v = analogRead(SENSOR);
  Serial.println(v);
  if (v < MOLHADO) {
    digitalWrite(LED, HIGH); tone(BUZZER, 3000); delay(200);
    digitalWrite(LED, LOW);  noTone(BUZZER);     delay(200);
  } else {
    delay(500);
  }
}
`,
    demo: (t, io) => { const wet = t % 8 > 4; io.led('LED', wet && pulse(t, 0.2)); io.buzz('BUZZER', wet && pulse(t, 0.2)); },
  },
  {
    id: 'alimentador', name: 'Alimentador de pet', level: 2, time: '45 min', tags: ['servo', 'casa', 'pets'],
    summary: 'Um servo abre a portinha do pote de ração por um instante: na hora programada ou quando você aperta o botão.',
    learn: 'Agendar tarefas com millis() e controlar um servo com precisão.',
    blocks: [SERVO(), { type: 'button', sig: 'BOTAO', label: 'Botão servir agora' }, { type: 'led', sig: 'LED', color: 'green' }],
    libs: (b) => [servoLib(b)],
    notes: ['Monte o servo embaixo de um funil ou garrafa PET com ração, com uma "portinha" de papelão presa no braço.', 'O relógio do Arduino zera quando ele desliga. Para horários exatos, o próximo passo é um módulo RTC DS3231.'],
    code: (p, b) => `${header('Alimentador de pet', b)}
${servoInc(b)}

Servo porta;
const int BOTAO = ${p.BOTAO};
const int LED = ${p.LED};
const unsigned long INTERVALO = 8UL * 60 * 60 * 1000;   // a cada 8 horas
const int PORCAO_MS = 600;                               // tempo aberta = tamanho da porção
unsigned long ultima = 0;

void servir() {
  digitalWrite(LED, HIGH);
  porta.write(80);       // abre
  delay(PORCAO_MS);
  porta.write(0);        // fecha
  digitalWrite(LED, LOW);
  ultima = millis();
}

void setup() {
  pinMode(BOTAO, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  porta.attach(${p.SERVO});
  porta.write(0);
}

void loop() {
  if (digitalRead(BOTAO) == LOW) { servir(); delay(1000); }
  if (millis() - ultima >= INTERVALO) servir();
}
`,
    demo: (t, io) => { const c = t % 5; const on = c > 1 && c < 1.8; io.press('BOTAO', c > 0.8 && c < 1.1); io.servo('SERVO', on ? 80 : 0); io.led('LED', on); },
  },
  {
    id: 'ventilador_auto', name: 'Ventilador automático', level: 3, time: '50 min', tags: ['motor', 'clima', 'PWM'],
    summary: 'O ventilador gira mais rápido conforme a temperatura sobe. Desliga sozinho quando esfria.',
    learn: 'Controle proporcional: velocidade do motor de acordo com um sensor.',
    blocks: [DHT(), { type: 'motor', sig: 'MOTOR' }],
    libs: () => DHT_LIBS,
    code: (p, b) => `${header('Ventilador automático', b)}
#include <DHT.h>

DHT dht(${p.DHT}, DHT11);
const int ENA = ${p.MOTOR_EN};   // PWM: tire o jumper do ENA
const int IN1 = ${p.MOTOR_A};
const int IN2 = ${p.MOTOR_B};
const float MIN_T = 25.0;        // abaixo disso: parado
const float MAX_T = 32.0;        // acima disso: velocidade máxima

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW);
  dht.begin();
  Serial.begin(115200);
}

void loop() {
  float t = dht.readTemperature();
  if (isnan(t)) return;
  int v = 0;
  if (t > MIN_T) v = map(constrain(t * 10, MIN_T * 10, MAX_T * 10), MIN_T * 10, MAX_T * 10, 90, 255);
  analogWrite(ENA, v);
  Serial.print(t); Serial.print(" C -> velocidade "); Serial.println(v);
  delay(2000);
}
`,
    demo: (t, io) => io.motor(Math.max(0, Math.sin(t * 0.3))),
  },
  // ------------------------------------------------------------------ ESP32 Wi-Fi
  {
    id: 'portao_wifi', name: 'Portão pelo celular', level: 2, time: '35 min', tags: ['Wi-Fi', 'servo', 'IoT'], boards: ['esp32'],
    summary: 'Uma página no celular com os botões ABRIR e FECHAR que movem o servo, como o portão de uma maquete.',
    learn: 'Servidor web no ESP32 controlando um servo.',
    blocks: [SERVO(), { type: 'led', sig: 'LED', color: 'green' }],
    libs: (b) => [servoLib(b)],
    code: (p, b) => `${header('Portão pelo celular', b)}
#include <WiFi.h>
#include <WebServer.h>
#include <ESP32Servo.h>

const char* REDE  = "NOME_DA_SUA_REDE";
const char* SENHA = "SENHA_DA_REDE";
const int LED = ${p.LED};
Servo portao;
WebServer server(80);
bool aberto = false;

String pagina() {
  return String("<html><head><meta name='viewport' content='width=device-width'>") +
    "<style>body{font-family:sans-serif;text-align:center;background:#111;color:#eee}" +
    "a{display:block;margin:20px auto;width:70%;padding:26px;border-radius:16px;font-size:26px;" +
    "text-decoration:none;color:#111;background:#35d0b5}</style></head><body>" +
    "<h2>Portão: " + (aberto ? "ABERTO" : "FECHADO") + "</h2>" +
    "<a href='/abrir'>ABRIR</a><a href='/fechar' style='background:#ff6b6b'>FECHAR</a></body></html>";
}

void move(bool abrir) {
  aberto = abrir;
  portao.write(abrir ? 90 : 0);
  digitalWrite(LED, abrir);
  server.sendHeader("Location", "/"); server.send(303);
}

void setup() {
  pinMode(LED, OUTPUT);
  portao.attach(${p.SERVO});
  portao.write(0);
  Serial.begin(115200);
  WiFi.begin(REDE, SENHA);
  while (WiFi.status() != WL_CONNECTED) { delay(300); Serial.print("."); }
  Serial.print("\\nAbra no celular: http://"); Serial.println(WiFi.localIP());
  server.on("/", []() { server.send(200, "text/html", pagina()); });
  server.on("/abrir", []() { move(true); });
  server.on("/fechar", []() { move(false); });
  server.begin();
}

void loop() {
  server.handleClient();
}
`,
    demo: (t, io) => { const open = t % 8 > 4; io.servo('SERVO', open ? 90 : 0); io.led('LED', open); io.builtin(t % 1 < 0.1); },
  },
  {
    id: 'alarme_wifi', name: 'Alarme que avisa no celular', level: 3, time: '45 min', tags: ['Wi-Fi', 'presença', 'segurança'], boards: ['esp32'],
    summary: 'Detectou movimento: apita e registra numa página no celular quantas vezes e há quanto tempo foi.',
    learn: 'Página web que se atualiza sozinha e eventos de sensor no ESP32.',
    blocks: [PIR(), { type: 'buzzer', sig: 'BUZZER' }],
    notes: ['O PIR leva uns 30 segundos para estabilizar depois de ligado.', 'Na página, o botão ARMAR/DESARMAR liga e desliga o bipe.'],
    code: (p, b) => `${header('Alarme que avisa no celular', b)}
#include <WiFi.h>
#include <WebServer.h>

const char* REDE  = "NOME_DA_SUA_REDE";
const char* SENHA = "SENHA_DA_REDE";
const int PIR = ${p.PIR};
const int BUZZER = ${p.BUZZER};
WebServer server(80);
bool armado = true;
int deteccoes = 0;
unsigned long ultima = 0;
bool antes = false;

String pagina() {
  String quando = deteccoes ? String((millis() - ultima) / 1000) + " s atrás" : "nunca";
  return String("<html><head><meta name='viewport' content='width=device-width'><meta http-equiv='refresh' content='3'>") +
    "<style>body{font-family:sans-serif;text-align:center;background:#111;color:#eee}" +
    "b{font-size:48px;display:block;margin:10px}a{display:inline-block;padding:18px 30px;border-radius:14px;" +
    "background:#35d0b5;color:#111;text-decoration:none;font-size:22px}</style></head><body>" +
    "<h2>Alarme " + (armado ? "ARMADO" : "desarmado") + "</h2>" +
    "<b>" + deteccoes + "</b>movimentos<p>Último: " + quando + "</p>" +
    "<a href='/armar'>" + (armado ? "DESARMAR" : "ARMAR") + "</a></body></html>";
}

void setup() {
  pinMode(PIR, INPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(115200);
  WiFi.begin(REDE, SENHA);
  while (WiFi.status() != WL_CONNECTED) { delay(300); Serial.print("."); }
  Serial.print("\\nAbra no celular: http://"); Serial.println(WiFi.localIP());
  server.on("/", []() { server.send(200, "text/html", pagina()); });
  server.on("/armar", []() { armado = !armado; server.sendHeader("Location", "/"); server.send(303); });
  server.begin();
}

void loop() {
  server.handleClient();
  bool agora = digitalRead(PIR) == HIGH;
  if (agora && !antes) {                 // começou um movimento
    deteccoes++;
    ultima = millis();
    if (armado) tone(BUZZER, 2200, 800);
  }
  antes = agora;
}
`,
    demo: (t, io) => { const on = t % 7 > 4; io.buzz('BUZZER', on && t % 7 < 4.8); io.builtin(t % 1 < 0.1); },
  },
];
