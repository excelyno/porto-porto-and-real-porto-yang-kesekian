import { animate, inView, hover } from 'motion';

const spring = { type: 'spring', stiffness: 260, damping: 18 };

// Tombol dan tautan magnetik: tertarik ke kursor, memantul balik saat ditinggal.
export function initMagnets() {
  document.querySelectorAll('[data-magnet]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      animate(el, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4 }, spring);
    });
    el.addEventListener('pointerleave', () => animate(el, { x: 0, y: 0 }, spring));
  });
}

// Judul bagian muncul saat masuk layar. Yang sudah terlihat saat dimuat tidak disembunyikan.
export function initReveals() {
  document.querySelectorAll('main section > h2.ts-title').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.style.opacity = '0';
    inView(el, () => { animate(el, { opacity: [0, 1], y: [48, 0] }, { duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }); }, { amount: 0.3 });
  });
}

// Kata-kata "masukan" di pembuka menggeliat saat disentuh kursor.
export function initMess() {
  hover('.mess span', (el) => {
    animate(el, { scale: 1.15, rotate: Math.random() * 30 - 15 }, spring);
    return () => animate(el, { scale: 1, rotate: 0 }, spring);
  });
}

// Efek halo: cahaya lembut yang mengikuti kursor di kartu dan baris indeks
export function initHalo() {
  document.querySelectorAll('[data-halo]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}
