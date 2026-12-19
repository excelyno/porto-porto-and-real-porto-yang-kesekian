// Terminal Blop: navigasi gaya shell untuk sesama developer. Semua data dibaca dari halaman.
const SECTIONS = { karya: '#karya', indeks: '#indeks', tur: '#tur', arsip: '#arsip', tentang: '#tentang', lab: '#lab', kontak: '#kontak', atas: '#atas' };

export function run(line, page) {
  const [cmd = '', ...rest] = line.trim().split(/\s+/);
  const arg = rest.join(' ').toLowerCase();
  const find = () => page.projects.find((p) => p.name.toLowerCase() === arg)
    || page.projects.find((p) => p.name.toLowerCase().startsWith(arg));
  switch (cmd.toLowerCase()) {
    case '': return [];
    case 'help': return ['ls                daftar proyek', 'open <proyek>     buka proyek (contoh: open sortviz)', 'cd <bagian>       ' + Object.keys(SECTIONS).join(' · '), 'whoami            siapa yang bikin ini', 'blop              sapa Blop', 'calm              diamkan / gerakkan animasi', 'sudo hire         kamu tahu maksudnya', 'clear · exit'];
    case 'ls': return page.projects.map((p) => p.name.padEnd(26) + p.what);
    case 'open': {
      if (!arg) return ['open: sebutkan nama proyek. Coba ls.'];
      const p = find();
      if (!p) return [`open: "${arg}" tidak ada. Mungkin masih ikan.`];
      return [{ go: p.href }, `membuka ${p.name}…`];
    }
    case 'cd': {
      if (!arg || arg === '~') return [{ go: '#atas' }];
      const hash = SECTIONS[arg];
      return hash ? [{ go: hash }] : [`cd: ${arg}: tidak ada bagian itu. Pilihan: ${Object.keys(SECTIONS).join(', ')}`];
    }
    case 'whoami': return [page.who];
    case 'blop': return [{ blop: true }, '  (• •)  hai. aku tidak bisa diam.'];
    case 'calm': return [{ calm: true }, 'oke.'];
    case 'sudo': return arg === 'hire' ? ['[sudo] password untuk blop: ********', 'Izin diberikan.', { go: '#kontak' }, page.mail] : ['sudo: Blop bukan sudoers. Insiden ini akan dilaporkan ke kucing Jo.'];
    case 'rm': return ['rm: Blop memeluk semua file erat-erat. Ditolak.'];
    case 'exit': return [{ exit: true }];
    case 'clear': return [{ clear: true }];
    default: return [`${cmd}: perintah tidak dikenal. Ketik help.`];
  }
}

export function initTerminal({ go, blob }) {
  const page = {
    projects: [...document.querySelectorAll('.rows li')].map((li) => {
      const a = li.querySelector('a, .plain');
      return { name: a.textContent.trim(), what: li.children[1].textContent.trim(), href: a.getAttribute('href') };
    }).filter((p) => p.href),
    who: document.querySelector('.who').textContent.trim(),
    mail: document.querySelector('.contact a[href^="mailto:"]')?.textContent.trim() ?? '',
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'term';
  dialog.setAttribute('aria-labelledby', 'term-title');
  dialog.setAttribute('data-lenis-prevent', '');
  dialog.innerHTML = `<h2 id="term-title">blop@excelyno: ~</h2>
    <div class="term-log" role="log" aria-live="polite"><p>Ketik <b>help</b>. Esc untuk keluar.</p></div>
    <form class="term-line"><label for="term-in">$</label><input id="term-in" autocomplete="off" spellcheck="false" autocapitalize="off" /></form>`;
  document.body.append(dialog);
  const log = dialog.querySelector('.term-log');
  const input = dialog.querySelector('input');
  const past = [];
  let back = 0;

  const print = (text, cls) => {
    const p = document.createElement('p');
    if (cls) p.className = cls;
    p.textContent = text;
    log.append(p);
  };
  dialog.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const line = input.value;
    input.value = '';
    if (line.trim()) past.push(line);
    back = past.length;
    print('$ ' + line, 'cmd');
    for (const out of run(line, page)) {
      if (typeof out === 'string') print(out);
      else if (out.clear) log.replaceChildren();
      else if (out.exit) dialog.close();
      else if (out.calm) document.querySelector('[data-calm]:not([hidden])')?.click();
      else if (out.blop) blob?.smile(900);
      else if (out.go) {
        if (out.go.startsWith('#')) { dialog.close(); go(out.go); }
        else window.open(out.go, '_blank', 'noopener');
      }
    }
    log.scrollTop = log.scrollHeight;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    back = Math.max(0, Math.min(past.length, back + (e.key === 'ArrowUp' ? -1 : 1)));
    input.value = past[back] ?? '';
  });

  const open = () => { if (!dialog.open) { dialog.showModal(); input.focus(); } };
  document.querySelector('[data-term]').addEventListener('click', open);
  addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
    if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      open();
    }
  });
}
