import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function initScroll() {
  const lenis = new Lenis({ lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.addEventListener('calm', e => { lenis.options.smoothWheel = !e.detail; });
  return lenis;
}

export function initWorks({ lenis, blob }) {
  const section = document.querySelector('.works');
  const works = [...section.querySelectorAll('.work')];
  const counter = section.querySelector('[data-work-index]');
  const root = document.documentElement;
  let current = -1, pin;

  function show(i, animate = true) {
    if (current === i) return;
    const dir = i > current ? 1 : -1;
    current = i;
    const next = works[i];
    works.forEach(work => work.classList.toggle('is-on', work === next));
    if (animate && !blob.isCalm()) {
      gsap.fromTo(next.querySelectorAll('.side'), { opacity: 0, y: 60 * dir },
        { opacity: 1, y: 0, duration: .55, stagger: .08, ease: 'power3.out', overwrite: true });
    }
    counter.textContent = i + 1;
    if (pin?.isActive) activate();
  }
  function activate() {
    root.style.setProperty('--bg', works[current].dataset.bg);
    blob.dock('work');
    blob.setShape(works[current].dataset.shape);
  }
  function release() {
    root.style.removeProperty('--bg');
    blob.dock(null);
    blob.setShape('blob');
  }
  // Recheck the actual text height on orientation, zoom and font changes.
  function layout() {
    if (pin?.isActive) release();
    pin?.kill();
    pin = null;
    current = -1;
    const sides = section.querySelectorAll('.side');
    gsap.killTweensOf(sides);
    gsap.set(sides, { clearProps: 'opacity,transform' });
    section.classList.remove('pinned');
    if (innerHeight < 560 || blob.isCalm()) return;
    section.classList.add('pinned');
    if (works.some(w => w.scrollHeight > section.clientHeight + 1 || w.scrollWidth > section.clientWidth + 1)) {
      section.classList.remove('pinned');
      return;
    }
    show(0, false);
    pin = ScrollTrigger.create({
      trigger: section, start: 'top top', end: () => '+=' + section.offsetHeight * works.length,
      pin: true, refreshPriority: 2,
      onUpdate: self => show(Math.min(works.length - 1, Math.floor(self.progress * works.length))),
      onToggle: self => self.isActive ? activate() : release(),
    });
    if (pin.isActive) activate();
  }
  layout();
  const rebuild = gsap.delayedCall(.16, () => {
    layout();
    ScrollTrigger.refresh();
  }).pause();
  addEventListener('resize', () => rebuild.restart());
  document.addEventListener('calm', () => rebuild.restart());

  function navigate(hash, instant = false) {
    const skipFlight = hash === '#lintasan' && !document.querySelector('.passage').offsetHeight;
    const target = document.getElementById(skipFlight ? 'tur' : hash.slice(1));
    if (!target) return;
    const i = works.indexOf(target);
    let y = target;
    if (pin && (target === section || i >= 0)) {
      y = pin.start + (Math.max(0,i) + .5) / works.length * (pin.end - pin.start);
    }
    const gallery = ScrollTrigger.getById('experiments');
    if (gallery && target === gallery.trigger) y = gallery.start + 4;
    const distance = typeof y === 'number' ? y - scrollY : target.getBoundingClientRect().top;
    // Long jumps should not fast-forward the entire ride.
    const immediate = instant || blob.isCalm() || Math.abs(distance) > 3 * innerHeight;
    lenis.scrollTo(y, { immediate, onComplete: () => {
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }});
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.pushState(null, '', a.hash);
    navigate(a.hash);
  });
  addEventListener('hashchange', () => navigate(location.hash, true));
  document.fonts.ready.then(() => requestAnimationFrame(() => {
    layout();
    ScrollTrigger.refresh();
    if (location.hash) navigate(location.hash, true);
  }));
}
