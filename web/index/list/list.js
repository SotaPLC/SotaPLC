const { def, el, t, host, emit, bars, rows } = window.sota;
function lines(v) {
  const r = rows(v);
  return r ? r.map((x) => x.filter((c) => c !== undefined).map((c) => (c === true ? '1' : c === false ? '0' : String(c))).join(' ')) : String(v || '').split('\n').filter(Boolean);
}

const LOCK = '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm2 0h4V5a2 2 0 0 0-4 0z"/></svg>';
def(37, 'list', ['in', 'items', 'view', 'cls'], ['pick'], [ 'click' ], {
  make(n) { n.el = host(n).appendChild(el('div', 'list ' + (n.v.cls || ''))); n.el.value = '';  if (/(^| )fit( |$)/.test(n.v.cls || '')) n.el.dataset.grow = 'fit';  this.set(n, 'items'); },
  set(n, s) {
    if (s !== 'items') return;
    n.el.textContent = '';
    const rows = lines(n.v.items);
    if (!rows.length) n.el.appendChild(el('div', 'muted row', t('@empty')));
    for (const line of rows) {
      const row = n.el.appendChild(el('div', 'row'));
      let value = line.split(' ')[0];
      if (n.v.view === 'net') {
        const [rssi, open, ...name] = line.split(' ');
        value = name.join(' ');
        row.appendChild(bars(+rssi));
        row.appendChild(el('span', 'grow', value));
        if (open !== '1') row.appendChild(el('span', 'lock')).innerHTML = LOCK;
      } else if (n.v.view === 'ask') {
        const d = +line.split(' ')[1] > 0 ? new Date(+line.split(' ')[1] * 1000) : null, p2 = (x) => String(x).padStart(2, '0');
        row.appendChild(el('span', 'grow', value));
        if (d) row.appendChild(el('span', 'muted', `${p2(d.getDate())}.${p2(d.getMonth() + 1)} ${p2(d.getHours())}:${p2(d.getMinutes())}`));
      } else  if (n.v.view === 'user') { const [who, role] = line.split(' '); row.appendChild(el('span', 'grow', who)); row.appendChild(el('span', '', role === 'admin' ? t('адміністратор') : role === 'user' ? t('користувач') : role)); } else  row.appendChild(el('span', '', line));
      row.dataset.value = value;
      row.classList.toggle('on', value === n.el.value);
      row.onclick = () => {
        n.el.value = value;
        if (n.v.view !== 'net') n.say?.('rest', n.v.view === 'ask' ? '' : line.split(' ').slice(1).join(' '));
        for (const r of n.el.children) r.classList.toggle('on', r === row);
        n.el.dispatchEvent(new Event('input'));
        emit(n, 0);
      };
    }
     if (n.el.dataset.grow) requestAnimationFrame(() => n.el.dispatchEvent(new Event('sota:size', { bubbles: true })));
  } ,
  call(n) { n.el.querySelector('.row.on')?.click(); }  });
window.sota.kit('list');
