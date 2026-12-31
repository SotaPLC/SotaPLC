const { def, el, t, host, CLASSES, appTitle, iconInto, grab, sideButtons, W_MAX, W_RST, W_CLO, W_TAB } = window.sota;

let wz = 1;
const top = (w) => { w.style.zIndex = ++wz; for (const x of w.parentElement.children) x.classList.toggle('low', x !== w); };
def(16, 'window', ['in', 'title', 'src'], [], ['close'], {
  make(n) {
    const w = n.el = host(n).appendChild(el('div', 'win')), head = w.appendChild(el('header'));
    const btn = (svg, title, cls, fn) => { const b = head.appendChild(el('button', 'wb ' + cls)); b.innerHTML = svg; b.title = t(title); b.onclick = fn; return b; };
    btn(W_TAB, '@win_tab', '', () => { open(n.v.src, '_blank'); this.call(n); });
    const title = head.appendChild(el('b'));
    if (n.v.app) void iconInto(title.appendChild(el('i', 'wico')), n.v.app, false);
    title.append(t(n.v.title));
    const sides = head.appendChild(el('span', 'wsides'));
    const mx = btn(W_MAX, '@win_max', '', () => fit(w.dataset.fit ? '' : 'max'));
    btn(W_CLO, '@win_close', 'x', () => this.call(n));
    for (const d of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) w.appendChild(el('i', 'rh ' + d)).dataset.d = d;
    const fr = w.appendChild(el('iframe'));
    fr.allowFullscreen = true;
    fr.src = n.v.src;
    fr.addEventListener('load', () => { fr.dataset.loaded = '1'; }, { once: true });
    let tried = 0;
    const lost = () => {
      if (fr.contentDocument) { tried = 0; return; }
      const again = () => { fr.src = n.v.src; };
      if (!tried++) { setTimeout(again, 1000); return; }
      const m = w.appendChild(el('button', 'wlost', t('Пристрій не відповів — спробуйте ще раз.')));
      m.style.cssText = `position:absolute;inset:${head.offsetHeight}px 0 0;background:var(--bg);color:var(--text-2);border:0;font:inherit;cursor:pointer`;
      m.onclick = () => { m.remove(); tried = 0; again(); };
    };
    if (String(n.v.src).startsWith('/')) fr.addEventListener('load', lost);
     if (!String(n.v.src).startsWith('/')) import(new URL('wboot.js' + new URL(import.meta.url).search, import.meta.url).href).then((m) => m.cover(w, head, fr)).catch(() => {});
    const look = sideButtons(sides, () => fr.contentWindow, 'wb');
    fr.addEventListener('load', () => { look(); for (const ms of [700, 2000, 4500, 9000]) setTimeout(look, ms); });
    w.dataset.src = n.v.src;
    const layer = w.parentElement, px = (o) => { for (const k in o) w.style[k] = Math.round(o[k]) + 'px'; };
    const fit = (mode) => { if (mode) w.dataset.fit = mode; else delete w.dataset.fit; mx.innerHTML = mode === 'max' ? W_RST : W_MAX; };
    const ghost = (mode) => { const g = layer.querySelector('.wsnap') || layer.appendChild(el('div', 'wsnap')); g.hidden = !mode; if (mode) g.dataset.fit = mode; };
    w.addEventListener('pointerdown', () => top(w), true);
    top(w);
    head.ondblclick = (e) => { if (!e.target.closest('button')) fit(w.dataset.fit ? '' : 'max'); };
    head.onpointerdown = (e) => {
      if (e.button || e.target.closest('button')) return;
      const p = layer.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      let dx = x0 - p.left - w.offsetLeft, dy = y0 - p.top - w.offsetTop, on = false, snap = '';
      grab(e, (m) => {
        if (!on && Math.abs(m.clientX - x0) < 4 && Math.abs(m.clientY - y0) < 4) return;
        if (!on && w.dataset.fit) { fit(''); dx = w.offsetWidth / 2; dy = 16; }
        on = true;
        px({ left: Math.max(0, Math.min(m.clientX - p.left - dx, p.width - w.offsetWidth)), top: Math.max(0, Math.min(m.clientY - p.top - dy, p.height - w.offsetHeight)) });
        snap = m.clientY - p.top < 12 ? 'max' : m.clientX - p.left < 12 ? 'l' : p.right - m.clientX < 12 ? 'r' : '';
        ghost(snap);
      }, () => { ghost(''); if (snap) fit(snap); });
    };
    w.addEventListener('pointerdown', (e) => {
      const d = e.target.dataset?.d;
      if (!d || e.button || !e.target.classList.contains('rh')) return;
      const x0 = e.clientX, y0 = e.clientY, r = { l: w.offsetLeft, t: w.offsetTop, w: w.offsetWidth, h: w.offsetHeight };
      grab(e, (m) => {
        const mx_ = m.clientX - x0, my = m.clientY - y0, o = {};
        if (d.includes('e')) o.width = Math.max(240, r.w + mx_);
        if (d.includes('s')) o.height = Math.max(140, r.h + my);
        if (d.includes('w')) { o.width = Math.max(240, r.w - mx_); o.left = r.l + r.w - o.width; }
        if (d.includes('n')) { o.height = Math.max(140, r.h - my); o.top = Math.max(0, r.t + r.h - o.height); }
        px(o);
      });
    });
  },
  async call(n) {
    if (n.el.classList.contains('closing')) return;
    n.el.classList.add('closing');
    const page = n.el.querySelector('iframe')?.contentWindow, k = n.k = {};
    try { await Promise.race([page?.sota?.closing?.(), new Promise((r) => setTimeout(r, 8000))]); } catch (e) {   }
    if (n.k === k && n.el.classList.contains('closing')) n.el.remove();
  } });
def(41, 'windows', ['in', 'open'], [], ['open'], {
  make(n) { n.el = (n.parent && !n.parent.hidden ? n.parent : document.body).appendChild(el('div', 'wins')); window.sota.openApp = (name) => CLASSES[41].call(n, 0, name); },
  async call(n, p, arg) {
    const name = String(arg ?? n.v.open ?? '');
    if (!name) return;
    const link = await linkOf(name);
    if (link && link.target !== 'window') { open(link.href, '_blank', 'noopener'); return; }
    const src = link ? link.href : `/${encodeURIComponent(name)}/`;
    const was = [...n.el.children].find((w) => w.dataset.src === src);
    if (was) { was.classList.remove('hide', 'closing'); top(was); return; }
    CLASSES[16].make({ g: n.g, v: { title: appTitle(name), app: name, src }, parent: n.el });
  } });
function linkOf(name) {
  if (name === 'sotaide') return Promise.resolve(null);
  return (window.sota.api('/~/web/' + encodeURIComponent(name)).then(async (r) => {
    if (!r.ok || !window.sota.journal) return null;
    const m = window.sota.journal.unpack(new Uint8Array(await r.arrayBuffer())).main || {};
    return /^https?:\/\/[^\s/]+/.test(String(m.href || '')) ? { href: String(m.href), target: String(m.target || 'tab') } : null;
  }).catch(() => null));
}
window.sota.kit('windows');
