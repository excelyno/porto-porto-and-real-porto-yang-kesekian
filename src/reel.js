// Linimasa "pabrik Blop" di pembuka. Dipakai bersama oleh komposisi Remotion
// dan oleh mata Blop, jadi keduanya selalu menunjuk ke frame yang sama.
export const FPS = 30;
export const BEAT = 54;
export const PAIRS = [
  { word: 0, shot: 'bunyikata', name: 'BunyiKata' },
  { word: 1, shot: 'sortviz', name: 'SortViz' },
  { word: 2, shot: 'ddl', name: 'Database Master' },
  { word: 3, shot: 'ianthosim', name: 'IanthoSim' },
  { word: 4, shot: 'array', name: 'Visualisasi Struktur Data' },
];
export const LENGTH = BEAT * PAIRS.length;
export const GULP = 18;
export const STAMP = 40;

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const lerp = (a, b, t) => a + (b - a) * t;

export function beat(frame) {
  const f = ((frame % LENGTH) + LENGTH) % LENGTH;
  return { i: Math.floor(f / BEAT), f: f % BEAT };
}

// layout: { words:[{x,y}], mouth:{x,y}, out:{x,y}, lift } dalam piksel kotak .pair
export function token(frame, L) {
  const { i, f } = beat(frame);
  const a = L.words[PAIRS[i].word], m = L.mouth, t = smooth(f / GULP);
  return { i, x: lerp(a.x, m.x, t), y: lerp(a.y, m.y, t) - Math.sin(t * Math.PI) * L.lift, s: 1 - 0.8 * t, on: f < GULP };
}

export function card(frame, L) {
  const { i, f } = beat(frame);
  const m = L.mouth, o = L.out, t = smooth((f - GULP - 2) / (STAMP - GULP - 2));
  return {
    i, x: lerp(m.x, o.x, t), y: lerp(m.y, o.y, t) - Math.sin(t * Math.PI) * L.lift,
    s: 0.15 + 0.85 * t, r: -16 * (1 - t) + 4, on: f > GULP, stamp: f >= STAMP, fade: smooth((f - 47) / 7),
  };
}
