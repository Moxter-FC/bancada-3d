// "Comece por aqui": 12 projects in order, each one teaches one new thing. Pure (testable in Node).
// Order follows beginner kit booklets (see docs/IDEIAS-PESQUISA.md, section 3).
export const TRAIL_STAGES = [
  { title: 'Luz e botões', steps: [
    { id: 'pisca', lesson: 'O que é uma saída digital: ligar e desligar um pino.' },
    { id: 'semaforo', lesson: 'Vários LEDs em sequência, com tempos diferentes.' },
    { id: 'morse', lesson: 'Sua primeira entrada: ler um botão.' },
  ] },
  { title: 'Som e controle', steps: [
    { id: 'sirene', lesson: 'Fazer som com o buzzer usando tone().' },
    { id: 'dimmer', lesson: 'Entrada analógica (potenciômetro) e PWM para regular o brilho.' },
    { id: 'barra_leds', lesson: 'O laço for: controlar vários LEDs com pouco código.' },
  ] },
  { title: 'Sensores', steps: [
    { id: 'luz_noturna', lesson: 'Seu primeiro sensor: a placa "enxerga" a luz.' },
    { id: 'teremim', lesson: 'Um sensor controlando outra coisa: luz vira som.' },
    { id: 'robo_tchau', lesson: 'Seu primeiro motor (servo) e o sensor de presença.' },
  ] },
  { title: 'Projetos completos', steps: [
    { id: 'lixeira', lesson: 'Sensor de distância + servo: um projeto "de verdade".' },
    { id: 'placar', lesson: 'Mostrar números e textos num display LCD.' },
    { id: 'genius', lesson: 'Junta tudo: LEDs, botões, som e lógica de jogo.' },
  ] },
];

export const TRAIL = TRAIL_STAGES.flatMap((s, si) => s.steps.map((st) => ({ ...st, stage: si, stageTitle: s.title })));

// position of a project in the trail (1-based) or 0
export const trailIndex = (id) => TRAIL.findIndex((t) => t.id === id) + 1;

// done: Set or array of project ids
export function trailProgress(done) {
  const d = new Set(done);
  const steps = TRAIL.map((t, i) => ({ ...t, n: i + 1, done: d.has(t.id) }));
  const next = steps.find((s) => !s.done) || null;
  const doneCount = steps.filter((s) => s.done).length;
  return { steps, next, doneCount, total: TRAIL.length, finished: doneCount === TRAIL.length };
}

// the step after `id` that is not done yet (wraps to the first undone), or null if everything is done
export function nextAfter(id, done) {
  const d = new Set(done);
  const i = TRAIL.findIndex((t) => t.id === id);
  const order = [...TRAIL.slice(i + 1), ...TRAIL.slice(0, Math.max(0, i))];
  return order.find((t) => !d.has(t.id) && t.id !== id) || null;
}
