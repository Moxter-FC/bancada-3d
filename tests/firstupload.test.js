import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstUploadSteps, ESP32_URL } from '../src/catalog/firstupload.js';
import { BOARDS } from '../src/catalog/boards.js';

test('guia do primeiro upload para cada placa', () => {
  for (const b of Object.keys(BOARDS)) {
    const s = firstUploadSteps(b);
    assert.ok(s.length >= 7, b);
    for (const st of s) assert.ok(st.title && st.text.length > 30, `${b}: ${st.title}`);
    assert.ok(s.some((x) => /Carregar/.test(x.title)), b);
  }
  assert.ok(firstUploadSteps('esp32').some((x) => x.text.includes(ESP32_URL) ));
  assert.ok(firstUploadSteps('esp32').some((x) => /BOOT/.test(x.warn || '')));
  assert.ok(firstUploadSteps('nano').some((x) => /Old Bootloader/.test(x.text + (x.warn || ''))));
  assert.ok(!firstUploadSteps('uno').some((x) => x.text.includes(ESP32_URL)));
});
