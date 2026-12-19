// Sambutan maskot: sekali per kunjungan (sessionStorage). Dilewati dengan tombol, klik, atau Esc.
// Selama sambutan, isi halaman di belakang tirai dibuat inert supaya fokus keyboard tidak tersesat ke sana.
import gsap from 'gsap';

export function playIntro({ blob, lenis }) {
  const intro = document.getElementById('intro');
  const root = document.documentElement;
  let seen = false;
  try { seen = sessionStorage.getItem('blob-greeted') === '1'; sessionStorage.setItem('blob-greeted', '1'); } catch { /* mode privat: sambut saja */ }
  if (seen || location.hash || scrollY || innerHeight < 360 || innerWidth < 260) {
    blob.greetDone();
    return;
  }

  const behind = [...document.body.children].filter((el) => el !== intro && el.id !== 'blob' && el.id !== 'bubble' && el.tagName !== 'SCRIPT');
  behind.forEach((el) => { el.inert = true; });
  intro.hidden = false;
  root.classList.add('intro-on');
  lenis?.stop();
  const skip = intro.querySelector('[data-intro-skip]');
  skip.focus({ preventScroll: true });
  const tl = blob.greet();
  let done = false;

  const onKey = (e) => { if (['Escape', 'ArrowDown', 'PageDown', 'End'].includes(e.key)) finish(); };
  function finish() {
    if (done) return;
    done = true;
    tl.kill();
    removeEventListener('keydown', onKey);
    removeEventListener('wheel', finish);
    removeEventListener('hashchange', finish);
    removeEventListener('resize', finish);
    skip.removeEventListener('click', finish);
    intro.removeEventListener('pointerdown', finish);
    behind.forEach((el) => { el.inert = false; });
    root.classList.remove('intro-on');
    blob.greetDone();
    lenis?.start();
    const at = `${innerWidth / 2}px ${innerHeight * 0.48}px`;
    // tirai terbuka seperti iris kamera dari posisi maskot
    gsap.fromTo(intro, { clipPath: `circle(150% at ${at})` }, {
      clipPath: `circle(0% at ${at})`, duration: 0.32, ease: 'power3.out',
      onComplete: () => {
        intro.hidden = true;
        intro.style.clipPath = '';
        if (document.activeElement === skip) skip.blur();
      },
    });
  }
  tl.eventCallback('onComplete', finish);
  skip.addEventListener('click', finish);
  intro.addEventListener('pointerdown', finish);
  addEventListener('keydown', onKey);
  addEventListener('wheel', finish, { passive: true });
  addEventListener('hashchange', finish);
  addEventListener('resize', finish);
}
