const { decode, encode, LANG } = window.sota;
const cl = (n) => n;
const ENTRY = cl(99, 'entry'), RIGHT = cl(97, 'right');
Object.assign(LANG.uk, { all: 'усі' });
Object.assign(LANG.en, { all: 'all' });
export function records(items) {
  const b = items instanceof Uint8Array ? items : new TextEncoder().encode(String(items));
  const order = [], rules = new Map(), seen = new Set(), at = (p) => { if (!rules.has(p)) { rules.set(p, new Map()); order.push(p); } return rules.get(p); };
  const s = (x) => (typeof x === 'string' && x && !/\s/.test(x) ? x : null);
  for (let i = 0; i < b.length;) {
    let d;
    try { d = decode(b, i); } catch (e) { break; }
    if (!d) break;
    i += d.used;
    const r = d.rec, v = r.op === 'CLASS' ? Object.fromEntries(r.pairs) : null;
    if (v && r.class === ENTRY && s(v[0])) { if (!seen.has(v[0])) { seen.add(v[0]); order.push(v[0]); } }
    else if (v && r.class === RIGHT && s(v[0]) && s(v[1]) && Number.isInteger(v[2]) && v[2] >= 0 && v[2] <= 7) { seen.add(v[0]); at(v[0]).set(v[1], v[2]); }
  }
  return { text: [...new Set(order)].map((p) => [p, ...[...(rules.get(p) || [])].map(([k, x]) => `${k}:${x}`)].join(' ')).join('\n'), rules };
}
function perm(rules, role, res) {
  if (role === 'admin') return 7;
  let k = res.length > 1 && res.endsWith('/') ? res.slice(0, -1) : res;
  for (;;) {
    const b = rules.get(k);
    if (b) return b.has(role) ? b.get(role) : b.get('*') || 0;
    if (k[0] === '@') { if (k.length === 1) return 0; k = '@'; continue; }
    if (k === '/' || k === '/~') return 0;
    const i = k.lastIndexOf('/');
    if (i < 0) return 0;
    k = i === 0 ? '/' : k.slice(0, i);
  }
}
export function chips(n, p, tags, mark, bits, { el, t }) {
  for (const role of mark && mark !== '*' ? [mark, '*'] : ['*']) {
    const v = perm(n.rules, role, p), g = tags.appendChild(el('b', n.rules.get(p)?.has(role) ? 'on' : 'dim', (role === '*' ? t('@all') : role) + ' '));
    g.dataset.role = role;
    [...bits].forEach((c, i) => { const m = 1 << (bits.length - 1 - i), l = g.appendChild(el('i', v & m ? 'is-set' : '', v & m ? c : '-')); l.dataset.bit = m; });
  }
}
export function click(n, p, bit, { emit }) {
  const T = n.el, role = bit.parentNode.dataset.role, rec = encode({ op: 'CLASS', class: RIGHT, pairs: [[0, p], [1, role], [2, perm(n.rules, role, p) ^ +bit.dataset.bit]] });
  T.value = p;
  for (const q of T.querySelectorAll('.dl-tree__row')) q.classList.toggle('is-active', q.dataset.p === p);
  T.dispatchEvent(new Event('input'));
  n.say?.('right', rec);
  emit(n, 4, rec);
}
