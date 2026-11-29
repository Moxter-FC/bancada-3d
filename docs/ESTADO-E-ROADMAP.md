# Bancada 3D: estado atual e ideias de evolução

Documento de referência do projeto: o que já existe, como está construído, limitações conhecidas e uma lista priorizada do que poderia vir depois. Escrito para ser lido por pessoas ou por outra IA dando opinião.

---

## 1. O que é

App web que roda no navegador. A pessoa informa as peças de eletrônica que tem (Arduino, ESP32, sensores, LEDs etc.) e o app:

1. sugere projetos que dá para montar com essas peças (e os que estão a 1–2 peças de distância);
2. mostra o projeto montado numa bancada 3D realista, com animação das peças chegando e dos fios se ligando;
3. entrega o passo a passo, o código pronto e a lista de bibliotecas;
4. permite manipular tudo livremente: mover peças, girar, ligar e apagar fios.

**Público:** maker iniciante a intermediário, em português do Brasil.
**Objetivo central:** a pessoa copia fisicamente a montagem mostrada, então a fidelidade das ligações importa tanto quanto o visual.

---

## 2. Stack e como rodar

- **Vite 8 + Three.js 0.187**, JavaScript puro (ES modules), sem framework de UI.
- Fontes locais: Inter, Space Grotesk, JetBrains Mono (`@fontsource`).
- Nenhuma dependência de servidor ou API. Funciona offline.
- Rodar: dois cliques em `abrir.bat`, ou `npm run dev`.
- Testes: `npm test` (Node test runner, sem dependências).
- Build: `npm run build` gera `dist/`. Precisa ser servido por HTTP, não abre via `file://`.

---

## 3. Arquitetura

```
src/
  main.js            inicialização, enquadramento de câmera, liga UI ↔ cena
  ui.js              painéis (inventário, ideias, detalhe do projeto), toolbar, tooltip
  interaction.js     raycast, hover de pinos, arrastar, girar, ligar fios, apagar
  workbench.js       monta layouts em 3D, animações, simulação visual, vitrine, modo livre
  wires.js           fios Dupont (curva Bézier + tubo + conectores macho/fêmea)
  place.js           encaixa peças nos furos da protoboard
  thumbs.js          renderiza miniaturas 3D das peças para o inventário
  scene/
    stage.js         renderer, câmera, luzes, ambiente, pós-processamento, bancada
    kit.js           materiais PBR, helpers de geometria, texturas de canvas, headers, CIs
  parts/             modelos 3D procedurais (cada peça declara seus pinos com posição exata)
    boards.js        Arduino Uno R3, Arduino Nano, ESP32 DevKit V1
    breadboard.js    protoboard 830 furos
    discrete.js      LED, LED RGB, resistor, botão, potenciômetro, LDR, buzzer
    modules.js       HC-SR04, DHT11, PIR, OLED, LCD 16×2 I2C, relé, L298N, motor DC, servo, anel WS2812, sensor de solo, pilhas
  catalog/           lógica pura (sem three.js, testável no Node)
    bbgeom.js        geometria e conectividade elétrica da protoboard
    boards.js        conhecimento de pinos de cada placa + alocador seguro de pinos
    parts-meta.js    nomes de pinos, redes internas e áreas ocupadas por peça
    projects.js      catálogo de projetos (blocos lógicos + modelo de código + demo)
    layout.js        projeto lógico + placa → layout físico + passos + redes esperadas
    match.js         inventário × projetos
tests/layout.test.js verificação de netlist de todos os projetos em todas as placas
```

### Decisões importantes

- **Modelos 100% procedurais** (código, não arquivos .glb). Assim cada pino tem coordenada exata, o que é necessário para os fios encaixarem certo. Unidade: 1 = 1 cm. Passo da protoboard: 0,254 cm.
- **Projetos são lógicos, não posicionais.** Um projeto declara blocos (`led`, `button`, `pot`, `ldr`, `buzzer`, `rgb`, `module`, `motor`) e sinais com papel (`out`, `pwm`, `in`, `ain`, `sda`, `scl`, `servo`). O `layout.js` decide pinos, colunas da protoboard, trilhos e fios para a placa escolhida.
- **Mesmo projeto, várias placas.** O alocador escolhe pinos diferentes para Uno, Nano e ESP32, e o código é gerado com os pinos certos.
- **Separação lógica/3D.** Tudo em `catalog/` roda no Node e é testado; tudo em `parts/`, `scene/` e `workbench.js` é visual.

---

## 4. Funcionalidades atuais

### Inventário (painel esquerdo)
- 23 tipos de peça com miniatura 3D renderizada na hora, descrição e contador (+/−).
- Busca por nome.
- Presets: "Kit Uno", "Kit ESP32", "Tenho tudo", "Zerar".
- Salvo no `localStorage`.
- Rodapé com total de peças e número de projetos prontos.
- No modo livre, botão "+" coloca a peça na bancada.

