# Visualizador 3D de projetos Arduino/ESP32: design

## Intenção
O usuário informa as peças que tem. O app sugere projetos que dá para montar com elas e mostra cada um em 3D, em alta fidelidade e bonito. Dá para manipular as peças, ver a montagem e pré-montar o circuito antes de mexer nas peças reais.

## Objetivos
- Inventário de peças com quantidades, salvo no navegador (localStorage).
- Sugestões: projetos que dá para montar agora e projetos a 1–2 peças de distância (mostrando o que falta).
- Bancada 3D realista: modelos procedurais com pinos exatos, materiais PBR, sombras, AO, bloom e câmera orbital.
- Pré-montagem automática: as peças voam até a posição e os fios crescem até os pinos certos. Vem com passo a passo, tabela de ligações, código pronto e lista de bibliotecas.
- Modo livre: arrastar e girar peças, ligar fio de pino a pino, ver o nome do pino no hover e apagar.
- Toda a interface em PT-BR.

## Fora do escopo (por enquanto)
Simulação elétrica real e geração de ideias por IA. Pode existir uma animação "demo" (LED piscando, servo girando), mas não é simulação.

## Anti-objetivos
- Montagem errada: o usuário vai copiar a montagem fisicamente. As ligações na protoboard precisam fechar exatamente as redes lógicas do projeto, o que é verificado por teste.
- Pinos inseguros: ESP32 nos pinos de flash/strapping, D0/D1 no Uno, ADC2 com Wi-Fi.

## Abordagens consideradas
1. **Web (Vite + Three.js)**: escolhida. Dá para iterar vendo screenshots, abre em qualquer lugar e o visual PBR é suficiente para eletrônica.
2. Unity (HDRP): visual um pouco melhor, mas o editor não é operável daqui. Seria lento e "cego".
3. Blender: não é interativo como app.

## Arquitetura
- `src/scene/`: renderer, luzes, ambiente, pós-processamento, bancada (tapete de corte).
- `src/parts/`: um modelo procedural por peça. Cada um exporta `build()` → Group mais a lista de pinos (nome, posição local, tipo).
- `src/catalog/boards.js`: pinos de cada placa e alocador por papel (digital, pwm, analog, sda, scl).
- `src/catalog/projects.js`: projetos lógicos (peças, blocos, código-modelo).
- `src/layout.js`: projeto lógico + placa → layout físico (posições, furos, fios).
- `src/breadboard-net.js`: conectividade da protoboard. Usado nos testes para validar layouts.
- `src/match.js`: inventário × projetos.
- `src/ui/`: painéis.
- `src/interaction.js`: hover, arrastar, ligar fios.
- Unidade: 1 = 1 cm. Passo da protoboard 0,254.

## Regras elétricas
- Uno/Nano: sem D0/D1. Com servo, evitar PWM em D9/D10. I2C em A4/A5.
- ESP32: evitar 0, 2, 6–12 e 15. 34–39 só entrada. Analógico só em ADC1 (32–39). I2C 21/22. Módulos 5V alimentados pelo VIN. ECHO do HC-SR04 com aviso de divisor.
- Relé: aviso de rede elétrica. L298N: fonte separada com GND comum.

## Ordem de construção
Palco → peças-herói (Uno, protoboard, LED, resistor, fio) → um projeto de ponta a ponta → demais peças e projetos → modo livre → polimento visual e de UI.
