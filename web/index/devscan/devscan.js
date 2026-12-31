const { def, el, host, emit, rows: recs } = window.sota;

const SCAN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8.1 8.1 0 0 0-15.5-2m-.5-4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>';
const DEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/></svg>';
const TRASH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const rows = (t) => { const seen = new Set(), r = recs(t);
  return (r ? r.filter((x) => x[0]).map((x) => [String(x[0]), String(x[1] ?? ''), ...(x[2] === undefined ? [] : [String(x[2])])]) : String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(/\s+/))).filter(([name, ip]) => !seen.has(name + ' ' + ip) && seen.add(name + ' ' + ip)); };

function draw(n) {
  const T = n.el, me = String(n.v.me || ''), mine = rows(n.v.list), known = new Set(mine.map(([name]) => name));
  const typed = [...T.querySelectorAll('.ds-form input')], keep = typed.map((i) => i.value), at = typed.indexOf(document.activeElement);
  T.textContent = '';
  T.classList.toggle('ds-busy', !!n.busy);
  if (n.busy) T.appendChild(el('div', 'ds-bar'));
  if (top === self) {
    const again = T.appendChild(el('button', 'ds-ico ds-again' + (n.busy ? ' ds-spin' : '')));
    again.innerHTML = SCAN; again.title = 'Шукати знову';
    again.onclick = () => scan(n);
  }
  const list = T.appendChild(el('div', 'ds-list'));
  const found = rows(n.v.nearby);
  if (!found.length) list.appendChild(el('div', 'muted ds-empty', n.busy ? 'Шукаю пристрої поруч…' : 'Поруч нікого не знайдено — перевірте, що пристрій у тій самій мережі, або додайте за адресою'));
  const near = new Set(found.map(([name]) => name));
  for (const [name, ip, owner] of [...found.map(([a, b, c = '-']) => [a, b, c]), ...mine.filter(([name]) => !near.has(name)).map(([a, b]) => [a, b, null])]) {
    const it = list.appendChild(el('div', 'ds-item' + (known.has(name) ? ' on' : '')));
    it.appendChild(el('i', 'ds-dev')).innerHTML = DEV;
    const txt = it.appendChild(el('div', 'grow'));
    txt.appendChild(el('b', '', name));
    const who = owner === null ? (n.busy ? '' : 'пошук не бачить') : owner === '-' ? 'без власника' : owner === me ? 'мій' : `власник: ${owner}`;
    txt.appendChild(el('span', 'muted', who ? `${ip} · ${who}` : ip));
    mark(n, it, name, known);
    if (known.has(name)) {
      const del = it.appendChild(el('button', 'ds-ico ds-del'));
      del.innerHTML = TRASH; del.title = 'Видалити пристрій';
      del.onclick = (e) => { e.stopPropagation(); if (!confirm(`Видалити пристрій «${name}» з переліку?\n\nГрупи, що живуть на ньому, втратять звʼязок, доки його не додадуть знову.`)) return; n.say('name', name); emit(n, 2); };
    }
    it.onclick = () => {
      if (known.has(name) || n.wait) return;
      if (owner === '-') join(n, name, ip, '');
      else { n.ask = n.ask === name ? null : name; draw(n); }
    };
    if (n.ask === name) form(n, list, { name, ip, owner, mine: owner === me });
  }
  const hid = list.appendChild(el('div', 'ds-item ds-hidden'));
  hid.appendChild(el('i', 'ds-dev')).innerHTML = PLUS;
  hid.appendChild(el('span', 'grow', 'Додати за адресою…'));
  if (n.manual && n.state[n.manual]) mark(n, hid, n.manual, known);
  hid.onclick = () => { n.ask = n.ask === '+' ? null : '+'; draw(n); };
  if (n.ask === '+') form(n, list, null);
  const now = [...T.querySelectorAll('.ds-form input')];
  if (now.length === keep.length) now.forEach((i, k) => { i.value = keep[k]; if (k === at) i.focus(); });
}
function mark(n, it, name, known) {
  const st = n.state[name];
  if (known.has(name)) it.appendChild(el('span', 'ds-ok', 'підключено'));
  else if (st) it.appendChild(el('span', st === 'fail' ? 'ds-bad' : 'muted', st === 'wait' ? 'підключаю…' : st === 'fail' ? 'не вийшло' : ''));
}
const nameOf = (addr) => { const a = addr.replace(/^https?:\/\//, '').replace(/\/.*$/, ''), box = /^mqtt:(.+)$/.exec(a);
  return (box ? box[1] : 'h' + a).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 16); };
