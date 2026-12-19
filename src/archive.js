import gsap from 'gsap';
import { animate, inView } from 'motion';
import repos from './repos.json';

// Dua baris deskripsi repo asli yang berjalan berlawanan arah, plus angka yang menghitung naik.
export function initArchive() {
  const rows = [...document.querySelectorAll('.marquee-row')];
  const half = Math.ceil(repos.descs.length / 2);
  const groups = [repos.descs.slice(0, half), repos.descs.slice(half)];
  const loops = rows.map((row, r) => {
    const html = groups[r].map((d) => `<span><b>${esc(d.n)}</b>“${esc(d.d)}”</span>`).join('');
    row.innerHTML = html + html; // dua kali supaya putarannya tanpa sambungan
    return gsap.fromTo(row, { xPercent: r ? -50 : 0 }, { xPercent: r ? 0 : -50, duration: 90 + r * 20, ease: 'none', repeat: -1 });
  });
  const marquee = document.querySelector('.marquee');
  marquee.addEventListener('pointerenter', () => loops.forEach((l) => l.pause()));
  let calm = false, onScreen = false;
  const sync = () => loops.forEach((l) => (calm || !onScreen ? l.pause() : l.play()));
  document.addEventListener('calm', (e) => { calm = e.detail; sync(); });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(marquee);
  marquee.addEventListener('pointerleave', sync);

  document.querySelectorAll('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count);
    inView(el, () => { animate(0, to, { duration: 1.4, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => { el.textContent = Math.round(v); } }); }, { amount: 0.6 });
  });
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
