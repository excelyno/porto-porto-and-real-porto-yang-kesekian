import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beat, token, card, LENGTH, GULP, STAMP, PAIRS } from '../src/reel.js';

const L = { words: PAIRS.map((_, i) => ({ x: i * 10, y: 0 })), mouth: { x: 500, y: 300 }, out: { x: 900, y: 100 }, lift: 0 };

test('linimasa berulang mulus dan tiap kata kebagian satu ketukan', () => {
  assert.deepEqual(beat(0), { i: 0, f: 0 });
  assert.deepEqual(beat(LENGTH), beat(0));
  assert.deepEqual(beat(-1), beat(LENGTH - 1));
  assert.equal(new Set(Array.from({ length: LENGTH }, (_, f) => beat(f).i)).size, PAIRS.length);
});

test('kata berangkat dari tempatnya, ditelan di mulut, lalu kartu mendarat di keluaran', () => {
  const start = token(54 * 2, L);
  assert.equal(start.x, L.words[2].x);
  const eaten = token(54 * 2 + GULP, L);
  assert.equal(eaten.on, false);
  assert.equal(card(GULP, L).on, false);
  const landed = card(STAMP, L);
  assert.ok(landed.stamp && Math.abs(landed.x - L.out.x) < 1e-9 && Math.abs(landed.y - L.out.y) < 1e-9);
});
