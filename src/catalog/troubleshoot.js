// "Não funcionou?" — likely mistakes for a project, built from its blocks, board and code. Pure (testable in Node).
// Each item: { sym: symptom the person sees, fix: [things to check, most likely first], part?: layout part id to highlight }

const ITEMS = {
  led: (p) => ({ sym: `${p.label || 'O LED'} não acende`, fix: [
    'A perna mais comprida (+, ânodo) vai para o lado do pino do Arduino; a curta (−) para o GND. Invertido ele não queima, só não acende: vire o LED.',
    'Confira se o resistor está na mesma fileira de 5 furos que a perna do LED.',
    'Teste o LED direto: troque o pino no código para o LED da placa (13 no Uno/Nano, 2 no ESP32).',
  ] }),
  ledNoRes: () => ({ sym: 'O LED acendeu forte e apagou de vez (queimou)', fix: [
    'Faltou o resistor (220 Ω a 1 kΩ). Sem ele passa corrente demais e o LED — ou até o pino da placa — queima.',
  ] }),
  rgb: (p) => ({ sym: 'O LED RGB mostra as cores trocadas ou fica sempre branco', fix: [
    'A perna mais comprida é o comum. A ordem costuma ser R, comum, G, B — mas varia entre fabricantes: teste uma cor de cada vez.',
    'Se ele acende ao contrário (apaga quando devia acender), é de ÂNODO comum: ligue o comum no 5V/3V3 e use 255 − valor no analogWrite.',
    'Cada cor precisa do seu resistor.',
  ] }),
  button: (p) => ({ sym: `${p.label || 'O botão'} parece sempre apertado, ou nunca`, fix: [
    'O botão táctil tem 4 pernas: as de lados opostos já são ligadas por dentro. Se ele estiver girado 90°, fica "sempre apertado" — gire um quarto de volta.',
    'Ele deve atravessar o canal do meio da protoboard.',
    'Com INPUT_PULLUP a lógica é invertida: solto = HIGH, apertado = LOW. Isso é normal.',
  ] }),
  pot: (p) => ({ sym: 'O potenciômetro não muda nada ou pula do mínimo ao máximo', fix: [
    'A perna do MEIO vai no pino analógico; as das pontas vão no 5V/3V3 e no GND.',
    'Se funciona ao contrário (gira para a direita e diminui), troque as duas pernas das pontas.',
    'Abra o Monitor Serial e imprima analogRead() para ver se o valor muda ao girar.',
  ] }),
  ldr: (p) => ({ sym: 'O sensor de luz não reage, ou dispara na hora errada', fix: [
    'O LDR precisa do resistor de 10 kΩ ligado ao GND, formando o divisor de tensão. Sem ele a leitura fica parada.',
    'Cada lugar tem uma luz diferente: imprima analogRead() no Monitor Serial e ajuste os limites do código para o seu ambiente.',
  ] }),
  buzzer: (p) => ({ sym: 'O buzzer não toca, ou só faz um bipe fixo', fix: [
    'Buzzer ATIVO (com adesivo, fundo fechado) só faz um bipe fixo; para músicas e sirenes use o PASSIVO (fundo com a placa verde aparecendo).',
    'A perna mais comprida (+) vai no pino; a curta no GND.',
  ] }),
  hcsr04: () => ({ sym: 'O ultrassônico mede sempre 0, 999 ou números malucos', fix: [
    'Confira se Trig e Echo não estão trocados.',
    'O HC-SR04 precisa de 5 V no VCC (no ESP32, use o VIN).',
    'Ele não enxerga bem tecidos, espuma ou objetos muito inclinados, e não mede menos de ~2 cm.',
  ] }),
  servo: () => ({ sym: 'O servo treme, não gira ou o Arduino reinicia sozinho', fix: [
    'Cores do cabo: marrom = GND, vermelho = 5 V, laranja = sinal.',
    'Servo puxa muita corrente ao arrancar. Se a placa reinicia, alimente o servo por fora (4 pilhas) e una os GNDs.',
    'Não gire o braço do servo com a mão: as engrenagens de plástico quebram.',
  ] }),
  dht11: () => ({ sym: 'O DHT11 só mostra "nan" ou dá erro de leitura', fix: [
    'O DHT11 só aceita uma leitura a cada 1–2 segundos. Não diminua o delay.',
    'Confira o pino de dados e se o código diz DHT11 (e não DHT22).',
    'Sensor solto (sem plaquinha) precisa de um resistor de 10 kΩ entre DATA e VCC. O módulo de 3 pinos já tem.',
  ] }),
  lcd: () => ({ sym: 'O LCD acende mas não mostra texto (ou só quadradinhos)', fix: [
    'Gire o trimpot azul atrás do LCD (contraste) com uma chave de fenda.',
    'O endereço pode ser 0x27 ou 0x3F. Rode o exemplo "I2C Scanner" para descobrir e troque no código.',
    'Confira se SDA e SCL não estão trocados.',
  ] }),
  oled: () => ({ sym: 'A tela OLED fica preta', fix: [
    'O endereço costuma ser 0x3C (às vezes 0x3D). Rode o "I2C Scanner" para conferir.',
    'Confira SDA e SCL e a ordem dos pinos impressa na plaquinha (alguns modelos têm VCC e GND trocados!).',
    'Nada aparece sem chamar tela.display() depois de desenhar.',
  ] }),
  pir: () => ({ sym: 'O PIR dispara sozinho ou nunca detecta', fix: [
    'Depois de ligar, ele leva 30 a 60 segundos para estabilizar: ignore o que acontecer nesse tempo.',
    'Os dois trimpots ajustam sensibilidade e tempo ligado. Gire o de tempo todo para a esquerda (mais curto) para testar.',
    'Ventilador, sol direto ou ar-condicionado perto causam disparos falsos.',
  ] }),
  relay: () => ({ sym: 'O relé clica mas a lâmpada não liga, ou funciona ao contrário', fix: [
    'A carga vai entre COM e NA (normalmente aberto). Em NF ela fica ligada quando o relé está desligado.',
    'Muitos módulos ligam com LOW. Se estiver invertido, troque HIGH por LOW no código.',
    'PERIGO: não mexa nos fios do relé com a tomada ligada.',
  ] }),
  motor: () => ({ sym: 'O motor não gira (ou só zumbe)', fix: [
    'O GND das pilhas precisa estar ligado ao GND do Arduino.',
    'O L298N "come" uns 2 V. Com pilhas fracas o motor não tem força: use pilhas novas.',
    'Tire o jumper do ENA para controlar a velocidade, e lembre que PWM baixo (menos de ~80) não vence o atrito.',
    'Girando ao contrário? Troque os dois fios do motor de lugar.',
  ] }),
  ws2812: () => ({ sym: 'O anel de LEDs não acende ou mostra cores erradas', fix: [
    'O fio de dados vai no furo DIN (entrada), não no DOUT. Siga a setinha impressa.',
    'Cores trocadas (vermelho vira verde)? Troque NEO_GRB por NEO_RGB no código.',
    'Brilho alto com 12 LEDs brancos puxa muita corrente: mantenha setBrightness baixo.',
  ] }),
  soil: () => ({ sym: 'O sensor de umidade dá valores estranhos', fix: [
    'No sensor capacitivo, SECO = número maior e MOLHADO = número menor.',
    'Meça no Monitor Serial com ele no ar e dentro de um copo d\'água e ajuste os limites do código.',
    'Só a parte de baixo pode molhar: a eletrônica de cima não pode encostar na água.',
  ] }),
};