function form(n, list, dev) {
  const f = list.appendChild(el('div', 'ds-form' + (dev ? '' : ' ds-form-addr')));
  const addr = dev ? null : f.appendChild(el('input', 'ds-in'));
  if (addr) { addr.placeholder = 'IP, посилання або mqtt:<імʼя>'; addr.value = n.lastAddr || ''; }
  const inp = f.appendChild(el('input', 'ds-in'));
  inp.type = 'password'; inp.placeholder = !dev ? 'Мій пароль, «власник:пароль» або ключ (порожньо — пристрій без власника)' : dev.mine ? 'Мій пароль (один раз) або ключ' : `Пароль власника (${dev.owner}) або ключ`;
  const go = f.appendChild(el('button', 'btn primary ds-go', 'Підключити'));
  const send = () => {
    const v = inp.value.trim(), owner = dev ? dev.owner : n.v.me;
    const key = !v ? '' : /^[0-9a-f]{32}$/i.test(v) ? v : v.includes(':') && !dev ? v : `${owner}:${v}`;
    if (dev) { if (v) join(n, dev.name, dev.ip, key); return; }
    const a = addr.value.trim(), nm = nameOf(a);
    if (!a || !nm) return void addr.focus();
    n.lastAddr = a; n.manual = nm;
    join(n, nm, a.replace(/^https?:\/\//, '').replace(/\/.*$/, ''), key);
  };
  go.onclick = send;
  for (const i of [addr, inp]) if (i) i.onkeydown = (e) => { if (e.key === 'Enter') send(); if (e.key === 'Escape') { n.ask = null; draw(n); } };
  setTimeout(() => { if (!f.contains(document.activeElement)) (addr || inp).focus(); }, 0);
}
function join(n, name, ip, key) {
  n.ask = null; n.wait = name; n.state[name] = 'wait';
  clearTimeout(n.late); n.late = setTimeout(() => { if (n.wait === name) { n.state[name] = 'fail'; n.wait = null; n.say('key', ''); draw(n); } }, 25000);
  n.say('name', name); n.say('url', ip); n.say('key', key);
  emit(n, 0);
  draw(n);
}
function scan(n) { n.busy = true; n.since = Date.now(); draw(n); emit(n, 1); clearTimeout(n.over); n.over = setTimeout(() => idle(n), 8000); }
function idle(n) { clearTimeout(n.over); const left = 600 - (Date.now() - (n.since || 0)); if (left > 0) return void (n.over = setTimeout(() => idle(n), left)); n.busy = false; draw(n); }
function start(n) { if (n.started) return; n.started = true; clearTimeout(n.go); setTimeout(() => scan(n), 300); }
def(64, 'devscan', ['in', 'cls', 'nearby', 'list', 'me', 'name', 'url', 'key'], ['add', 'scan', 'del'], ['found', 'done', 'fail', 'rescan'], {
  make(n) {
    n.el = host(n).appendChild(el('div', 'devscan ' + (n.v.cls || ''))); n.state = {}; n.busy = true; n.since = Date.now(); draw(n);
    n.go = setTimeout(() => start(n), 1500);
  },
  set(n, s) { if (s === 'me' || s === 'list') start(n); draw(n); },
  call(n, p) {
    if (p === 3) return scan(n);
    if (p === 0 || !n.wait) return idle(n);
    n.state[n.wait] = p === 1 ? 'done' : 'fail'; n.wait = null; clearTimeout(n.late); n.say('key', '');
    draw(n);
  } });
window.sota.kit('devscan');
