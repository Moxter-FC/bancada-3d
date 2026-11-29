// Detailed inventory: LEDs by colour, resistors by value, buzzer type. Pure (testable in Node).
// Rule: pieces without a colour/value filled in count as "any" (wildcards), so a user who never fills
// in the details gets exactly the old behaviour; the more they detail, the more exact "Você tem tudo" gets.
export const VARIANTS = {
  led: [
    { id: 'red', label: 'vermelho', color: '#ff4d4d' }, { id: 'green', label: 'verde', color: '#3ddc84' },
    { id: 'yellow', label: 'amarelo', color: '#ffd23f' }, { id: 'blue', label: 'azul', color: '#4d9bff' },
    { id: 'white', label: 'branco', color: '#f2f2f2' },
  ],
  resistor: [
    { id: '220', label: '220 Ω', hint: 'vermelho, vermelho, marrom' }, { id: '1000', label: '1 kΩ', hint: 'marrom, preto, vermelho' },
    { id: '2000', label: '2 kΩ', hint: 'vermelho, preto, vermelho' }, { id: '10000', label: '10 kΩ', hint: 'marrom, preto, laranja' },
  ],
  buzzer: [
    { id: 'passive', label: 'passivo', hint: 'toca notas e músicas (fundo verde, sem adesivo)' },
    { id: 'active', label: 'ativo', hint: 'só faz um bipe fixo (fundo preto, com adesivo)' },
  ],
};
export const VARIANT_NAME = { led: (v) => `LED ${VARIANTS.led.find((x) => x.id === v)?.label || v}`, resistor: (v) => `Resistor ${VARIANTS.resistor.find((x) => x.id === v)?.label || v}`, buzzer: (v) => `Buzzer ${VARIANTS.buzzer.find((x) => x.id === v)?.label || v}` };

export const ANY = '*'; // "any variant will do"
const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

// what colours/values a project needs on a given board
export function projectVariants(project, boardId) {
  const v = { led: {}, resistor: {}, buzzer: {} };
  for (const bl of project.blocks) {
    if (bl.type === 'led') { inc(v.led, bl.color || 'red'); inc(v.resistor, '220'); }
    if (bl.type === 'rgb') inc(v.resistor, '220', 3);
    if (bl.type === 'ldr') inc(v.resistor, '10000');
    if (bl.type === 'buzzer') inc(v.buzzer, 'passive'); // every sketch here plays notes with tone()
    if (boardId === 'esp32' && bl.type === 'module' && bl.part === 'hcsr04') { inc(v.resistor, '1000'); inc(v.resistor, '2000'); }
  }
  // colour only matters when the project mixes colours (semáforo, Genius…). A lone blinking LED can be any colour.
  if (Object.keys(v.led).length < 2) { const n = Object.values(v.led).reduce((a, b) => a + b, 0); v.led = n ? { [ANY]: n } : {}; }
  return v;
}

// need: { variant: n }, detail: { variant: n } (what the user said they have), total: all pieces of that type.
// Returns the variants still missing after spending the "any" pieces: [{ variant, n }]
export function variantShortage(need, detail = {}, total = 0) {
  const specified = Object.values(detail).reduce((a, b) => a + b, 0);
  let wild = Math.max(0, total - specified);
  const out = [];
  let usedSpecific = 0;
  for (const [variant, n] of Object.entries(need)) {
    if (variant === ANY) continue;
    const own = Math.min(n, detail[variant] || 0);
    let short = n - own;
    const use = Math.min(wild, short);
    wild -= use; short -= use; usedSpecific += own;
    if (short > 0) out.push({ variant, n: short });
  }
  // "any" pieces: whatever is left over, specified or not
  if (need[ANY]) {
    const left = wild + Math.max(0, specified - usedSpecific);
    if (need[ANY] > left) out.push({ variant: ANY, n: need[ANY] - left });
  }
  return out;
}
