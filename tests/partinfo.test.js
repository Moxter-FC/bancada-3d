import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PART_INFO } from '../src/catalog/partinfo.js';
import { PARTS_META } from '../src/catalog/parts-meta.js';

test('"O que é isso?" existe para toda peça do catálogo', () => {
  for (const id of Object.keys(PARTS_META)) {
    const i = PART_INFO[id];
    assert.ok(i, id);
    assert.ok(i.what.length > 20 && i.care.length > 20 && i.legs.length >= 1, id);
  }
  for (const id of Object.keys(PART_INFO)) assert.ok(PARTS_META[id], `sobrando: ${id}`);
});
