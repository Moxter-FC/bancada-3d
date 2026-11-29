# Pesquisa de ideias de projetos (Arduino / ESP32)

Pesquisa feita em 29/11/2026 para encher o catálogo da Bancada 3D sem depender de IA paga. O app continua 100% grátis e offline: as ideias foram pesquisadas uma vez e escritas no código.

**Fontes consultadas:**
- **Listas de projetos:** [100 Best Arduino Projects (etechnophiles)](https://www.etechnophiles.com/100-best-arduino-projects-beginners-advance/), [Top 50 Arduino Projects for Beginners (Robocraze)](https://robocraze.com/blogs/post/top-50-arduino-projects-for-beginners), [All3DP: 15 projetos para iniciantes](https://all3dp.com/pt/2/projetos-arduino-iniciantes-simples/), [All3DP: 20 Simple Arduino Projects](https://all3dp.com/2/easy-simple-arduino-projects/).
- **Kits de fabricante:** [SunFounder: projetos e kits](https://www.sunfounder.com/pages/arduino-projects), incluindo a [Lixeira Inteligente](https://www.sunfounder.com/pages/trash-can-2-0) e as [aulas do kit Uno](https://docs.sunfounder.com/projects/uno-mega-kit/en/latest/), e a [apostila do Kit Iniciante RoboCore](https://edisciplinas.usp.br/pluginfile.php/6207129/mod_resource/content/3/Apostila%20RoboCore%20-%20Kit%20Iniciante%20Para%20Arduino%20V7.1.pdf).
- **Projetos que fazem sucesso em vídeo (Reels):** [Robocraze](https://robocraze.com/blogs/post/5-robotics-projects-that-make-great-instagram-reels-yes-they-get-views) e [MakeUseOf](https://www.makeuseof.com/incredible-diy-ideas-to-amuse-your-tiktok-and-instagram-followers/).
- **ESP32 e casa inteligente:** [15 ideias com ESP32 (Ultimate Systems)](https://blog.usro.net/pt/2025/02/15-ideias-de-projetos-com-esp32-inove-automatize-e-entretenha-seu-mundo/).

> **Limitação:** Instagram e YouTube não deixam pesquisar sem login. Por isso usei as listas e os blogs que reúnem os projetos que mais aparecem nessas redes. Os números de visualizações não foram verificados.

---

## 1. O que entrou no app (28 projetos novos, total de 51)

Todos funcionam com as peças que o app já tem. Cada um tem montagem 3D, passo a passo, código pronto e simulação. Todos foram testados nas placas compatíveis: são 80 combinações novas, todas fechando o circuito certo.

| Projeto | Nível | Peças principais | De onde veio a ideia |
|---|---|---|---|
| Medidor de nível com LEDs | 1 | potenciômetro + 5 LEDs | "LED Bar Graph" |
| Sirene de polícia | 1 | 2 LEDs + buzzer | clássico de kit iniciante |
| Metrônomo | 1 | potenciômetro + buzzer + LED | projetos de música |
| Telégrafo Morse | 1 | botão + buzzer + LED | clássico de kit iniciante |
| Teremim de luz | 1 | LDR + buzzer | projetos de música e sensores |
| Alarme de gaveta secreta | 1 | LDR + buzzer + LED | "Light Activated Alarm" |
| Robô que dá tchau | 1 | PIR + servo | "Handshake robot" (sucesso em Reels) |
| Luz de corredor inteligente | 1 | PIR + LDR + LED | "Smart Night Light" |
| Alarme de vazamento de água | 1 | sensor de solo + buzzer + LED | "Water Level / Rain Alarm" |
| Dado de LEDs | 2 | 7 LEDs + botão | "Dice Using LEDs" |
| Misturador de cores RGB | 2 | LED RGB + 3 potenciômetros | aula de RGB dos kits |
| Girassol seguidor de luz | 2 | 2 LDRs + servo | "Arduino Sunflower / Light Tracker" |
| Medidor de luz | 2 | LDR + OLED | projetos de sensores |
| Régua de luz por distância | 2 | HC-SR04 + 5 LEDs | "Distance Status Using LEDs" |
| Lixeira que abre sozinha | 2 | HC-SR04 + servo | "Smart Dustbin" (sucesso em vídeo) |
| Cancela de estacionamento | 2 | HC-SR04 + servo + 2 LEDs | "Servo Barrier Gate" |
| Contador de pessoas | 2 | HC-SR04 + LCD | "Visitor Counter" |
| Anel de proximidade | 2 | HC-SR04 + anel WS2812 | "Ultrasonic Sensor LED Project" |
| Lâmpada com sensor de presença | 2 | PIR + relé | "Home Automation / Motion Light" |
| Placar de jogo | 2 | 2 botões + buzzer + LCD | "Button Counter / Score Board" |
| Timer de cozinha | 2 | potenciômetro + botão + buzzer + LCD | projetos úteis de casa |
| Luz que mostra a temperatura | 2 | DHT11 + LED RGB | "Temperature Monitor" |
| Ampulheta de LEDs | 2 | anel WS2812 + botão | projetos com NeoPixel |
| Alimentador de pet | 2 | servo + botão + LED | "Automatic Pet Feeder" |
| Portão pelo celular (ESP32) | 2 | servo + LED + Wi-Fi | "Wi-Fi Home Automation" |
| Genius: jogo da memória | 3 | 4 LEDs + 4 botões + buzzer | "Simon Says" (muito popular) |
| Ventilador automático | 3 | DHT11 + ponte H + motor | "Temperature Controlled Fan" |
| Alarme que avisa no celular (ESP32) | 3 | PIR + buzzer + Wi-Fi | "Arduino Home Security System" |

---

## 2. Ideias que precisam de peças novas (próximos passos)

Para entrar no app, cada peça precisa de um modelo 3D com os pinos exatos. Agrupei por peça: comprar e modelar uma peça destrava vários projetos de uma vez. As peças mais baratas e que mais aparecem nos kits brasileiros estão no topo.

| Peça (≈ preço no ML/Shopee) | Projetos que destrava |
|---|---|
| **Teclado matricial 4×4** (R$ 8) | Cofre com senha (+servo +LCD), fechadura com senha, calculadora no LCD, jogo de matemática |
| **RFID RC522** (R$ 15) | Fechadura por cartão (+servo), controle de acesso com LEDs, registro de presença (ESP32) |
| **Sensor de gás MQ-2** (R$ 12) | Alarme de vazamento de gás, detector de fumaça, bafômetro (+LCD) |
| **Bluetooth HC-05/06** (R$ 25) | Luz e relé pelo celular no Uno, carrinho por Bluetooth (+L298N), robô controlado pelo app |
| **Display 7 segmentos / TM1637** (R$ 10) | Cronômetro, contador, placar, relógio, dado numérico |
| **Matriz 8×8 MAX7219** (R$ 18) | Letreiro de texto correndo, carinhas, jogo da cobrinha, dado visual |
| **Joystick analógico** (R$ 8) | Servo controlado por joystick, pan-tilt com 2 servos, jogo no OLED |
| **RTC DS3231** (R$ 15) | Relógio no LCD, despertador, alimentador de pet com horário exato, regador por horário |
| **Sensor de chuva** (R$ 6) | Alarme de chuva, varal que recolhe (+servo) |
| **Sensor de chama** (R$ 6) | Alarme de incêndio com sirene |
| **Sensor de som (microfone)** (R$ 8) | Luz que liga com palmas, LEDs que dançam com a música |
| **Sensor de obstáculo IR / seguidor de linha** (R$ 5) | Robô seguidor de linha, contador de objetos, estacionamento por vagas |
| **Controle remoto IR + receptor** (R$ 10) | Ligar luzes e relé com controle de TV, carrinho por controle |
| **Motor de passo 28BYJ-48 + ULN2003** (R$ 15) | Persiana automática, relógio analógico, girador de vitrine |
| **Chassi de carrinho 2WD** (R$ 50) | Robô desviador de obstáculos, seguidor de linha, carrinho Bluetooth |
| **LEDs separados por cor** (já tem, falta no inventário) | Semáforos e Genius com as cores certas no inventário |

**Sugestão de compra para a equipe (menos de R$ 60 no total):** teclado 4×4, RFID, MQ-2, joystick e sensor de som. Juntas, essas cinco peças destravam uns 15 projetos novos.

---

## 3. Trilha sugerida para quem está começando (Bia)

A ordem segue a lógica das apostilas de kit iniciante: cada passo ensina uma coisa nova.

1. **Pisca-pisca:** o que é uma saída digital.
2. **Semáforo:** vários LEDs em sequência.
3. **Telégrafo Morse:** entrada com botão.
4. **Sirene de polícia:** som com `tone()`.
5. **Dimmer de LED:** entrada analógica e PWM.
6. **Medidor de nível com LEDs:** laço `for` com vários LEDs.
7. **Luz noturna automática:** primeiro sensor (luz).
8. **Teremim de luz:** sensor que controla o som.
9. **Robô que dá tchau:** primeiro servo e sensor de presença.
10. **Lixeira que abre sozinha:** sensor de distância mais servo, o primeiro projeto "de verdade".
11. **Placar de jogo:** display LCD.
12. **Genius:** junta tudo num jogo completo.

> ✅ Essa trilha já está no app como "Comece por aqui", no topo da lista de ideias, com selo de concluído em cada projeto (`src/catalog/trail.js`).
