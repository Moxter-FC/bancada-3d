# O que falta antes de publicar (auditoria pensando em quem está começando)

Revisão feita em 29/11/2026 pensando em quem nunca mexeu com Arduino, como a Bia. Para cada item: o que é, por que importa e se já foi feito.

## ✅ Feito nesta rodada

| O quê | Como funciona |
|---|---|
| **Aba "Não funcionou?"** em cada projeto | Lista os erros mais comuns das peças daquele projeto (LED invertido, botão girado, LCD sem contraste, servo reiniciando a placa, DHT dando "nan"…), os do código (biblioteca faltando, Monitor Serial com caracteres estranhos, Wi-Fi 5 GHz) e os de envio (cabo só de carga, driver CH340, botão BOOT do ESP32). Passar o mouse destaca a peça na bancada. |
| **Verificação ao vivo no modo livre** | Enquanto você monta, um aviso no topo da tela mostra os **possíveis erros**: curto-circuito (+ no GND), LED sem resistor, LED invertido, peça com as duas pernas na mesma fileira, módulo sem alimentação ou ligado ao contrário, 5 V num pino do ESP32, motor direto no pino, pilhas direto no 5V. Passar o mouse destaca a peça. |
| **Cores do resistor no passo a passo** | "Resistor 220 Ω (faixas vermelho, vermelho, marrom)". Quem começa não sabe ler o valor. |
| **Testes** | O verificador roda em todos os 51 projetos, em todas as placas (145 montagens), sem nenhum alarme falso, e pega cada erro clássico de propósito. São 478 testes, todos passando (contagem do fim da terceira rodada). |

## 🔍 Segunda auditoria (29/11/2026, com o app rodando)

**O que foi conferido e está OK**

- `npm run build` sem erros e os 305 testes passando.
- Os 145 códigos compilam no compilador oficial (Uno, Nano e ESP32).
- No navegador, os 51 projetos foram abertos em todas as placas: montar, as 4 abas e o "Simular". Nenhum erro no console.
- ESP32: as leituras analógicas usam só pinos ADC1, que continuam funcionando com o Wi-Fi ligado.
- Textos vindos de arquivos e do catálogo aparecem escapados (sem risco de injetar HTML).
- Inventário e montagem salvos resistem a dados corrompidos.

**Problemas encontrados e já corrigidos**

| Problema | Correção |
|---|---|
| ⛔ **Nas 8 montagens de ESP32 com sensor ultrassônico (HC-SR04), o ECHO (5 V) ia direto no pino do ESP32**, que aguenta só 3,3 V. Havia um aviso no topo, mas o desenho 3D e o passo a passo mandavam ligar direto. | A montagem 3D agora inclui o **divisor de tensão (1 kΩ + 2 kΩ)** na protoboard. O passo a passo explica para que ele serve, e a aba "Peças" lista os resistores. A verificação ao vivo do modo livre também aponta ECHO direto no ESP32. Há testes novos para os dois casos. |
| A aba "Peças" mostrava "Resistor 0/1" sem dizer o valor. | Agora mostra os valores (ex.: "220 Ω" ou "1 kΩ · 2 kΩ"). |
| Com o inventário vazio, a lista abria com o "Termômetro na nuvem" (nível 3, ESP32 e Wi-Fi). | Sem peças marcadas, a lista começa pelos mais fáceis: Pisca-pisca, potenciômetro, dimmer… |
| LCD I2C no ESP32: o módulo puxa SDA/SCL para 5 V. | Aviso automático nas montagens de ESP32 com LCD, sugerindo um conversor de nível. |

**Achados que ficam para depois**

- ~~Celular~~ ✅ resolvido (veja o item 7 abaixo).
- ~~"Você tem tudo" no ESP32 com HC-SR04 não conta os resistores do divisor~~ ✅ **Feito:** a conta agora é feita para cada placa e escolhe a que você tem. No ESP32 com HC-SR04 ela pede os 2 resistores a mais.
- ~~Lista de ideias sem busca nem filtro~~ ✅ **Feito:** busca (ignora acentos; procura no nome, na descrição, nos temas e nas peças), 8 temas (Luz, Som, Movimento, Sensores, Telas, Jogos, Casa, Wi-Fi) e filtro por nível. Os filtros combinam com "Prontos"/"Quase" e continuam valendo quando você volta de um projeto.
- ~~Tamanho~~ ✅ **Melhorado:** o three.js (a biblioteca 3D) fica num arquivo separado (164 kB compactado), que o navegador guarda e não baixa de novo a cada atualização do app. O app em si tem 81 kB compactado.

## ⚠️ Riscos que ainda existem

