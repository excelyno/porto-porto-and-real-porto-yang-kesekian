// Logika murni tanpa DOM, supaya bisa diuji dengan node --test.

export const ABOUT = [
  'Aku menulis kode supaya laptop kentangku merasa dibutuhkan.',
  'Aku pernah menghabiskan dua hari mencari angka 4 di pengaturan webcam.',
  'Aku bikin game berkebun. Bahkan rumputnya harus kutulis pakai kode.',
  'Aku menulis kode, tapi Blop yang sebenarnya bos.',
  'Aku bikin pencari lowongan dan menyerahkan bagian penjagaan ke kucing oranye.',
];

export const nextAbout = (i) => ABOUT[((i % ABOUT.length) + ABOUT.length) % ABOUT.length];

// Keyboard dan pembaca layar tidak boleh dikerjai: tombol langsung menyerah.
export function dodgeState(attempts, isKeyboard) {
  if (isKeyboard || attempts >= 3) return 'surrender';
  return 'flee';
}

const SPEEDS = [
  [50, 'diam. kamu baik-baik saja?'],
  [600, 'santai, seperti hari Minggu.'],
  [2000, 'mulai ngebut. ada yang dikejar?'],
  [5000, 'kencang. scroll-mu kena tilang.'],
  [Infinity, 'kecepatan cahaya. jarimu aman?'],
];

export function speedLabel(pxPerSec) {
  const v = Math.abs(Number(pxPerSec) || 0);
  return SPEEDS.find(([max]) => v < max)[1];
}

