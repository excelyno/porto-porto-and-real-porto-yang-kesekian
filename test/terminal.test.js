import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../src/terminal.js';

const page = { projects: [{ name: 'Kerjo', what: 'lowongan', href: '#kerjo' }, { name: 'SortViz', what: 'sorting', href: 'https://github.com/excelyno/x' }], who: 'aku', mail: 'm@x' };

test('open mencocokkan nama atau awalannya, tanpa peduli huruf besar', () => {
  assert.deepEqual(run('open sortviz', page)[0], { go: 'https://github.com/excelyno/x' });
  assert.deepEqual(run('OPEN ker', page)[0], { go: '#kerjo' });
  assert.match(run('open ikan', page)[0], /tidak ada/);
});

test('cd ke bagian yang ada, menolak yang tidak ada', () => {
  assert.deepEqual(run('cd kontak', page), [{ go: '#kontak' }]);
  assert.deepEqual(run('cd', page), [{ go: '#atas' }]);
  assert.match(run('cd dapur', page)[0], /tidak ada bagian/);
});

test('perintah asing dan baris kosong', () => {
  assert.deepEqual(run('   ', page), []);
  assert.match(run('vim', page)[0], /tidak dikenal/);
  assert.equal(run('ls', page).length, 2);
});
