import './mascot.css';
import gsap from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { SHAPES } from './shapes.js';

gsap.registerPlugin(MorphSVGPlugin);

export function initBlob() {
  const el = document.getElementById('blob');
  const body = document.getElementById('blob-body');
  const eyes = document.getElementById('blob-eyes');
  const mouth = document.getElementById('blob-mouth');
  const halo = document.getElementById('blob-halo');
  const bubble = document.getElementById('bubble');
  const hero = document.querySelector('[data-dock="hero"]');
  const floor = document.querySelector('.tour-floor');
  let docked = null, hop = 0, lookAt = null;
  const setShape = name => gsap.to(body, {
    morphSVG: SHAPES[name] || SHAPES.blob, duration: calm ? 0 : .9,
    ease: 'elastic.out(1, .55)', overwrite: 'auto',
  });
  let mouse = null, greeting = false, calm = false;
  let x = 0, y = 0, size = 0;
  let base = parseFloat(getComputedStyle(el).width);
  new ResizeObserver(([entry]) => { base = entry.contentRect.width; }).observe(el);

  const idle = [
    gsap.to(body, { scaleX: 1.035, scaleY: 0.965, transformOrigin: '50% 60%', duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true }),
    gsap.timeline({ repeat: -1, repeatDelay: 2.8, paused: true })
      .to(eyes, { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.08 })
      .to(eyes, { scaleY: 1, duration: 0.12 }),
  ];

  const clamp = gsap.utils.clamp;
  const reading = 'a,button,input,summary,label,h1,h2,h3,p,li,dd,dt,pre,.card';
  let follow = null;
  let direction = 0;
  const refresh = () => { follow = null; };
  const leave = () => { mouse = null; refresh(); };
  addEventListener('pointermove', e => {
    mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
    refresh();
  }, { passive: true });
  addEventListener('scroll', refresh, { passive:true });
  addEventListener('resize', leave);
  addEventListener('blur', leave);
  document.addEventListener('pointerleave', leave);
  document.addEventListener('keydown', e => { if (e.key === 'Tab') leave(); });

  // Prefer the last clear direction, then try adjacent positions. This avoids
  // flipping across the pointer each time it crosses an edge threshold.
  function nearPointer() {
    const width = Math.min(100, innerWidth * .19, innerHeight * .18);
    const radius = width * .5 + 9;
    for (const offset of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const index = (direction + offset + 8) % 8;
      const angle = (index + 1) * Math.PI / 4;
      const cx = mouse.x + Math.cos(angle) * (radius + 34);
      const cy = mouse.y + Math.sin(angle) * (radius + 34);
      if (cx < radius || cy < radius || cx > innerWidth - radius || cy > innerHeight - radius) continue;
      if (document.elementFromPoint(cx, cy)?.closest(reading)) continue;
      direction = index;
      return { x: cx, y: cy, size: width };
    }
    // In dense text the smaller companion steps aside to leave the line visible.
    return { x: mouse.x + (mouse.x > innerWidth / 2 ? -44 : 44),
      y: mouse.y + (mouse.y > innerHeight / 2 ? -58 : 58), size: width * .54, opacity: .35 };
  }

  function target() {
    if (docked === 'tour') {
      const r = floor.getBoundingClientRect();
      return { x: r.left + r.width/2, y: r.top + r.height/2 - clamp(0, 10, hop), size: innerWidth <= 760 ? 66 : 86 };
    }
    const seam = docked === 'work' && document.querySelector('.work.is-on .seam');
    if (seam) {
      const r = seam.getBoundingClientRect();
      return { x: r.left + r.width/2, y: r.top + r.height/2, size: .85 * r.width };
    }
    if (mouse && !calm) return follow ??= nearPointer();
    const r = hero.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) {
      return { x: r.left + r.width/2, y: r.top + r.height/2, size: .7 * r.width };
    }
    const small = innerWidth <= 760;
    const offset = small ? 32 : 51;
    const corner = document.elementFromPoint(innerWidth - offset, innerHeight - offset);
    return { x: innerWidth - offset, y: innerHeight - offset, size: small ? 48 : 76,
      opacity: corner?.closest(reading) ? .15 : 1 };
  }

  let eyeX = 0, eyeY = 0, opacity = 1;
  const moveEyes = gsap.quickSetter(eyes, 'x');
  const raiseEyes = gsap.quickSetter(eyes, 'y');
  el.style.visibility = 'hidden';
  gsap.ticker.add((_, dt) => {
    if (greeting || !base) return;
    const dest = target();
    const lag = calm || !size ? 0 : Math.exp(-dt / (docked ? 72 : 128));
    size = Math.min(innerWidth - 12, innerHeight - 12, dest.size + (size - dest.size) * lag);
    const margin = size / 2 + 5;
    x = clamp(margin, innerWidth - margin, dest.x + (x - dest.x) * lag);
    y = clamp(margin, innerHeight - margin, dest.y + (y - dest.y) * lag);
    const tilt = calm ? 0 : clamp(-12, 12, (dest.x-x) * .05);
    opacity += ((dest.opacity ?? 1) - opacity) * (1 - lag);
    el.style.opacity = opacity.toFixed(2);
    el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${tilt}deg) scale(${size / base})`;
    el.style.visibility = 'visible';
    const look = lookAt || mouse;
    const speed = calm ? 1 : 1 - Math.exp(-dt / 66);
    eyeX += ((look && !calm ? clamp(-7,7,(look.x - x) / 26) : 0) - eyeX) * speed;
    eyeY += ((look && !calm ? clamp(-7,7,(look.y - y) / 26) : 0) - eyeY) * speed;
    moveEyes(eyeX);
    raiseEyes(eyeY);
  });

  function flash(part, seconds) {
    gsap.fromTo(part, { opacity: 1 }, { opacity: 0, delay: seconds, duration: .2, overwrite: true });
  }

  function greet() {
    greeting = true;
    bubble.textContent = 'Hai, aku Blop!';
    x = innerWidth / 2;
    y = innerHeight * .48;
    size = Math.min(220, innerHeight * .38, innerWidth * .6);
    const scale = size / base;
    el.style.transform = `translate(50vw,48vh) translate(-50%,-50%) scale(${scale})`;
    el.style.visibility = 'visible';
    return gsap.timeline()
      .from(body, { scale: 0, transformOrigin: '50% 75%', duration: 0.48, ease: 'back.out(2.4)' }, 0)
      .from(eyes, { opacity: 0, duration: 0.15 }, 0.18)
      .fromTo(halo, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.24 }, 0.34)
      .to(mouth, { opacity: 1, duration: 0.15 }, 0.36)
      .fromTo(bubble, { x: '50vw', xPercent: -50, y: innerHeight * 0.48 - scale * base * 0.62 - bubble.offsetHeight, scale: 0.7, autoAlpha: 0 },
        { scale: 1, autoAlpha: 1, ease: 'back.out(2)', duration: 0.24 }, 0.4)
      .to(bubble, { autoAlpha: 0, duration: 0.16 }, 1.52);
  }

  function greetDone() {
    greeting = false;
    gsap.set(body, { scale: 1 });
    gsap.set(eyes, { opacity: 1 });
    gsap.set([halo, mouth], { opacity: 0 });
    gsap.set(bubble, { autoAlpha: 0 });
    if (!calm) idle.forEach((t) => t.play());
  }

  return {
    greet, greetDone, setShape,
    getPose: () => ({ x, y, size }),
    dock(value) { docked = value; refresh(); },
    setLook(value) { lookAt = value; },
    setHop(value) { hop = value; },
    haloFlash(seconds) { flash(halo, seconds); },
    smile(ms) { flash(mouth, ms / 1000); },
    sulk() {
      if (!calm) gsap.to(body, { rotation: 10, duration: 0.08, yoyo: true, repeat: 5 });
    },
    setCalm(on) {
      calm = on;
      if (on) gsap.getTweensOf(body).filter((t) => t.vars.morphSVG).forEach((t) => t.progress(1));
      idle.forEach((t) => on ? t.pause(0) : t.play());
    },
    isCalm: () => calm,
  };
}