1. ~~**Os códigos nunca foram compilados de verdade.**~~ ✅ **Resolvido:** os 145 sketches compilam sem erro no compilador oficial (`arduino-cli` 1.6.0): 47 no Uno e 47 no Nano (`arduino:avr` 1.8.8) e 51 no ESP32 (`esp32:esp32` 4.0.0). Para repetir: `npm run compile-sketches` (veja o topo de `scripts/compile-sketches.mjs`). Compilar não garante que a montagem funcione, mas elimina erro de digitação e biblioteca errada.
2. **A verificação ao vivo não confere tudo**, mas agora confere bem mais. Além dos erros que queimam peças, ela aponta: ECHO do HC-SR04 direto no ESP32, **SDA/SCL da tela fora dos pinos certos ou trocados** (Uno/Nano: A4/A5; ESP32: D21/D22), **potenciômetro com o sinal numa perna da ponta**, **botão ligado no 5V em vez do GND** (os códigos usam INPUT_PULLUP) e **sensor analógico num pino que não lê analógico**. Ela não sabe qual pino o *seu* código usa: para isso existe o modo "Monte você e eu confiro", que compara com o projeto.
3. **Simulação é só animação** (continua). O botão "Simular" mostra o que deve acontecer, mas não executa o código. Executar de verdade exigiria um emulador do chip no navegador, o que é um projeto grande. Na prática o risco é pequeno: os 145 códigos compilam no compilador oficial e as montagens são conferidas por teste. Se um dia valer a pena, existe o avr8js, um emulador grátis e de código aberto do chip do Uno.

## 📋 O que ainda falta para iniciantes (em ordem de prioridade)

1. ~~**"Comece por aqui"**~~ ✅ **Feito:** no topo da lista de ideias há um cartão com a trilha de 12 projetos em 4 etapas (Luz e botões, Som e controle, Sensores, Projetos completos), barra de progresso e botão "Começar/Continuar". Na página do projeto aparece "passo X de 12" e o que ele ensina. No fim do passo a passo há o botão "Concluí este projeto", que leva ao próximo. O progresso fica salvo no navegador, e qualquer projeto pode ser marcado como concluído.
2. ~~**Guia "Primeiro upload"**~~ ✅ **Feito:** uma página com o passo a passo de cada placa: instalar a IDE, cabo de dados, escolher placa e porta, colar o código, carregar e conferir. Traz avisos próprios de cada placa: drivers CH340/CP210x, "Old Bootloader" do Nano, botão BOOT do ESP32 e o endereço para instalar o ESP32. Abre pelo cartão "Comece por aqui", pela aba Código e pelo "Não sei enviar o código" no fim do projeto.
3. ~~**"O que é isso?" para cada peça**~~ ✅ **Feito:** um cartão com o que a peça faz, qual perna é qual e um cuidado. Abre clicando na peça na bancada (modo Montagem), na miniatura do inventário ou no botão ⓘ da barra de seleção (modo livre). As 26 peças têm cartão.
4. ~~**Glossário**~~ ✅ **Feito:** 25 termos (GND, PWM, I2C, pull-up, protoboard, trilho, divisor de tensão…). Na primeira vez que um termo aparece no passo a passo, no "O que você aprende", nas notas ou na aba "Não funcionou?", ele fica sublinhado: passar o mouse ou tocar mostra a explicação. Há também uma página "📖 Glossário" com todos os termos.
5. ~~**Modo "Monte você e eu confiro"**~~ ✅ **Feito:** o botão "🧩 Desafio" coloca só as peças na bancada e você liga os fios.
   - Uma barra mostra quantas ligações já estão certas.
   - "Conferir" lista o que falta ("Ligar: perna + do LED ↔ D13") e o que está ligado onde não devia. Passar o mouse destaca as peças.
   - "Dica" mostra uma ligação por vez.
   - Ligações que as peças já fazem sozinhas na protoboard não contam. Uma peça tirada do lugar aparece como "fora do lugar".
   - Testado nos 145 projetos.
6. ~~**Inventário detalhado**~~ ✅ **Feito:** em LED, Resistor e Buzzer há um "▸ cores / valores / tipo" para dizer quantos de cada você tem: LED vermelho, verde…; resistor de 220 Ω, 1 kΩ, 2 kΩ ou 10 kΩ, com as cores das faixas; buzzer passivo ou ativo.
   - O que não for detalhado vale como "qualquer um". Quem não preencher nada vê o mesmo de antes.
   - A cor do LED só conta quando o projeto mistura cores (semáforo, Genius…). Um pisca-pisca aceita LED de qualquer cor.
   - Buzzer ativo não serve para os projetos que tocam notas, e o app avisa.
7. ~~**Celular e tablet**~~ ✅ **Feito:** em telas de até 900 px os painéis viram "gavetas" que sobem de baixo, uma por vez, abertas pelos botões "Peças" e "Ideias". A câmera enquadra a montagem na parte visível acima da gaveta, e a gaveta inteira rola. No modo livre, tocar numa peça mostra os botões **Girar** e **Apagar** (também no PC), já que no celular não existe R nem Delete. Testado com tamanho de celular (375×812), tablet (768×1024) e PC. **Ainda não testado num celular de verdade, com toque:** arrastar peças e ligar fios com o dedo precisa dessa conferência.
8. **Publicar online:** 🟡 **pronto do nosso lado; falta o passo de vocês.**
   - O projeto já tem o arquivo do GitHub Pages (`.github/workflows/deploy.yml`) e o da Netlify (`netlify.toml`). Os dois serviços são grátis.
   - O site gerado (`npm run build`) foi testado rodando de dentro de uma subpasta, como fica no GitHub Pages: abriu e montou projetos sem erro.
   - Antes de publicar, os testes rodam. Se algum falhar, nada vai ao ar.
   - O que falta exige uma conta de vocês. O passo a passo está em `docs/COMO-PUBLICAR.md`.
