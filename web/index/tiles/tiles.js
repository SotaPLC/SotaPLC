const { def, el, t, host, emit, appTitle, LABELS, ICONS, iconInto, rows } = window.sota;
const apps = (v) => { const r = rows(v);
  return r ? r.filter((x) => x[0]).map((x) => [String(x[0]), String(x[1] ?? ''), String(x[2] ?? '')])
    : String(v || '').split('\n').filter(Boolean).map((line) => { const at = line.indexOf(' '), head = at < 0 ? line : line.slice(0, at), c = head.indexOf(':'); return [c < 0 ? head : head.slice(0, c), c > 0 ? head.slice(c + 1) : '', at > 0 ? line.slice(at + 1) : '']; }); };

def(40, 'tiles', ['in', 'items', 'cls'], ['pick'], [], {
  make(n) { n.el = host(n).appendChild(el('div', 'icons ' + (n.v.cls || ''))); n.el.value = ''; this.set(n, 'items'); },
  set(n, s) {
    if (s !== 'items') return;
    n.el.textContent = '';
    const names = apps(n.v.items);
    if (!names.length) n.el.appendChild(el('div', 'muted', t('@noapps')));
    for (const line of names) {
      const [name, icon, label] = line;
      if (label) LABELS[name] = label; else delete LABELS[name];
      if (icon) ICONS[name] = icon; else delete ICONS[name];
      const title = appTitle(name), i = n.el.appendChild(el('div', 'icon'));
      i.dataset.app = name;
      void iconInto(i.appendChild(el('span')), name);
      i.appendChild(el('div', '', title));
      i.onclick = () => { n.el.value = name; n.el.dispatchEvent(new Event('input')); emit(n, 0); };
    }
  } });
window.sota.kit('tiles');
