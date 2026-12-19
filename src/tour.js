import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './gallery.css';

gsap.registerPlugin(ScrollTrigger);

export function initTour({ blob, lenis }) {
  const section = document.querySelector('.tour');
  const stage = section.querySelector('.stage');
  const head = section.querySelector('.tour-head');
  const nav = head.querySelector('.tour-nav');
  const note = head.querySelector('p');
  const intro = note.textContent;
  const floor = section.querySelector('.tour-floor');
  const cards = [...section.querySelectorAll('.card')];
  const n = cards.length;
  const count = document.createElement('span');
  count.className = 'tour-count';
  count.setAttribute('aria-live', 'polite');
  nav.firstElementChild.after(count);
  const caption = document.createElement('div');
  caption.className = 'tour-caption';
  let pin, front = -1, spread = 0;

  function select(i) {
    if (i === front) return;
    front = i;
    note.textContent = cards[i].dataset.say;
    count.textContent = (i+1) + ' / ' + n;
    nav.querySelector('[data-tour-step="-1"]').setAttribute('aria-disabled', String(i === 0));
    nav.querySelector('[data-tour-step="1"]').setAttribute('aria-disabled', String(i === n-1));
    cards.forEach((card, k) => {
      card.classList.toggle('is-front', k === i);
      // Kartu yang membelakangi tidak bisa di-Tab, tapi tetap terbaca pembaca layar (bukan inert).
      card.querySelectorAll('a').forEach((a) => (k === i ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')));
    });
    if (pin?.isActive && !blob.isCalm()) blob.smile(650);
  }

  // Rest at the center of each print. Mouse, touch, keyboard and reverse
  // scroll all sample the same pose, without a second tween chasing Lenis.
  function paint(self) {
    const raw = gsap.utils.clamp(0, n-1, self.progress * n - .5);
    const t = gsap.utils.clamp(0, 1, (raw % 1 - .16) / .68);
    const position = Math.floor(raw) + t * t * (3 - 2*t);
    select(Math.round(position));
    cards.forEach((card, i) => {
      const delta = i - position;
      const d = Math.abs(delta);
      card.style.visibility = d < 1.65 ? 'visible' : 'hidden';
      if (d >= 1.65) return;
      const side = Math.sign(delta);
      const bend = Math.min(1, d);
      const depth = 510 * d;
      // Compensate for perspective so the outer edges stay inside the stage.
      const shift = side * spread * bend * (1 + depth / 1500);
      const yaw = -side * bend * 48;
      card.style.opacity = Math.min(1, (1.65 - d) / .65);
      card.style.transform = `translate3d(${shift}px,0,${-depth}px) rotateY(${yaw}deg)`;
    });
    if (self.isActive) {
      blob.setHop(Math.sin(t * Math.PI) * 9);
      blob.setLook({ x: innerWidth/2 + self.direction * spread * Math.sin(t*Math.PI), y: innerHeight * .4 });
    }
  }

  function release() {
    blob.dock(null);
    blob.setLook(null);
    blob.setHop(0);
  }
  function reset() {
    if (pin?.isActive) release();
    pin?.kill();
    pin = null;
    front = -1;
    section.classList.remove('is-3d');
    head.insertBefore(note, nav);
    stage.append(floor);
    caption.remove();
    note.style.minHeight = '';
    note.textContent = intro;
    cards.forEach(card => {
      card.classList.remove('is-front');
      card.querySelectorAll('a').forEach((a) => a.removeAttribute('tabindex'));
      for (const key of ['visibility','opacity','transform','height']) card.style[key] = '';
    });
  }

  function layout() {
    reset();
    if (blob.isCalm() || innerHeight < 560) return;
    section.classList.add('is-3d');
    caption.append(floor, note);
    section.append(caption);
    count.textContent = '1 / ' + n;
    const longest = Math.max(...cards.map(card => {
      note.textContent = card.dataset.say;
      return note.offsetHeight;
    }));
    note.style.minHeight = longest + 'px';
    const tallest = Math.max(...cards.map(card => card.offsetHeight));
    if (tallest + 14 > stage.clientHeight) {
      reset();
      return;
    }
    const width = cards[0].offsetWidth;
    spread = Math.min(stage.clientWidth * .36, stage.clientWidth / 2 - width * .29 - 4);
    cards.forEach(card => { card.style.height = tallest + 'px'; });
    pin = ScrollTrigger.create({
      id:'experiments', trigger: section, start: 'top top',
      end: () => '+=' + section.offsetHeight * n * .52,
      pin: true, refreshPriority: 1,
      onRefresh: paint, onUpdate: paint,
      onToggle(self) {
        if (!self.isActive) return release();
        blob.dock('tour');
        blob.setShape('blob');
        paint(self);
      },
    });
    if (pin.isActive) {
      blob.dock('tour');
      blob.setShape('blob');
    }
    paint(pin);
  }

  function go(i) {
    if (!pin || i < 0 || i >= n) return;
    lenis.scrollTo(pin.start + ((i + .5) / n) * (pin.end - pin.start), { duration: .65 });
  }
  nav.addEventListener('click', e => {
    const btn = e.target.closest('[data-tour-step]');
    if (btn) go(front + Number(btn.dataset.tourStep));
  });
  section.addEventListener('keydown', e => {
    if (!pin || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === 'ArrowRight';
    nav.querySelector(next ? '[data-tour-step="1"]' : '[data-tour-step="-1"]').focus({ preventScroll:true });
    go(front + (next ? 1 : -1));
  });

  layout();
  const rebuild = gsap.delayedCall(.18, () => {
    layout();
    ScrollTrigger.refresh();
  }).pause();
  // A phone's address bar changes innerHeight while scrolling, even though
  // the stage uses a stable 100svh. Keep the active pin in that case.
  let lastWidth = innerWidth, lastHeight = innerHeight;
  addEventListener('resize', () => {
    if (innerWidth === lastWidth && matchMedia('(pointer: coarse)').matches &&
        Math.abs(innerHeight - lastHeight) < 150) return;
    lastWidth = innerWidth;
    lastHeight = innerHeight;
    rebuild.restart();
  });
  document.addEventListener('calm', () => rebuild.restart());
  if (document.fonts.status === 'loading') document.fonts.ready.then(() => rebuild.restart());
}
