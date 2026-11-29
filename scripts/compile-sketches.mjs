// Generates every project's sketch for every board and compiles it with arduino-cli.
// Usage: ARDUINO_CLI=path/to/arduino-cli node scripts/compile-sketches.mjs [outDir] [filter]
//   (arduino-cli needs the arduino:avr and esp32:esp32 cores + the libraries listed in the projects)
// Windows + ESP32: keep the arduino-cli data dir on a SHORT path (e.g. `subst X: <dir>` and
//   ARDUINO_DIRECTORIES_DATA=X:/data). The xtensa GCC builds unnormalized include paths that pass
//   the 260-char limit from deep folders and fails with "bits/c++config.h: No such file".
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { PROJECTS, projectBoards } from '../src/catalog/projects.js';
import { buildLayout } from '../src/catalog/layout.js';
import { BOARDS } from '../src/catalog/boards.js';

const CLI = process.env.ARDUINO_CLI || 'arduino-cli';
const OUT = process.argv[2] || 'sketch-build';
const FILTER = process.argv[3] || '';
const FQBN = { uno: 'arduino:avr:uno', nano: 'arduino:avr:nano', esp32: 'esp32:esp32:esp32' };

const jobs = [];
for (const p of PROJECTS) for (const b of projectBoards(p)) {
  const name = `${p.id}_${b}`;
  if (FILTER && !name.includes(FILTER)) continue;
  const L = buildLayout(p, b);
  const B = BOARDS[b];
  const pins = Object.fromEntries(Object.entries(L.pinMap).map(([k, v]) => [k, B.code(v)]));
  const code = p.code(pins, { ...B, esp: !!B.esp });
  const dir = join(OUT, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name + '.ino'), code);
  jobs.push({ name, dir, fqbn: FQBN[b] });
}

function compile(job) {
  return new Promise((res) => {
    const pr = spawn(CLI, ['compile', '--fqbn', job.fqbn, '--warnings', 'default', job.dir], { env: process.env });
    let out = '';
    pr.stdout.on('data', (d) => (out += d));
    pr.stderr.on('data', (d) => (out += d));
    pr.on('close', (code) => res({ ...job, ok: code === 0, out }));
  });
}

const N = Math.max(1, Math.min(6, cpus().length - 1));
const results = [];
const t0 = Date.now();
const log = (r) => process.stdout.write(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}  (${results.length}/${jobs.length})\n`);
// first sketch of each board alone: builds the core cache that parallel jobs would otherwise race on
const queue = [...jobs];
for (const fqbn of new Set(jobs.map((j) => j.fqbn))) {
  const r = await compile(queue.splice(queue.findIndex((j) => j.fqbn === fqbn), 1)[0]);
  results.push(r); log(r);
}
await Promise.all(Array.from({ length: N }, async () => {
  while (queue.length) { const r = await compile(queue.shift()); results.push(r); log(r); }
}));
// one serial retry for failures (rules out parallel-build hiccups)
for (const [i, r] of results.entries()) if (!r.ok) { results[i] = await compile(r); process.stdout.write(`retry ${results[i].ok ? 'ok  ' : 'FAIL'} ${r.name}\n`); }
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} compilaram em ${Math.round((Date.now() - t0) / 1000)} s`);
for (const r of bad) {
  console.log(`\n===== ${r.name} =====`);
  console.log(r.out.split('\n').filter((l) => /error|Error|erro/.test(l)).slice(0, 12).join('\n') || r.out.slice(-1500));
}
process.exit(bad.length ? 1 : 0);
