import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Player } from '@remotion/player';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FPS, LENGTH, PAIRS, GULP, STAMP, beat, token, card } from './reel.js';

// Komposisi Remotion: kata "masukan" ditarik ke mulut Blop, keluar jadi proyek.
function Factory({ layout: L, words }) {
  const frame = useCurrentFrame();
  const tk = token(frame, L), cd = card(frame, L), { f } = beat(frame);
  const belt = (a, b) => `M${a.x},${a.y} Q${(a.x + b.x) / 2},${(a.y + b.y) / 2 - 2 * L.lift} ${b.x},${b.y}`;
  const gulp = f >= GULP && f < GULP + 10 ? 1 + 0.3 * Math.sin(((f - GULP) / 10) * Math.PI) : 1;
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeDasharray: '6 10', strokeDashoffset: -frame * 2, opacity: 0.5 };
  return h(AbsoluteFill, null,
    h('svg', { width: '100%', height: '100%', style: { position: 'absolute', overflow: 'visible' } },
      h('path', { d: belt(L.words[PAIRS[tk.i].word], L.mouth), ...line }),
      h('path', { d: belt(L.mouth, L.out), ...line }),
      h('circle', { cx: L.mouth.x, cy: L.mouth.y, r: L.ring * gulp, fill: 'none', stroke: 'currentColor', strokeWidth: 3, opacity: 0.45 })),
    tk.on && h('span', { className: 'reel-token', style: { transform: `translate(${tk.x}px,${tk.y}px) translate(-50%,-50%) scale(${tk.s})` } }, words[PAIRS[tk.i].word]),
    cd.on && h('figure', {
      className: 'reel-card',
      style: { width: L.card, opacity: 1 - cd.fade, transform: `translate(${cd.x}px,${cd.y}px) translate(-50%,-50%) rotate(${cd.r}deg) scale(${cd.s})` },
    },
      h('img', { src: `/shots/${PAIRS[cd.i].shot}.webp`, alt: '' }),
      h('figcaption', null, PAIRS[cd.i].name, cd.stamp && h('b', null, ' jalan.'))));
}

// Pasang satu player Remotion: diputar hanya saat terlihat dan tidak dalam mode diam.
function mountReel({ host, watch, component, measure, length, blob, onFrame, onPause }) {
  const root = createRoot(host);
  let player = null, visible = false, calm = blob.isCalm(), queued = false;
  function sync() {
    if (!player) return;
    if (visible && !calm) player.play();
    else { player.pause(); onPause?.(); }
  }
  function render() {
    queued = false;
    const props = measure();
    root.render(h(Player, {
      ref: (r) => {
        if (!r || r === player) return;
        player = r;
        if (onFrame) r.addEventListener('frameupdate', (e) => onFrame(e.detail.frame));
        sync();
      },
      component, inputProps: props,
      durationInFrames: length, fps: FPS, compositionWidth: props.layout.w, compositionHeight: props.layout.hgt,
      // Tanpa suara: jam Remotion tidak menunggu AudioContext yang butuh klik pengguna.
      loop: true, controls: false, acknowledgeRemotionLicense: true, initiallyMuted: true, clickToPlay: false, doubleClickToFullscreen: false,
      style: { width: '100%', height: '100%' },
    }));
  }
  new ResizeObserver(() => { if (!queued) { queued = true; requestAnimationFrame(render); } }).observe(watch);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(watch);
  document.addEventListener('calm', (e) => { calm = e.detail; sync(); });
}

export function initReel({ blob }) {
  const pair = document.querySelector('.opening .pair');
  const seam = pair.querySelector('.seam');
  const result = pair.querySelector('.result');
  const spans = [...pair.querySelectorAll('.mess span')];
  const words = spans.map((s) => s.textContent);
  const made = document.createElement('p');
  made.className = 'made';
  made.setAttribute('aria-hidden', 'true');
  result.after(made);
  const host = document.createElement('div');
  host.className = 'reel';
  host.setAttribute('aria-hidden', 'true');
  pair.prepend(host);
  let layout = null, last = -1;

  function measure() {
    const b = pair.getBoundingClientRect();
    const at = (el, fx = 0.5, fy = 0.5) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - b.left + r.width * fx, y: r.top - b.top + r.height * fy };
    };
    const s = seam.getBoundingClientRect();
    const size = Math.round(Math.min(200, Math.max(92, s.width * 0.62)));
    const mouth = at(seam);
    // Di HP kolomnya bertumpuk: kartu mendarat di samping Blop, bukan di bawahnya.
    const out = innerWidth <= 760 ? { x: b.width - size * 0.55, y: mouth.y - size * 0.15 } : at(result, 0.3, 0);
    if (innerWidth > 760) out.y -= size * 0.45;
    layout = { w: Math.max(1, Math.round(b.width)), hgt: Math.max(1, Math.round(b.height)), words: spans.map((s) => at(s)), mouth, out, lift: s.height * 0.16, ring: s.width * 0.2, card: size };
    return { layout, words };
  }

  function tick(frame) {
    const { i, f } = beat(frame);
    spans.forEach((s, k) => s.classList.toggle('is-pulled', f < GULP && k === PAIRS[i].word));
    const phase = f >= STAMP ? 2 : f >= GULP ? 1 : 0;
    if (i * 3 + phase !== last) {
      last = i * 3 + phase;
      if (phase === 1) blob.smile(420);
      if (phase === 2) made.textContent = 'barusan jadi: ' + PAIRS[i].name;
    }
    // Mata Blop mengikuti benda yang sedang bergerak di pabrik.
    const b = pair.getBoundingClientRect(), p = f < GULP ? token(frame, layout) : card(frame, layout);
    blob.setLook({ x: b.left + p.x, y: b.top + p.y });
  }

  mountReel({
    host, watch: pair, component: Factory, measure, length: LENGTH, blob, onFrame: tick,
    onPause: () => { spans.forEach((s) => s.classList.remove('is-pulled')); blob.setLook(null); },
  });
}

