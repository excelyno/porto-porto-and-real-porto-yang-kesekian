import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speedLabel, dodgeState, nextAbout, ABOUT } from '../src/logic.js';

test('tombol kabur: keyboard selalu menyerah', () => {
  assert.equal(dodgeState(0, true), 'surrender');
});
test('tombol kabur: kabur dulu, menyerah setelah 3 kali', () => {
  assert.equal(dodgeState(0, false), 'flee');
  assert.equal(dodgeState(2, false), 'flee');
  assert.equal(dodgeState(3, false), 'surrender');
  assert.equal(dodgeState(9, false), 'surrender');
});
test('about berputar', () => {
  assert.equal(nextAbout(ABOUT.length), nextAbout(0));
  assert.equal(nextAbout(-1), nextAbout(ABOUT.length - 1));
});
test('speedometer', () => {
  assert.match(speedLabel(0), /diam/);
  assert.notEqual(speedLabel(300), speedLabel(9000));
  assert.match(speedLabel(NaN), /diam/);
});