### Ideias (painel direito)
- 23 projetos ordenados por "quanto falta" e depois por dificuldade.
- Filtros: Todos / Prontos / Quase (falta 1–2).
- Cada card: nome, resumo, dificuldade (1–3), tempo estimado, placas compatíveis e o que falta.

### Detalhe do projeto
- Seletor de placa (Uno / Nano / ESP32), marcando as que a pessoa não tem.
- Botão **Montar na bancada**: animação das peças caindo com stagger e dos fios crescendo.
- Botão **Simular**: animação visual do comportamento (não é simulação elétrica).
- Aba **Passo a passo**, gerada automaticamente a partir do layout:
  - fases: Preparação → Alimentação → Componentes → Módulos → Ligações → Programar;
  - cada passo diz o furo exato ("LED vermelho: perna longa no B9…") ou o fio com sua cor ("Fio laranja: pino D2 → furo J9");
  - passar o mouse destaca o fio na cena; clicar marca como feito;
  - avisos de segurança e dicas por projeto e por placa.
- Aba **Código**: sketch Arduino completo com syntax highlight, botão copiar e lista de bibliotecas a instalar.
- Aba **Peças e pinos**: o que é preciso × o que você tem, contagem de jumpers por tipo (macho-macho, macho-fêmea, fêmea-fêmea) e mapa sinal → pino.

### Cena 3D
- Bancada com mesa de madeira e tapete de corte verde com grade em cm e régua.
- Iluminação: luz principal quente com sombras suaves (mapa 4096), luz de contorno fria, hemisférica e mapa de ambiente (RoomEnvironment).
- Pós-processamento: MSAA, GTAO (oclusão de ambiente), bloom só para LEDs acesos, tone mapping neutro.
- Materiais PBR: PCB com clearcoat, metais, epóxi translúcido nos LEDs, silkscreen desenhado em canvas.
- Detalhes dos modelos:
  - **Uno:** contorno real com furos de fixação, conectores USB-B e P4, ATmega DIP-28, cristal, capacitores, LEDs de status, headers fêmea nas posições reais, silkscreen com nomes dos pinos.
  - **Displays:** LCD com matriz de pontos 5×8 e OLED com pixels reais de 128×64, ambos atualizados ao vivo na simulação.
  - **Resistores:** faixas de cor corretas para o valor.
- **Vitrine "Minhas peças":** quando nenhum projeto está montado, a bancada mostra as peças que você tem organizadas como uma caixa aberta.
- Câmera orbital com enquadramento automático, que compensa os painéis laterais.
- Tooltip ao passar o mouse em qualquer pino (nome, função PWM, placa) ou fio (de onde para onde).

### Modo livre
- Arrastar peças. As que encaixam na protoboard fazem snap nos furos; os fios acompanham.
- R gira, Del apaga, Esc cancela.
- Ligar fio: clicar num pino e depois em outro, com paleta de 12 cores.

### Projetos incluídos (51: os 23 originais + 28 da pesquisa em docs/IDEIAS-PESQUISA.md)
Pisca-pisca · Semáforo · Semáforo com botão de pedestre · Dimmer de LED · Luz noturna automática · Luminária de humor RGB · Mini piano de botões · Jogo de reflexo para 2 · Sensor de estacionamento · Trena digital (OLED) · Mini estação meteorológica (OLED) · Termômetro de parede (LCD) · Alarme de presença (PIR) · Radar ultrassônico (sensor montado no servo, girando) · Braço controlado por potenciômetro · Termostato com relé · Ventilador com controle de velocidade (L298N + motor + pilhas) · Anel arco-íris (WS2812) · Vaso que pede água · Regador automático · Dado eletrônico (OLED) · Luz controlada pelo celular (ESP32 Wi-Fi) · Termômetro na rede de casa (ESP32 Wi-Fi).

### Peças suportadas (23)
Arduino Uno R3, Arduino Nano, ESP32 DevKit V1, protoboard 830, resistores, LED 5 mm, LED RGB cátodo comum, botão táctil, potenciômetro 10 kΩ, LDR, buzzer, HC-SR04, DHT11, PIR HC-SR501, OLED 0,96" I2C, LCD 16×2 I2C, relé 5 V, servo SG90, motor DC, L298N, anel WS2812 (12), sensor de umidade de solo capacitivo, suporte 4×AA.

---

## 5. Garantias de correção elétrica

O teste `tests/layout.test.js` roda os 23 projetos em todas as placas compatíveis (65 combinações) e verifica:

