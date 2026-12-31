const { def, el, t, host, emit, bars, rows: recs } = window.sota;
const nets = (v) => { const r = recs(v); return (r ? r.map((x) => [x[0], x[1] === true || x[1] === 1 ? '1' : '0', String(x[2] ?? '')]) : String(v || '').split('\n').map((l) => { const [rssi, open, ...nm] = l.split(' '); return [rssi, open, nm.join(' ')]; })).filter((x) => x[2]); };

const WIFI = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 18h.01"/><path d="M9.2 15.2a4 4 0 0 1 5.6 0"/><path d="M6.4 12.4a8 8 0 0 1 11.2 0"/><path d="M3.5 9.5a12 12 0 0 1 17 0"/></svg>';
const OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 18h.01"/><path d="M9.2 15.2a4 4 0 0 1 5.6 0"/><path d="M6.4 12.4a8 8 0 0 1 4 -2.3"/><path d="M3.5 9.5a12 12 0 0 1 6 -3"/><path d="M3 3l18 18"/></svg>';
const LOCK = '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm2 0h4V5a2 2 0 0 0-4 0z"/></svg>';
const ICON = {
  eth: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14v9l-3 3H8l-3-3z"/><path d="M9 4v3"/><path d="M12 4v3"/><path d="M15 4v3"/><path d="M12 16v4"/></svg>',
  lte: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 19v-3"/><path d="M10 19v-7"/><path d="M15 19V8"/><path d="M20 19V4"/></svg>',
  lora: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 12h.01"/><path d="M12 14v6"/><path d="M8.5 15.5a5 5 0 0 1 0-7"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M5.6 18.4a9 9 0 0 1 0-12.8"/><path d="M18.4 5.6a9 9 0 0 1 0 12.8"/></svg>',
  bt: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7l10 10-5 5V2l5 5L7 17"/></svg>' };
const KIND = { wifi: 'Wi-Fi', eth: 'Ethernet', lte: 'LTE', lora: 'LoRa', bt: 'Bluetooth' };
const CROSS = '<path d="M3 3l18 18"/>';
const kindsOf = (v) => (recs(v) || []).map((x) => { const s = String(x[2] ?? ''), i = s.lastIndexOf(' '); return { st: +x[0], kind: String(x[1] ?? ''), net: i < 0 ? s : s.slice(0, i), addr: i < 0 ? '' : s.slice(i + 1), lvl: x[3], why: +x[4] || 0 }; })
  .filter((k) => KIND[k.kind]);
const stateText = (k) => (k.st === 2 ? [k.net, k.addr] : k.st === 1 ? [t('@net_ap'), k.net, k.addr] : [t(k.st === 0 ? '@net_off' : '@net_unset')]).filter(Boolean).join(' · ');
const isAddr = (a) => /^[0-9a-z.:\-\[\]]+$/i.test(a);
const EYE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
const fill = (k, ...a) => a.reduce((s, x, i) => s.split('{' + i + '}').join(x), t(k));
const SCAN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>';

const M = document.body.appendChild(el('div', 'nm-menu'));
let own = null;
const shut = () => { if (own) toggle(own, false); };
M.hidden = true;
M.onclick = (e) => e.stopPropagation();
addEventListener('click', shut);
addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME') shut(); }));

const mem = new Map(), my = (n) => { const k = n.grp + '.' + n.i; if (!mem.has(k)) mem.set(k, {}); return mem.get(k); };
const failWhy = (n) => { const w = (n.kinds || []).find((k) => k.kind === 'wifi')?.why; return w >= 1 && w <= 3 ? '@why_' + w : '@failed_to'; };
const LIVE = ['ssid', 'ip', 'rssi', 'trial', 'list', 'kinds'];
const known = (r) => r !== undefined && r !== null && r !== '' && +r < 0;
const lit = (r) => (known(r) ? bars(+r).querySelectorAll('i.on').length : 4);
const word = (r) => (known(r) ? ' · ' + t('@sig' + lit(r)) : '');
function wifiIcon(b, on, rssi) {
  b.innerHTML = on ? WIFI : OFF;
  if (on) { const lv = lit(rssi); b.querySelectorAll('svg path').forEach((x, i) => x.classList.toggle('nm-dim', i >= lv)); }
  b.classList.toggle('nm-weak', on && +rssi < -80);
}
function icons(n) {
  const ks = n.kinds, sig = ks.map((k) => k.kind).join();
  if (n.sig !== sig) {
    n.sig = sig; n.at = null;
    n.el.querySelectorAll(':scope > .nm-btn').forEach((b) => b.remove());
    n.btns = (ks.length ? ks : [null]).map((k) => {
      const b = n.el.insertBefore(el('button', 'nm-btn'), n.panel || null), kind = k ? k.kind : 'wifi';
      if (k) b.dataset.kind = kind;
      b.onclick = (e) => { e.stopPropagation(); if (n.step) return; if (n.link) { emit(n, 5); return; }
      const same = own === n && n.kind === kind; n.kind = kind; n.at = b; toggle(n, !same); };
      return b; });
    n.btn = n.btns[0];
  }
  if (!ks.length) { const on = !!n.v.ssid; wifiIcon(n.btn, on, n.v.rssi); n.btn.title = on ? `${n.v.ssid}${n.v.ip ? ' · ' + n.v.ip : ''}${word(n.v.rssi)}` : t('@net'); return; }
  ks.forEach((k, i) => {
    const b = n.btns[i], cross = k.st === 1 || k.st === -1;
    if (k.kind === 'wifi') wifiIcon(b, !cross, k.st === 2 ? k.lvl : undefined);
    else b.innerHTML = cross ? ICON[k.kind].replace('</svg>', CROSS + '</svg>') : ICON[k.kind];
    b.classList.toggle('nm-ap', k.st === 1); b.classList.toggle('nm-off', k.st === 0); b.classList.toggle('nm-unset', k.st === -1);
    b.title = `${KIND[k.kind]} · ${stateText(k)}${k.kind === 'wifi' && k.st === 2 ? word(k.lvl) : ''}`; });
}
function draw(n) {
  icons(n);
  if (n.step) { body(n, n.panel, 'wifi');  if (n.page) requestAnimationFrame(() => n.el.dispatchEvent(new Event('sota:size', { bubbles: true })));  }
  else if (own === n) body(n, M, n.kind || 'wifi');
}
function body(n, m, kind) {
  const step = m !== M, K = n.kinds.find((k) => k.kind === kind), on = K ? K.st === 2 : !!n.v.ssid;
  const typed = [...m.querySelectorAll('.nm-form input')], keep = typed.map((i) => i.value), at = typed.indexOf(document.activeElement);
  m.textContent = '';
   if (step && n.page) {
    const now = m.appendChild(el('div', 'nm-now')), up = !!n.v.ssid && !!n.v.ip && n.v.ip !== '0.0.0.0';
    now.appendChild(el('div', 'nm-cap', 'Зараз'));
    for (const [k, v] of [['@ssid', up ? n.v.ssid : t('@net_off')], ['@address', up && n.v.ip], ['Wi-Fi', up && known(n.v.rssi) && t('@sig' + lit(n.v.rssi))]]) if (v) { const r = now.appendChild(el('div', 'nm-fact')); r.append(el('span', '', t(k)), el('b', '', v)); if (k === 'Wi-Fi') r.lastChild.append(bars(+n.v.rssi)); }
    if (n.v.lock && !['admin', 'anon'].includes(String(n.v.lock))) { m.appendChild(el('div', 'nm-msg muted', t('@net_owner'))); return; }
    m = m.appendChild(el('div', 'nm-find'));
    return find(n, m, step, null, up, n.v.ssid, () => {}, keep, at);
  }
  m.appendChild(el('div', 'nm-cap', kind !== 'wifi' ? KIND[kind] : t(step ? '@net_step' : '@net')));
  const cur = m.appendChild(el('div', 'nm-cur')), owner = () => m.appendChild(el('div', 'nm-msg muted', t('@net_owner')));
  if (step && n.foot) n.foot.textContent = '';
  const skip = () => { if (!step) return; const b = (n.foot || m).appendChild(el('button', 'btn nm-skip', t(on ? '@net_next' : '@net_skip'))); b.onclick = (e) => { e.stopPropagation(); emit(n, 3); }; };
  if (kind !== 'wifi') {
    cur.appendChild(el('span', on ? 'grow' : 'muted', K ? stateText(K) : '—'));
    if (n.v.lock) owner();
    return;
  }
  const name = on && K ? K.net : n.v.ssid, ip = on && K ? K.addr : n.v.ip, rssi = on && K && K.lvl !== undefined ? K.lvl : n.v.rssi;
  if (on) { cur.appendChild(bars(+rssi)); cur.appendChild(el('b', 'grow', name)); cur.appendChild(el('span', 'muted', ip || '')); }
  else cur.appendChild(el('span', 'muted', K && K.st === 1 ? (step ? fill('@net_direct', K.net) : stateText(K)) : '—'));
  if (n.v.lock) { owner(); skip(); return; }
  if (step && on) {
    m.appendChild(el('div', 'nm-msg', t('@joined')));
    if (ip && isAddr(ip)) { const a = m.appendChild(el('a', 'nm-item nm-link', `http://${ip}/`)); a.href = `http://${ip}/`; }
    skip();
    return;
  }
  find(n, m, step, K, on, name, skip, keep, at);
}
function find(n, m, step, K, on, name, skip, keep, at) {
  const tr = +n.v.trial;
  if (step && n.lost) {
    const ap = K && K.st === 1 && K.net ? K.net : t('@dev_net');
    m.appendChild(el('div', 'nm-msg err', t('@lost')));
    m.appendChild(el('div', 'nm-msg', n.joining ? fill('@lost_try', n.joining, ap) : fill('@lost_hint', ap)));
    if (n.joining) { skip(); return; }
  }
  if (n.joining) {
    m.appendChild(el('div', 'nm-msg', t('@joining').replace('{0}', n.joining)));
    skip();
    return;
  }
  if (tr === 1 || tr === 3) m.appendChild(el('div', tr === 3 ? 'nm-msg err' : 'nm-msg muted', tr === 1 ? t('@trying') : step && n.tried ? fill(failWhy(n), n.tried) : t('@failed')));
  const head = m.appendChild(el('div', 'nm-cap nm-row'));
  head.appendChild(el('span', 'grow',  step && n.page ? 'Знайдені мережі' :  t('@find')));
  const sc = head.appendChild(el('button', 'nm-ico'));
  sc.innerHTML = SCAN; sc.title = t('@find');
  sc.onclick = (e) => { e.stopPropagation(); scan(n); draw(n); };
  if (n.scanning) sc.classList.add('nm-spin');
  const rows = nets(n.v.list);
  const list = m.appendChild(el('div', 'nm-list'));
  if (!rows.length && step && !n.scanning  && (!n.page || n.asked) ) {
    list.appendChild(el('div', 'muted nm-item', t('@net_none')));
    const ag = m.appendChild(el('button', 'btn nm-again', t('@net_again')));
    ag.onclick = (e) => { e.stopPropagation(); scan(n); draw(n); };
  } else if (!rows.length  && !(n.page && !n.scanning) ) list.appendChild(el('div', 'muted nm-item', n.scanning ? '…' : t('@empty')));
  for (const [rs, open, nm] of rows) {
    const it = list.appendChild(el('div', 'nm-item' + (on && nm === name ? ' on' : '')));
    it.appendChild(bars(+rs));
    it.appendChild(el('span', 'grow', nm));
    if (open !== '1') it.appendChild(el('span', 'nm-lock')).innerHTML = LOCK;
    it.onclick = (e) => { e.stopPropagation(); if (open === '1') join(n, nm, ''); else { n.ask = { ssid: nm }; draw(n); } };
    if (n.ask && n.ask.ssid === nm) form(n, list, false);
  }
  const hid = m.appendChild(el('div', 'nm-item nm-hidden', t('@hidden_net')));
  hid.onclick = (e) => { e.stopPropagation(); n.ask = { ssid: '', hidden: true }; draw(n); };
  if (n.ask && n.ask.hidden) form(n, m, true);
  skip();
  const now = [...m.querySelectorAll('.nm-form input')];
  if (now.length === keep.length) now.forEach((x, k) => { x.value = keep[k]; if (k === at) x.focus(); });
}
function form(n, into, hidden) {
  const f = into.appendChild(el('div', 'nm-form'));
  f.onclick = (e) => e.stopPropagation();
  const name = hidden ? f.appendChild(el('input', 'nm-in')) : null;
  if (name) { name.placeholder = t('@ssid'); bare(name, 'off'); }
  const row = f.appendChild(el('div', 'nm-pw')), pass = row.appendChild(el('input', 'nm-in'));
  pass.placeholder = t('@password');
  bare(pass, 'new-password');
  const eye = row.appendChild(el('button', 'nm-ico nm-eye'));
  eye.type = 'button';
  const shown = () => { pass.type = n.eye ? 'text' : 'password'; eye.innerHTML = EYE + (n.eye ? '<path d="M3 3l18 18"/>' : '') + '</svg>'; eye.title = t(n.eye ? '@hide_pass' : '@show_pass'); eye.setAttribute('aria-label', eye.title); };
  shown();
  eye.onmousedown = (e) => e.preventDefault();
  eye.onclick = (e) => { e.stopPropagation(); n.eye = !n.eye; shown(); pass.focus(); };
  const go = f.appendChild(el('button', 'btn primary nm-go', t('@connect')));
  const send = () => { const s = name ? name.value.trim() : n.ask.ssid; if (s) join(n, s, pass.value); };
  go.onclick = send;
  for (const i of [name, pass]) if (i) i.onkeydown = (e) => { if (e.key === 'Enter') send(); if (e.key === 'Escape') { e.stopPropagation(); n.ask = null; draw(n); } };
  setTimeout(() =>  f.contains(document.activeElement) ||  (name || pass).focus(), 0);
}
function bare(i, ac) {
  i.setAttribute('autocomplete', ac); i.setAttribute('autocapitalize', 'none'); i.setAttribute('autocorrect', 'off'); i.spellcheck = false;
}
function scan(n) {
   if (n.kept) { n.kept = false; n.v.list = my(n).v.list = ''; }
  n.scanning =  n.asked =  true; n.lost = false; emit(n, 1);
  clearTimeout(n.over); n.over = setTimeout(() => { n.scanning = false; draw(n); }, 8000);
}
function join(n, ssid, pass) {
  n.say('name', ssid);
  n.say('pass', pass);
  emit(n, 0);
  n.lost = false;
  if (n.step) {
    n.joining = ssid; n.tried = ssid;
    clearTimeout(n.jt); n.jt = setTimeout(() => { n.joining = null; draw(n); }, 45000);
  }
  clearTimeout(n.wipe); n.wipe = setTimeout(() => n.say('pass', ''), 20000);
  if (n.step) { n.ask = null; draw(n); }
  else toggle(n, false);
}
function toggle(n, open) {
  if (own && own !== n) own.ask = null;
  own = open ? n : null;
  M.hidden = !open;
  if (open) {
    const r = (n.at || n.btn).getBoundingClientRect();
    M.style.top = Math.round(r.bottom + 4) + 'px';
    M.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px';
    if (!n.v.lock && (n.kind || 'wifi') === 'wifi' && !String(n.v.list || '').trim()) scan(n);
  } else { n.ask = null; M.textContent = ''; }
  draw(n);
}
function seen(n) {
  n.kinds = kindsOf(n.v.kinds);
  const s = my(n), need = n.kinds.length > 0 && !n.kinds.some((k) => k.st === 2) && !n.v.lock;
  if (need && !s.need) setTimeout(() => { if (!my(n).v?.lock) emit(n, 2); else s.need = false; });
  s.need = need;
}
 function look(n) {
  setTimeout(() => {
    const s = my(n);
    if (n.el.isConnected && n.el.getClientRects().length && ['admin', 'anon'].includes(String(n.v.lock)) && !s.auto && !n.scanning && !String(n.v.list || '').trim()) { s.auto = true; scan(n); draw(n); }
  });
}
function auto(n) {
  const s = my(n);
  if (!n.step  || n.page  || s.auto || n.v.lock || String(n.v.list || '').trim() || n.kinds.some((k) => k.kind === 'wifi' && k.st === 2)) return;
  s.auto = true; scan(n);
}
def(63, 'netmenu', ['in', 'cls', 'ssid', 'ip', 'rssi', 'trial', 'list', 'name', 'pass', 'kinds', 'lock'], ['apply', 'scan', 'none', 'skip', 'nolink', 'open'], ['lost', 'back'], {
  make(n) {
    const was = my(n).v || {};
    for (const k of LIVE) if (n.v[k] === undefined && was[k] !== undefined) n.v[k] = was[k];
    if (was.lock !== undefined) n.v.lock = was.lock;
    my(n).v = Object.fromEntries([...LIVE, 'lock'].filter((k) => n.v[k] !== undefined).map((k) => [k, n.v[k]]));
    n.step = /(^| )step( |$)/.test(n.v.cls || '');
    n.link = /(^| )link( |$)/.test(n.v.cls || '');
     n.page = /(^| )page( |$)/.test(n.v.cls || '');
    n.el = host(n).appendChild(el('div', 'netmenu ' + (n.v.cls || '')));
    n.panel = n.step ? n.el.appendChild(el('div', 'nm-panel')) : null;
     if (n.page) {
      n.el.dataset.grow = '';
      new ResizeObserver(() => { if (n.el.getClientRects().length) look(n); else if (n.el.isConnected) my(n).auto = false; }).observe(n.el);
    }
    n.foot = n.step  && !n.page  && /(^| )fill( |$)/.test(n.v.cls || '') ? n.el.appendChild(el('div', 'nm-foot')) : null;
    if (n.panel) n.panel.onclick = (e) => e.stopPropagation();
    if (own && !own.el.isConnected) shut();
    seen(n); auto(n);
    draw(n);
  },
  call(n, p) {
    if (p === 0 && !n.step) { emit(n, 4); return; }
    const was = !!n.lost;
    n.lost = p === 0;
    if (was !== n.lost) draw(n);
  },
  set(n, s) {
    if (LIVE.includes(s)) n.lost = false;
     if (n.page && s === 'list') { n.kept = !n.scanning && !String(n.v.list || '').trim(); if (n.kept) n.v.list = my(n).v.list; }
    if (LIVE.includes(s) || s === 'lock') my(n).v[s] = n.v[s];
    if (s === 'list') n.scanning = false;
    if (s === 'trial') { clearTimeout(n.wipe); n.say('pass', ''); if (+n.v.trial === 2 || +n.v.trial === 3) n.joining = null; if (+n.v.trial === 3 && n.step && n.tried) n.ask = { ssid: n.tried }; }
    if (s === 'kinds' || s === 'lock') seen(n);
    if (s === 'kinds' || s === 'lock') auto(n);
     if (n.page && s !== 'name' && s !== 'pass') look(n);
    draw(n);
  } });
window.sota.kit('netmenu');
