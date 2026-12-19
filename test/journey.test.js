import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Group, Vector3 } from 'three';
import { aim, flightDepth, framing, placeExhibit, stops, printDepth } from '../src/camera.js';
import { SHAPES } from '../src/shapes.js';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('setiap tujuan navigasi unik dan tersedia', () => {
  const ids = [...page.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [,id] of page.matchAll(/(?:href="#|aria-labelledby=")([^"]+)"/g)) assert.ok(ids.includes(id), id);
});
test('lima karya kembali memakai bentuk maskot asli', () => {
  const shapes = [...page.matchAll(/class="work"[^>]*data-shape="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(shapes, ['kerjo','nodus','hand','sprout','megaphone']);
  for (const shape of shapes) assert.ok(SHAPES[shape]);
});
const layout = [0,4,8.7,13.7,14.7,15.7,16.7];
test('urutan adegan mengikuti dokumen', () => {
  let prev = -1;
  for (const [selector] of stops) {
    const index = page.indexOf('class="' + selector.slice(1) + '"');
    assert.ok(index > prev, selector);
    prev = index;
  }
});
test('kamera melewati tiap bab tanpa melompat atau berbalik', () => {
  const depth = y => flightDepth(layout.map(top => (top-y)*800));
  let last = 0;
  for (let y=-1; y<18; y+=.01) {
    assert.ok(depth(y)>=last && depth(y)-last<.2);
    last = depth(y);
  }
  layout.forEach((top,i) => assert.equal(depth(top), stops[i][1]));
  assert.equal(last,stops.at(-1)[1]);
});
test('sudut cetakan tetap di layar sepanjang lintasan Three.js', () => {
  const camera = new PerspectiveCamera();
  const panel = new Group();
  const point = new Vector3();
  for (const [w,h] of [[320,568],[390,844],[768,1024],[1024,600],[1440,900],[1920,1080],[2560,1080]]) {
    for (let y=0;y<17;y+=.025) {
      const view = framing(layout.map(top=>h*(top-y)),w,h);
      aim(camera,view,w,h);
      for (let i=0;i<7;i++) {
        placeExhibit(panel,printDepth(i),i%2?-1:1,view.z);
        if (!panel.visible) continue;
        panel.updateMatrixWorld();
        for (const x of [-1.68,1.68]) for (const y of [-1.095,1.095]) {
          point.set(x,y,.07).applyMatrix4(panel.matrixWorld).project(camera);
          assert.ok(Math.abs(point.x)<.96 && Math.abs(point.y)<.96, w+'x'+h+' at '+view.z);
        }
      }
    }
  }
});