const GENERAL = (board) => [
  { sym: 'Erro ao enviar: "porta não encontrada" ou a placa não aparece', fix: [
    'Use um cabo USB de DADOS — muitos cabos de celular só carregam.',
    'Em Ferramentas, escolha a placa e a porta certas.',
    ...(board === 'esp32'
      ? ['Instale o driver CP210x ou CH340 (veja o chip perto do USB). Se travar em "Connecting...", segure o botão BOOT enquanto envia.']
      : ['Placas clones usam o chip CH340: instale o driver dele.', ...(board === 'nano' ? ['No Nano, se der erro de sincronização, escolha Processador: "ATmega328P (Old Bootloader)".'] : [])]),
  ] },
  { sym: 'Enviou certinho, mas nada acontece', fix: [
    'Confira se TODOS os GNDs estão ligados entre si (placa, protoboard e módulos).',
    'Algumas protoboards têm o trilho (+/−) cortado no meio. Se só metade funciona, faça uma ponte com um fio.',
    'Jumpers velhos dão mau contato: aperte bem ou troque o fio.',
    'Compare a montagem com o passo a passo, um fio de cada vez — o erro mais comum é um furo ao lado do certo.',
  ] },
];

const CODE_ITEMS = (code, libs, board) => {
  const out = [];
  if (libs.length) out.push({ sym: 'Erro ao compilar: "No such file or directory" ou "was not declared"', fix: [
    `Falta biblioteca. Instale pelo Gerenciador de Bibliotecas: ${libs.join(', ')}.`,
    ...(board === 'esp32' && /Servo/.test(code) ? ['No ESP32 a biblioteca de servo é a ESP32Servo, não a Servo comum.'] : []),
  ] });
  if (/Serial\.begin\((\d+)\)/.test(code)) {
    const baud = code.match(/Serial\.begin\((\d+)\)/)[1];
    out.push({ sym: 'O Monitor Serial mostra caracteres estranhos (���)', fix: [`No canto do Monitor Serial, escolha a velocidade ${baud}.`] });
  }
  if (/WiFi\.begin/.test(code)) out.push({ sym: 'O ESP32 não conecta no Wi-Fi (fica imprimindo pontinhos)', fix: [
    'O ESP32 só funciona em redes de 2,4 GHz — redes "5G" não aparecem para ele.',
    'Confira nome e senha da rede no código (maiúsculas contam).',
    'O endereço para abrir no celular aparece no Monitor Serial (115200). O celular precisa estar na mesma rede.',
  ] });
  return out;
};

