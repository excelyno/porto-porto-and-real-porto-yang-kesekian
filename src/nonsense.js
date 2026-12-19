import gsap from 'gsap';
import { speedLabel, dodgeState, nextAbout } from './logic.js';

const $ = (s) => document.querySelector(s);

export function initSpeedometer() {
  const big = $('[data-speed-num]'), label = $('[data-speed-label]');
  let lastY = scrollY, lastT = performance.now(), v = 0, lastPaint = 0, shown = -1;
  const loop = (now) => {
    const dt = now - lastT;
    if (dt > 0) {
      v = v * 0.85 + ((scrollY - lastY) / dt) * 1000 * 0.15;
      lastY = scrollY; lastT = now;
    }
    const n = Math.round(Math.abs(v) < 5 ? 0 : Math.abs(v));
    if (now - lastPaint > 120 && n !== shown && !document.hidden) {
      shown = n;
      big.textContent = n.toLocaleString('id-ID');
      label.textContent = speedLabel(n);
      lastPaint = now;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

export function initDodge({ reduce, blob }) {
  const btn = $('[data-dodge]'), zone = btn.parentElement, msg = $('[data-dodge-msg]');
  msg.setAttribute('aria-live', 'polite');
  const lines = ['Dia kabur.', 'Kabur lagi. Jangan menyerah.', 'Hampir kena…'];
  let attempts = 0;

  btn.addEventListener('pointerenter', (e) => {
    // Hanya mouse yang dikerjai. Sentuhan, keyboard, dan gerak-dikurangi langsung boleh menekan.
    if (dodgeState(attempts, reduce || blob?.isCalm() || e.pointerType !== 'mouse') !== 'flee') return;
    attempts++;
    const maxX = Math.max(0, zone.clientWidth - btn.offsetWidth);
    const maxY = Math.max(0, zone.clientHeight - btn.offsetHeight - 16);
    gsap.to(btn, { x: gsap.utils.random(0, maxX), y: gsap.utils.random(-16, maxY), rotation: gsap.utils.random(-12, 12), duration: 0.35, ease: 'back.out(2)' });
    msg.textContent = lines[attempts - 1];
    if (dodgeState(attempts, false) === 'surrender') {
      btn.textContent = 'Oke, aku capek. Tekan saja.';
      gsap.to(btn, { rotation: 0, duration: 0.4, delay: 0.4 });
    }
  });

  btn.addEventListener('click', () => {
    msg.textContent = 'Sudah kubilang jangan. Sekarang Blop ngambek.';
    btn.textContent = 'Jangan ditekan (lagi)';
    blob?.sulk();
  });
}

export function initGravity({ reduce, lenis }) {
  const btn = $('[data-gravity]');
  if (reduce) {
    btn.disabled = true;
    btn.textContent = 'Gravitasi dikunci (gerak dikurangi aktif)';
    return;
  }
  let fallen = [];
  const off = () => {
    const pick = 'main h2, main h3, main p, main li, main pre, main .btn, .menu a, .foot p';
    fallen = [...document.querySelectorAll(pick)].filter((el) => {
      if (el === btn || el.contains(btn)) return false;
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight && r.width > 0;
    });
    lenis?.stop();
    document.documentElement.classList.add('no-gravity');
    fallen.forEach((el) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { y: innerHeight - r.bottom - gsap.utils.random(0, 24), rotation: gsap.utils.random(-28, 28), duration: gsap.utils.random(0.8, 1.5), ease: 'bounce.out' });
    });
    btn.textContent = 'Nyalakan gravitasi';
    btn.setAttribute('aria-pressed', 'true');
  };
  const on = () => {
    gsap.to(fallen, { y: 0, rotation: 0, duration: 0.6, ease: 'power3.out', clearProps: 'transform' });
    fallen = [];
    lenis?.start();
    document.documentElement.classList.remove('no-gravity');
    btn.textContent = 'Matikan gravitasi';
    btn.setAttribute('aria-pressed', 'false');
  };
  btn.addEventListener('click', () => (fallen.length ? on() : off()));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && fallen.length) on(); });
}

export function initAbout({ reduce }) {
  // Kalimat yang diketik ulang disembunyikan dari pembaca layar; hasil akhirnya diumumkan sekali lewat live.
  const el = $('[data-about]'), btn = $('[data-about-next]'), live = $('[data-about-live]');
  let i = 0, busy = false;

  // Menghapus lalu mengetik ulang, seperti seseorang yang tidak yakin dengan dirinya.
  const rewrite = (announce) => {
    if (busy) return;
    i++;
    const text = nextAbout(i);
    if (announce) live.textContent = text;
    if (reduce || document.documentElement.classList.contains('calm')) { el.textContent = text; return; }
    busy = true;
    let s = el.textContent;
    const del = setInterval(() => {
      s = s.slice(0, -2);
      el.textContent = s;
      if (s.length > 0) return;
      clearInterval(del);
      let n = 0;
      const type = setInterval(() => {
        el.textContent = text.slice(0, ++n);
        if (n < text.length) return;
        clearInterval(type);
        busy = false;
      }, 28);
    }, 14);
  };
  btn.addEventListener('click', () => rewrite(true));
  // Setiap kali bagian ini muncul lagi, kalimatnya berubah sendiri (sekali, bukan berulang terus).
  if (!reduce) {
    let seen = false;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { if (seen) rewrite(false); seen = true; }
    }, { threshold: 0.6 }).observe(el);
  }
}
