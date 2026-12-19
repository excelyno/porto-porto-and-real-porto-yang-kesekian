import { initScroll, initWorks } from './scroll.js';
import { SHAPES } from './shapes.js';
import { initTerminal } from './terminal.js';
import { initSpeedometer, initDodge, initGravity, initAbout } from './nonsense.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ikon diam untuk mode tanpa gerak (dan sebagai cadangan).
document.querySelectorAll('path[data-shape]').forEach((p) => p.setAttribute('d', SHAPES[p.dataset.shape]));


initSpeedometer();

let lenis = null, blob = null;
// Preferensi gerak berubah saat halaman terbuka: muat ulang supaya mode yang benar dipakai.
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());

if (!reduce) try {
  const [{ initBlob }, { playIntro }, { initTour }, { initArchive }, ui] = await Promise.all([
    import('./blob.js'), import('./intro.js'), import('./tour.js'), import('./archive.js'), import('./ui.js'),
  ]);
  document.documentElement.classList.add('motion');
  lenis = initScroll();
  blob = initBlob();
  initWorks({ lenis, blob });
  initTour({ lenis, blob });
  initArchive();
  // Pabrik Remotion di pembuka dimuat terpisah: React tidak menahan Blop dan scroll.
  import('./hero-reel.js').then(({ initReel, initArchiveReel }) => { initReel({ blob }); initArchiveReel({ blob }); }).catch((e) => console.warn('Animasi pembuka tidak tersedia.', e));
  ui.initHalo();
  ui.initMess();
  ui.initMagnets();

  const journey = document.querySelector('.journey');
  function updateLinks() {
    const active = !blob.isCalm() && !journey.classList.contains('no-flight');
    document.querySelectorAll('[data-ride]').forEach(link => {
      link.href = active ? '#lintasan' : '#tur';
      link.textContent = link.classList.contains('ride')
        ? (active ? 'Terbang bareng Blop ↓' : 'Ke rak eksperimen ↓')
        : (active ? 'Tur 3D' : 'Tur');
    });
  }
  new MutationObserver(updateLinks).observe(journey,{attributes:true,attributeFilter:['class']});
  document.addEventListener('calm', updateLinks);
  updateLinks();
  let loading;
  function loadFlight() {
    if (loading || blob.isCalm()) return;
    observer.disconnect();
    loading = import('./flight.js').then(({ initFlight }) => initFlight(blob)).catch(error => {
      journey.classList.add('no-flight');
      console.warn('Tampilan 3D tidak tersedia.', error);
    });
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) loadFlight();
  }, { rootMargin: '150% 0px' });
  observer.observe(journey);
  document.querySelectorAll('[data-ride]').forEach(link => {
    link.addEventListener('pointerenter', loadFlight);
    link.addEventListener('focus', loadFlight);
    link.addEventListener('click', loadFlight);
  });
  if (location.hash === '#lintasan') loadFlight();
  document.addEventListener('calm', e => { if (!e.detail) loadFlight(); });

  const pause = document.querySelector('[data-calm]');
  pause.hidden = false;
  pause.addEventListener('click', () => {
    const calm = pause.getAttribute('aria-pressed') !== 'true';
    pause.setAttribute('aria-pressed', String(calm));
    pause.textContent = calm ? 'Gerakkan lagi' : 'Diamkan gerak';
    document.documentElement.classList.toggle('calm',calm);
    blob.setCalm(calm);
    document.dispatchEvent(new CustomEvent('calm', { detail: calm }));
  });

  playIntro({ blob, lenis });
} catch (err) {
  // Animasi gagal dimuat: halaman tetap utuh dalam versi diam.
  document.documentElement.classList.remove('motion');
  console.error(err);
}

// Terminal jalan di semua mode, termasuk tanpa animasi.
initTerminal({
  blob,
  go(hash) {
    const el = document.querySelector(hash);
    if (!el) return;
    history.pushState(null, '', hash);
    if (lenis) lenis.scrollTo(el); else el.scrollIntoView();
    // Fokus ikut pindah, supaya pengguna keyboard melanjutkan dari bagian tujuan.
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  },
});
initDodge({ reduce, blob });
initGravity({ reduce, lenis });
initAbout({ reduce });