// project: catalog entry · L: buildLayout result · board: 'uno' | 'nano' | 'esp32' · code/libs: generated sketch + library names
export function troubleshoot(project, L, board, code = '', libs = []) {
  const groups = [];
  const parts = [];
  const seen = new Set();
  const byType = (t, sig) => L.parts.find((p) => p.type === t && (!sig || p.sig === sig));
  for (const bl of project.blocks) {
    let key = bl.type, lp = null;
    if (bl.type === 'module') { key = bl.part; lp = byType(bl.part); }
    else if (bl.type === 'motor') { key = 'motor'; lp = byType('l298n'); }
    else if (bl.type === 'rgb') lp = byType('rgb_led', bl.sig);
    else lp = byType(bl.type, bl.sig);
    // one card per LED/button (they have names); one per kind for everything else
    const id = ['led', 'button'].includes(key) ? key + ':' + bl.sig : key;
    if (seen.has(id) || !ITEMS[key]) continue;
    seen.add(id);
    parts.push({ ...ITEMS[key](lp || {}), part: lp?.id });
  }
  if (project.blocks.some((b) => b.type === 'led')) parts.push({ ...ITEMS.ledNoRes(), part: L.parts.find((p) => p.type === 'resistor')?.id });
  if (parts.length) groups.push({ title: 'Nas peças deste projeto', items: parts });
  const codeItems = CODE_ITEMS(code, libs, board);
  if (codeItems.length) groups.push({ title: 'No código', items: codeItems });
  groups.push({ title: 'Na placa e no cabo', items: GENERAL(board) });
  return groups;
}
