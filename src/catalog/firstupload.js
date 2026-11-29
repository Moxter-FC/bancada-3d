// "Primeiro upload": how to send the code to the board the very first time. Pure (testable in Node).
// Menu names follow the Arduino IDE 2 in Portuguese.
export const ESP32_URL = 'https://espressif.github.io/arduino-esp32/package_esp32_index.json';
const BOARD_MENU = { uno: 'Arduino Uno', nano: 'Arduino Nano', esp32: 'ESP32 Dev Module' };

export function firstUploadSteps(board) {
  const s = [];
  s.push({ title: 'Instale a Arduino IDE', text: 'Baixe de graça em arduino.cc/en/software (Windows, Mac ou Linux) e instale. Na primeira vez ela pode pedir para instalar drivers: aceite.' });
  s.push({ title: 'Ligue a placa no computador', text: 'Use um cabo USB que transmita dados. Muitos cabos de celular só carregam: se nenhuma porta aparecer na hora de escolher a porta, troque o cabo antes de qualquer outra coisa.' });
  if (board === 'esp32') {
    s.push({ title: 'Ensine a IDE a falar com o ESP32 (só na primeira vez)', text: `Em Arquivo → Preferências, no campo "URLs do Gerenciador de Placas Adicionais", cole: ${ESP32_URL}. Depois abra Ferramentas → Placa → Gerenciador de Placas, procure "esp32" (da Espressif) e clique em Instalar. Demora alguns minutos.` });
  }
  s.push({ title: 'Escolha a placa', text: `Em Ferramentas → Placa, escolha "${BOARD_MENU[board]}".` + (board === 'nano' ? ' Em Ferramentas → Processador deixe "ATmega328P"; se o envio falhar, troque para "ATmega328P (Old Bootloader)", que é o caso de muitos Nanos baratos.' : '') });
  s.push({ title: 'Escolha a porta', text: 'Em Ferramentas → Porta, escolha a que apareceu (COM3, COM4… no Windows; /dev/cu… no Mac). Não sabe qual é? Tire o cabo, veja a lista, ligue de novo: a porta nova é a sua.', warn: board === 'uno' ? 'Nenhuma porta aparece? Troque o cabo. Se a sua placa for um clone, instale o driver CH340 (procure "driver CH340" no site do fabricante WCH).' : 'Nenhuma porta aparece? Troque o cabo e instale o driver do chip USB da placa: CH340 (o mais comum) ou CP210x (Silicon Labs). O nome do chip vem escrito nele, perto do conector USB.' });
  s.push({ title: 'Cole o código', text: 'Na aba "Código" do projeto, clique em "Copiar código". Na Arduino IDE, apague tudo o que estiver na janela e cole (Ctrl+V). Se o projeto usa bibliotecas, instale antes em Ferramentas → Gerenciar Bibliotecas (os nomes aparecem acima do código).' });
  s.push({ title: 'Clique em Carregar', text: 'É o botão redondo com a seta para a direita (→), no alto da janela. A IDE compila (confere o código) e envia para a placa. Quando aparecer "Carregamento concluído" (ou "Done uploading"), está pronto!', warn: board === 'esp32' ? 'Se ficar parado em "Connecting…….____", segure o botão BOOT da placa até a porcentagem começar a subir, e então solte.' : board === 'nano' ? 'Erro "avrdude: stk500_getsync" ou "not in sync"? É o bootloader antigo: troque o Processador para "ATmega328P (Old Bootloader)" e carregue de novo.' : 'Erro "avrdude: ser_open" ou "porta ocupada"? Feche o Monitor Serial e outros programas que usam a porta e tente de novo.' });
  s.push({ title: 'Veja funcionar', text: 'No Pisca-pisca, o LED começa a piscar sozinho. Se o projeto escreve mensagens, abra o Monitor Serial (ícone de lupa, no canto de cima à direita) e escolha a mesma velocidade do código (normalmente 9600 ou 115200).' });
  return s;
}