- **Conectividade real da protoboard:** colunas a–e e f–j separadas pelo canal, trilhos.
- **Ligações esperadas:** toda ligação lógica do projeto existe fisicamente.
- **Curtos:** nenhuma rede diferente fica em curto.
- **Furos:** nenhum furo é usado duas vezes.
- **Pinos:** nenhum pino de header recebe dois fios (bornes com parafuso podem); todos os nomes de pino existem na peça.
- **Pinos proibidos:** nunca D0/D1 no Uno/Nano; nunca flash (6–11), strapping (0, 2, 5, 12, 15) ou UART0 no ESP32.
- **Código:** nenhum código gerado tem pino indefinido.

Já validado por mutação: trocar uma coluna faz 31 testes falharem.

Regras embutidas no alocador:
- **Uno/Nano:**
  - com servo, o PWM evita D9/D10 (timer da Servo.h);
  - com `tone()`, evita D3/D11;
  - I2C fixo em A4/A5.
- **ESP32:**
  - analógico só em ADC1 (funciona com Wi-Fi ligado);
  - botões fora dos pinos 34–39, que são só entrada e não têm pull-up;
  - I2C em 21/22.
- **Alimentação:**
  - Arduino: trilhos de 5 V.
  - ESP32: trilho de cima em 3,3 V, trilho de baixo em 5 V (VIN), e módulos de 5 V alimentados pelo trilho de baixo.
  - L298N: lógica alimentada pelo trilho de 5 V, com aviso para tirar o jumper 5V-EN.
- **Avisos automáticos:** rede elétrica nos projetos com relé, GND comum com pilhas, divisor de tensão no ECHO do HC-SR04 no ESP32, orientação dos pinos de Nano/ESP32, trilhos divididos na protoboard.

---

## 6. Limitações conhecidas

1. **Simulação visual:** a "simulação" é uma animação escrita à mão por projeto. Não executa o código e não calcula tensão nem corrente.
2. ~~**Modo livre sem salvamento**~~ → **resolvido:** salva sozinho no navegador e exporta/importa `.json`.
3. **Modo livre sem verificação elétrica:** dá para ligar qualquer coisa em qualquer coisa sem aviso de curto ou erro.
4. **Inventário genérico:**
   - LEDs são contados no total, sem cor;
   - resistores são um "kit" sem valores;
   - o buzzer não distingue ativo de passivo.
5. **Catálogo fixo:** só existem os 23 projetos escritos à mão, sem geração de ideias a partir de combinações novas.
6. **Nano/ESP32 com pinos para cima** na bancada (para simplificar os fios); um aviso explica que a placa real costuma vir com pinos para baixo.
7. **Divisor do ECHO** no ESP32 só aparece como aviso, não está desenhado.
8. **Layout fixo dos módulos:** ficam em fileira na frente da protoboard. Projetos grandes ficam espalhados.
9. **Fios:**
   - curvas Bézier simples, sem física e sem evitar colisão com peças;
   - ~~às vezes atravessam componentes~~ → a curva agora sobe o necessário para passar por cima das peças no caminho.
10. ~~**Sem desfazer/refazer**~~ → **resolvido:** Ctrl+Z / Ctrl+Y e botões na barra (até 80 passos).
11. **Desktop primeiro:** não otimizado para celular nem toque.
12. **Bundle de ~790 kB** (210 kB gzip), sem code-splitting.
13. ~~**Thumbnails sem cache**~~ → **resolvido:** guardados no IndexedDB, renderizados de novo só quando o código das peças muda.

---

## 7. Ideias de evolução

Prioridade estimada: ★★★ alto impacto / ★★ médio / ★ desejável.

### 7.1 Inteligência e ideias
- ★★★ **Ideias geradas por IA:** a pessoa descreve o que tem (até peças fora do catálogo) e um LLM propõe projetos novos no mesmo formato de blocos lógicos. O `layout.js` monta e o teste de netlist valida antes de mostrar. Precisa de chave de API ou backend.
- ★★★ **"O que comprar a seguir":** calcular quais 1–3 peças baratas destravam mais projetos (ex.: "com um buzzer você libera 4 projetos").
- ★★ **Filtros por objetivo:** casa inteligente, jogos, jardim, robótica, aprender o básico.
- ★★ **Trilha de aprendizado:** ordem sugerida de projetos com conceitos progressivos (saída digital → PWM → analógico → I2C → Wi-Fi).
- ★ **Variações de projeto:** "faça também com LCD em vez de OLED" quando a pessoa tem um e não o outro.