// Akuarium arsip: 104 kotak repo diwarnai menurut bahasa; 14 di antaranya ikan yang berenang.
const LANG = [['#f1c84b', 22], ['#ff5b2e', 16], ['#3b6ea8', 11], ['#8a6fd1', 7], ['#2f9e7e', 6], ['#6c8f1f', 6]];
const SWIM = 300;
function Tank({ layout: L }) {
  const frame = useCurrentFrame();
  const { cols, s, w, hgt, total, fish } = L;
  const colors = LANG.flatMap(([c, n]) => Array(n).fill(c));
  const rows = Math.ceil(total / cols);
  const ox = 0, oy = (hgt - rows * s) / 2;
  const tiles = [], swimmers = [];
  for (let k = 0; k < total; k++) {
    const x = ox + (k % cols) * s + s / 2, y = oy + Math.floor(k / cols) * s + s / 2;
    const n = fish.indexOf(k);
    let env = 0;
    if (n >= 0) {
      const f = (frame + n * 9) % SWIM;
      env = Math.min(1, f / 30) * Math.min(1, (SWIM - f) / 30);
      env = env * env * (3 - 2 * env);
      const th = (f / SWIM) * Math.PI * 2;
      const fx = w / 2 + Math.sin(th + n) * w * 0.42, fy = hgt / 2 + Math.sin(th * 2 + n * 1.7) * hgt * 0.32;
      const px = x + (fx - x) * env, py = y + (fy - y) * env;
      const dir = Math.cos(th + n) >= 0 ? 1 : -1;
      swimmers.push(h('g', { key: 'f' + k, transform: `translate(${px},${py}) scale(${dir * (0.7 + 0.6 * env)},${0.7 + 0.6 * env})`, opacity: env },
        h('path', { d: `M${-s * 0.55},0 L${-s * 0.85},${-s * 0.3} L${-s * 0.85},${s * 0.3} Z`, fill: '#15130f' }),
        h('ellipse', { rx: s * 0.55, ry: s * 0.32, fill: '#15130f' }),
        h('circle', { cx: s * 0.28, cy: -s * 0.06, r: s * 0.08, fill: '#fff6de' })));
    }
    tiles.push(h('rect', {
      key: k, x: x - s * 0.4, y: y - s * 0.4, width: s * 0.8, height: s * 0.8, rx: s * 0.18,
      fill: colors[k] || '#fff6de', stroke: '#15130f', strokeWidth: 1.2, opacity: 1 - env * 0.85,
      strokeDasharray: env > 0.5 ? '2 2' : undefined,
    }));
  }
  return h(AbsoluteFill, null, h('svg', { width: w, height: hgt }, tiles, swimmers));
}

export function initArchiveReel({ blob }) {
  const stats = document.querySelector('.archive .stats');
  const host = document.createElement('div');
  host.className = 'tank';
  host.setAttribute('aria-hidden', 'true');
  stats.after(host);
  const total = Number(stats.querySelector('[data-count]').dataset.count);
  const ikan = Number(stats.querySelectorAll('[data-count]')[2].dataset.count);
  // Ikan tersebar merata di antara repo, tidak menumpuk di satu baris.
  const fish = Array.from({ length: ikan }, (_, n) => Math.floor((n + 0.5) * total / ikan));
  mountReel({
    host, watch: host, component: Tank, length: SWIM, blob,
    measure() {
      const w = Math.max(1, Math.round(host.clientWidth)), hgt = Math.max(1, Math.round(host.clientHeight));
      const cols = w < 600 ? 13 : 26;
      return { layout: { w, hgt, cols, s: Math.min(w / cols, hgt / Math.ceil(total / cols)), total, fish } };
    },
  });
}
