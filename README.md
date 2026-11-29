# Bancada 3D

**Diga quais peças de eletrônica você tem e veja, numa bancada 3D, o que dá para montar com elas.** O app mostra o passo a passo e entrega o código pronto para Arduino Uno, Nano ou ESP32.

![Semáforo montado na bancada 3D, com o LED verde aceso](docs/img/semaforo.jpg)

🔗 **Use online: [moxter-fc.github.io/bancada-3d](https://moxter-fc.github.io/bancada-3d/)**

Feito por **Fabio Cardoso**, para quem está começando: tudo em português, sem cadastro, sem instalar nada, e funciona no celular.

## O que ele faz

- **Ideias a partir das suas peças:** você marca o que tem e ele mostra os projetos prontos para montar e os que estão a 1–2 peças de distância. Dá para buscar e filtrar por tema e nível. O inventário pode ser detalhado (cor do LED, valor do resistor, tipo de buzzer).
- **51 projetos em 3 placas:** 145 montagens no total, do pisca-pisca ao radar ultrassônico, passando por estação meteorológica e termômetro com Wi-Fi.
- **Bancada 3D:** peças e fios realistas, animação de montagem e uma simulação visual do funcionamento (LEDs acendendo, servo girando).
- **Montagem em etapas:** como um manual de LEGO. Cada clique na seta coloca a próxima peça ou fio, com uma seta mostrando onde.
- **Desafio "monte você":** só as peças aparecem. Você liga os fios e o app confere a montagem contra o esquema do projeto, apontando o que falta e o que está errado.
- **Modo livre com verificação ao vivo:** monte o que quiser. O app avisa sobre curto-circuito, LED sem resistor, 5 V num pino do ESP32, tela I2C nos pinos errados e outros erros clássicos.
- **Para iniciantes:**
  - trilha de 12 projetos;
  - guia do primeiro upload para cada placa;
  - cartão "o que é isso?" para cada peça;
  - glossário com dicas nas palavras difíceis;
  - aba "Não funcionou?" com os erros mais comuns de cada projeto.

![Anel de LEDs que acende conforme a distância medida pelo sensor ultrassônico](docs/img/anel.jpg)

## Como foi feito

| | |
|---|---|
| **Stack** | JavaScript puro (ES modules), [Three.js](https://threejs.org) e [Vite](https://vite.dev). Sem framework de UI e sem backend. |
| **3D** | Todas as peças (placas, protoboard, sensores, módulos) são modeladas por código. A renderização usa sombras suaves, oclusão de ambiente (GTAO) e bloom para os LEDs. Em computador fraco, ela passa sozinha para um modo leve. |
| **Montagens** | O layout de cada projeto (onde cada peça encaixa, cada fio, os pinos) é gerado a partir de uma descrição lógica do projeto, para cada placa. |
| **Correção elétrica** | As ligações viram uma lista de nós elétricos (*netlist*), montada com union-find: furos da protoboard, trilhos, pinos ligados por dentro das peças. Essa lista alimenta a verificação ao vivo, o desafio e os testes. |
| **Códigos** | Os 145 sketches compilam sem erro no compilador oficial (`arduino-cli`), para AVR e ESP32 (`npm run compile-sketches`). |
| **Testes** | 627 testes com o test runner nativo do Node, sem dependências. Toda montagem do catálogo é conferida contra o esquema esperado, precisa passar no verificador sem nenhum alarme falso e não pode ter peça encostando em fio ou em outra peça (medido com as dimensões reais: aba do LED de 5,8 mm, buzzer de 12 mm, conector Dupont de 2,5 mm). |
| **Privacidade** | Nada sai do navegador: o progresso fica salvo localmente. |

## Rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # roda os testes
npm run build    # gera o site em dist/
```

No Windows também dá para dar dois cliques em `abrir.bat`.

Para publicar (grátis), veja [docs/COMO-PUBLICAR.md](docs/COMO-PUBLICAR.md).

## Navegadores

Chrome/Edge 94+, Firefox 93+ e Safari 15+, com WebGL 2. Funciona em PC, tablet e celular.

## Licença

[MIT](LICENSE)
