const { def, el, host, lg } = window.sota;

const SEG = { a: 'M2 1h5', b: 'M8 2v5', c: 'M8 9v5', d: 'M2 15h5', e: 'M1 9v5', f: 'M1 2v5', g: 'M2 8h5' };
const ON = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const seg = (t) => [...t].map((ch) => (ch === ':' ? '<svg class="sc" viewBox="0 0 2 16"><path d="M0 4h2v2h-2zM0 10h2v2h-2z"/></svg>'
  : `<svg class="sd" viewBox="0 0 9 16"><path d="${[...(ch === '-' ? 'g' : ON[+ch] || '')].map((k) => SEG[k]).join('')}"/></svg>`)).join('');
def(29, 'clock', ['in', 'cls', 'short'], [], ['set'], {
  make(n) {
    const short = n.v.short === true || n.v.short === 'true';
    n.el = host(n).appendChild(el('div', (n.v.cls || 'clock') + (short ? ' clock-s' : '')));
    n.time = n.el.appendChild(el('b')); n.date = short ? null : n.el.appendChild(el('i')); n.short = short;
    const loc = lg() === 'en' ? 'en-US' : 'uk-UA';
    if (short) { show(n, '--:--', ''); return; }
    const tick = () => {
      if (n.dev) return;
      const d = new Date();
      n.time.textContent = d.toLocaleTimeString(loc);
      n.date.textContent = d.toLocaleDateString(loc, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    };
    tick(); const t = setInterval(() => (n.el.isConnected ? tick() : clearInterval(t)), 1000);
  },
  call(n, p, arg) {
    const m = /^(\d{2}:\d{2})(?:\s+(\d{4})-(\d{2})-(\d{2}))?/.exec(String(arg ?? ''));
    if (!m) return;
    n.dev = true;
    const day = m[2] ? new Date(+m[2], +m[3] - 1, +m[4]).toLocaleDateString(lg() === 'en' ? 'en-US' : 'uk-UA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : '';
    show(n, m[1], day);
  } });
function show(n, hm, day) {
  if (n.short) { if (n.time.dataset.t !== hm) { n.time.dataset.t = hm; n.time.innerHTML = seg(hm); n.time.setAttribute('aria-label', hm); } n.el.title = day; }
  else { n.time.textContent = hm; n.date.textContent = day; }
}
window.sota.kit('clock');
