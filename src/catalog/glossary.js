// Beginner glossary: each term explained in one line, plus a helper that marks the terms inside a text.
// Pure (testable in Node). `match` lists the spellings found in the step-by-step texts.
export const GLOSSARY = [
  { term: 'GND', match: ['GND', 'terra'], def: 'O "negativo" do circuito (0 V). Todo circuito precisa voltar para o GND, e o GND de todas as partes tem que estar ligado junto.' },
  { term: '5V', match: ['5V', '5 V'], def: 'A saída de 5 volts da placa, vinda do USB. Alimenta sensores e módulos. Nunca ligue direto no GND (curto-circuito).' },
  { term: '3V3', match: ['3V3', '3,3 V'], def: 'A saída de 3,3 volts. No ESP32 é a tensão dos pinos: ele não aguenta 5 V num pino.' },
  { term: 'VIN', match: ['VIN'], def: 'Pino ligado à entrada de energia. No ESP32 com USB, o VIN dá 5 V: é de onde vêm os 5 V dos módulos.' },
  { term: 'Pino digital', match: ['saída digital', 'pino digital', 'digital'], def: 'Um pino que só entende dois estados: ligado (HIGH, 5 V ou 3,3 V) ou desligado (LOW, 0 V).' },
  { term: 'Entrada analógica', match: ['entrada analógica', 'analógica', 'analogRead'], def: 'Pino que mede uma tensão entre 0 e o máximo e devolve um número (0 a 1023 no Arduino, 0 a 4095 no ESP32).' },
  { term: 'PWM', match: ['PWM'], def: 'Liga e desliga o pino muito rápido. Assim dá para controlar brilho de LED, velocidade de motor e cores.' },
  { term: 'Protoboard', match: ['protoboard'], def: 'Placa com furos para montar circuitos sem solda. Os 5 furos de cada coluna (a–e e f–j) são ligados entre si por dentro.' },
  { term: 'Trilho', match: ['trilhos', 'trilho'], def: 'As linhas compridas nas bordas da protoboard (+ vermelho e − azul). Servem para distribuir a alimentação.' },
  { term: 'Canal central', match: ['canal central', 'canal'], def: 'O sulco no meio da protoboard. Ele separa as duas metades: um lado não está ligado ao outro.' },
  { term: 'Jumper', match: ['jumpers', 'jumper'], def: 'Fio com pontas prontas para encaixar. Macho-macho na protoboard, fêmea-macho para pinos de módulos.' },
  { term: 'Resistor', match: ['resistores', 'resistor'], def: 'Limita a corrente. Sem ele um LED queima. As faixas coloridas dizem o valor (ex.: vermelho, vermelho, marrom = 220 Ω).' },
  { term: 'Ω (ohm)', match: ['Ω', 'kΩ'], def: 'Unidade de resistência. 1 kΩ = 1000 Ω. Quanto maior o valor, menos corrente passa.' },
  { term: 'Ânodo e cátodo', match: ['ânodo', 'cátodo', 'perna longa', 'perna curta'], def: 'As pernas do LED: o ânodo (+, perna comprida) vai para o lado do pino; o cátodo (−, perna curta, lado chato) vai para o GND.' },
  { term: 'Divisor de tensão', match: ['divisor'], def: 'Dois resistores em fila que reduzem uma tensão. Usado para ler sensores (LDR) ou baixar 5 V para 3,3 V.' },
  { term: 'Pull-up', match: ['pull-up', 'INPUT_PULLUP'], def: 'Resistor (às vezes dentro da placa) que deixa o pino em HIGH quando nada está ligado. Com ele o botão lê LOW quando apertado.' },
  { term: 'I2C', match: ['I2C'], def: 'Jeito de conversar com telas e sensores usando só 2 fios de sinal: SDA (dados) e SCL (relógio).' },
  { term: 'SDA e SCL', match: ['SDA', 'SCL'], def: 'Os 2 fios do I2C. No Uno/Nano ficam no A4 (SDA) e A5 (SCL); no ESP32, no 21 (SDA) e 22 (SCL).' },
  { term: 'GPIO', match: ['GPIO'], def: '"Pino de uso geral": o nome dos pinos do ESP32. O número do GPIO é o que vai no código.' },
  { term: 'Sketch', match: ['sketch', '.ino'], def: 'O nome do programa no Arduino. Tem sempre setup() (roda uma vez) e loop() (repete para sempre).' },
  { term: 'Biblioteca', match: ['bibliotecas', 'biblioteca'], def: 'Código pronto para usar uma peça (tela, sensor). Instale em Ferramentas → Gerenciar Bibliotecas na Arduino IDE.' },
  { term: 'Monitor Serial', match: ['Monitor Serial', 'Serial'], def: 'Janela da Arduino IDE (ícone de lupa) que mostra o que a placa escreve com Serial.print. Ótimo para descobrir erros.' },
  { term: 'Carregar (upload)', match: ['Carregar', 'upload'], def: 'O botão de seta na Arduino IDE: compila o código e envia para a placa pelo cabo USB.' },
  { term: 'Arduino IDE', match: ['Arduino IDE'], def: 'Programa gratuito onde você escreve o código e envia para a placa. Baixe em arduino.cc/en/software.' },
  { term: 'Curto-circuito', match: ['curto-circuito', 'curto'], def: 'Quando o + encosta direto no GND sem nada no meio. Esquenta e pode queimar a placa ou a porta USB.' },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// one regex over all spellings, longest first so "entrada analógica" wins over "analógica"
const SPELL = GLOSSARY.flatMap((g, i) => g.match.map((m) => ({ m, i }))).sort((a, b) => b.m.length - a.m.length);
const WORD = 'A-Za-zÀ-ÿ0-9_';
const RE = new RegExp(`(?<![${WORD}])(${SPELL.map((s) => reEsc(esc(s.m))).join('|')})(?![${WORD}])`, 'gi');
const lookup = new Map(SPELL.map((s) => [esc(s.m).toLowerCase(), s.i]));

// Takes ALREADY-ESCAPED html text (no tags) and wraps the first occurrence of each glossary term
// in <span class="gl" data-g="i" tabindex="0">. `seen` (Set) lets several texts share "first occurrence".
export function markTerms(escaped, seen = new Set()) {
  return escaped.replace(RE, (hit) => {
    const i = lookup.get(hit.toLowerCase());
    if (i === undefined || seen.has(i)) return hit;
    seen.add(i);
    return `<span class="gl" data-g="${i}" tabindex="0" role="button">${hit}</span>`;
  });
}