### 7.2 Simulação de verdade
- ★★★ **Executar o sketch:** rodar o código Arduino num emulador AVR em WebAssembly (ex.: avr8js, usado pelo Wokwi) e ligar as saídas aos LEDs, servo e displays 3D. Para ESP32 é mais difícil; dá para começar só com Uno/Nano.
- ★★ **Interação durante a simulação:** clicar no botão 3D para apertar, girar o potenciômetro com o mouse, aproximar um "obstáculo" do HC-SR04, cobrir o LDR com a mão.
- ★★ **Monitor Serial** virtual em painel.
- ★ **Análise elétrica básica:** corrente no LED sem resistor (alerta "vai queimar"), soma de consumo vs. o que a porta USB fornece.

### 7.3 Modo livre mais poderoso
- ★★★ **Salvar e carregar** montagens (localStorage + exportar/importar JSON).
- ★★★ **Verificação ao vivo:** detectar curto 5 V–GND, LED sem resistor, pino de 5 V em entrada do ESP32, fio solto.
- ★★★ **"Montei errado?":** comparar o modo livre com o layout do projeto e apontar a diferença.
- ★★ **Desfazer/refazer** (Ctrl+Z / Ctrl+Y).
- ★★ **Gerar código** a partir de uma montagem livre: reconhecer o que está ligado onde e montar um esqueleto de sketch.
- ★★ **Snap inteligente dos fios:** roteamento que contorna peças e fios "deitados" na protoboard (jumpers rígidos) para ligações curtas.
- ★ Duplicar peça, selecionar várias e alinhar.

### 7.4 Fidelidade visual
- ★★ **Placa com pinos para baixo** encaixada na protoboard (Nano atravessando o canal) como opção realista.
- ★★ **Modo esquemático:** alternar entre a vista 3D e o diagrama esquemático do mesmo circuito, gerado do layout.
- ★★ **Vista "explodida"** e **modo raio-X:** destacar as conexões internas da protoboard (colunas e trilhos) para ensinar como ela funciona.
- ★★ **Câmera guiada no passo a passo:** ao clicar num passo, a câmera vai até aquele furo e a peça pisca.
- ★ Fios com leve gravidade/catenária e pontas de jumper mais detalhadas.
- ★ Ambiente opcional (mesa de oficina, ferro de solda, multímetro decorativo).
- ★ Sombras de contato (AO baked) nos componentes pequenos.

### 7.5 Catálogo
- ★★★ **Mais peças:** Arduino Mega, Raspberry Pi Pico, ESP8266/NodeMCU, display 7 segmentos, matriz de LED 8×8 (MAX7219), teclado de membrana, joystick, encoder rotativo, sensor de gás MQ-2, BMP280, MPU6050, RFID RC522, módulo SD, RTC DS3231, motor de passo + ULN2003, transistor/MOSFET, protoboard 400 furos, fonte de protoboard.
- ★★★ **Inventário detalhado:** LEDs por cor, resistores por valor, buzzer ativo vs. passivo.
- ★★ **Mais projetos por peça nova** (meta: 50+), incluindo robô seguidor de linha, carrinho por Bluetooth, fechadura RFID, relógio com RTC, cubo de LED.
- ★ **Editor de projetos:** a comunidade criaria projetos no formato de blocos, com validação automática.

### 7.6 Experiência de uso
- ★★★ **Onboarding** de 30 segundos explicando os três modos.
- ★★ **Leitura do inventário por foto:** tirar foto da caixa de peças e uma IA de visão sugerir o que tem.
- ★★ **Responsivo/celular:** painéis viram abas embaixo e controles de toque.
- ★★ **Compartilhar:** link de um projeto montado (estado na URL) e exportar imagem ou PDF do passo a passo para imprimir.
- ★ Modo claro, atalhos de teclado documentados, acessibilidade (navegação por teclado nos painéis).
- ★ Internacionalização (inglês/espanhol).

### 7.7 Técnico
- ★★ Code-splitting: carregar modelos de peças sob demanda.
- ★★ Cache das miniaturas (IndexedDB) e PWA instalável offline.
- ★★ Testes de interface (Playwright) para montagem, modo livre e cópia de código.
- ★ Migrar UI para um framework leve (Preact/Svelte) se a interface crescer muito.
- ★ Publicar online (GitHub Pages, Netlify), já que é tudo estático.

---

## 8. Perguntas em aberto (para opinião)

1. Vale mais investir primeiro em **simulação real** (emulador AVR) ou em **ideias geradas por IA**?
2. O modo livre deve ser um **"sandbox" à parte** ou uma etapa do projeto ("agora monte você e eu confiro")?
3. Melhor manter **modelos procedurais** (precisão de pinos, leveza) ou migrar para **modelos .glb** (mais realismo, mais trabalho para mapear pinos)?
4. Que peças e projetos são mais pedidos por iniciantes no Brasil e deveriam entrar primeiro?
5. A vista esquemática ao lado da 3D ajuda a aprender ou confunde quem está começando?
6. Como monetizar ou distribuir sem perder a simplicidade: open source, versão web gratuita, kit físico associado?
