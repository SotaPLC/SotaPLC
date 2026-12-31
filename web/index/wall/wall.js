const { def, el, host, t, LANG } = window.sota;

Object.assign(LANG.uk, { wall_pick: 'Заставка стола', wall_turn: 'По черзі' });
Object.assign(LANG.en, { wall_pick: 'Desktop background', wall_turn: 'In turn' });

const NS = 'http://www.w3.org/2000/svg', LINE = 1.2;
const THIN = 0.5;
const SOFT = 0.45;
const FADE = 800;
const files = new Map();

function clean(text) {
  const src = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  const vb = (src.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const all = [...src.querySelectorAll('path')].filter((p) => p.getAttribute('d'));
  if (src.nodeName !== 'svg' || vb.length !== 4 || vb.some((x) => !Number.isFinite(x)) || !(vb[2] > 0) || !(vb[3] > 0) || !all.length) return null;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', vb.join(' '));
  const par = src.getAttribute('preserveAspectRatio') || '';
  svg.setAttribute('preserveAspectRatio', /^x(Min|Mid|Max)Y(Min|Mid|Max)( (meet|slice))?$/.test(par) ? par : 'xMidYMid meet');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-linejoin', 'round');
  const row = src.getAttribute('data-holes') || '';
  if (/^(-?[\d.]+ ){4}\d+$/.test(row)) svg.dataset.holes = row;
  svg.style.cssText = 'display:block;width:100%;height:100%';
  for (const p of all) {
    const e = svg.appendChild(document.createElementNS(NS, 'path'));
    e.setAttribute('d', p.getAttribute('d'));
    e.setAttribute('pathLength', '1');
  }
  return svg;
}
function fit(svg, line = LINE) {
  const r = svg.getBoundingClientRect(), [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
  if (!(r.width > 0 && r.height > 0)) return;
  const k = /slice$/.test(svg.getAttribute('preserveAspectRatio')) ? Math.max(r.width / w, r.height / h) : Math.min(r.width / w, r.height / h);
  svg.setAttribute('stroke-width', String(+(line / k).toFixed(3)));
}
function mini(svg) {
  const b = svg.getBBox(), k = 0.12;
  if (!b.width) return;
  svg.setAttribute('viewBox', [b.x - b.width * k, b.y - b.height * k, b.width * (1 + 2 * k), b.height * (1 + 2 * k)].map((v) => +v.toFixed(1)).join(' '));
  fit(svg, THIN);
}
const load = (name) => {
  if (!files.has(name)) {
    files.set(name, fetch(new URL(name + '.svg' + new URL(import.meta.url).search, import.meta.url))
      .then((r) => (r.ok ? r.text() : '')).then(clean).catch(() => null));
  }
  return files.get(name);
};

const drawn = (n) => n.pic.querySelector(':scope>svg');

def(189, 'wall', ['in', 'store', 'arts', 'pick', 'every', 'tag', 'link'], [], [], {
  set(n, s) { if (s === 'link') n.lay?.(); },
  make(n) {
    const key = n.v.store || 'wall';
    let arts = String(n.v.arts || '').split(';').filter((a) => /^[a-z0-9_-]+$/.test(a));
    const own = document.querySelector('meta[name="sota:wall"]')?.content;
    const turn = own === '' ? [] : /^[a-z0-9_-]+$/.test(own || '') ? (arts = [own, ...arts.filter((a) => a !== own)]) : arts;
    const chosen = () => { let v = ''; try { v = localStorage.getItem(key) || ''; } catch (e) {   } return arts.includes(v) ? v : ''; };
    const follow = (draw) => {
      const on = (e) => {
        if (!n.el.isConnected) return removeEventListener('storage', on);
        if (e.key === key || e.key === null) draw();
      };
      addEventListener('storage', on);
    };
    const pic = n.pic = el('div', 'wall anim');
    pic.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;color:var(--text-2)';
    n.el = host(n).appendChild(n.v.pick ? el('div', 'wall-pick') : pic);
    let desk = null;
    if (n.v.pick) {
      n.el.style.cssText = 'position:absolute;inset:0';
      n.el.appendChild(pic);
      const row = n.el.appendChild(el('div'));
      row.style.cssText = 'position:absolute;left:16px;right:16px;bottom:16px;display:flex;justify-content:center;gap:10px;flex-wrap:wrap';
      row.setAttribute('role', 'group'); row.setAttribute('aria-label', t('@wall_pick'));
      try { if (parent !== window) desk = parent.document.querySelector('.wall.anim'); } catch (e) {   }
      const mark = () => { const now = chosen() || (arts.length > 1 ? '' : arts[0]); for (const b of n.el.querySelectorAll('button')) { const on = b.dataset.art === now; b.setAttribute('aria-pressed', on); b.style.borderColor = on ? 'var(--accent)' : 'var(--border-2)'; } };
      for (const art of arts.length > 1 ? ['', ...arts] : arts) {
        const b = row.appendChild(el('button', '', art ? '' : t('@wall_turn')));
        b.type = 'button'; b.dataset.art = art; if (art) b.title = art;
        b.style.cssText = 'flex:1 1 56px;max-width:84px;height:52px;padding:0;border:1px solid var(--border-2);border-radius:6px;background:var(--bg);color:var(--text);font:inherit;font-size:12px;cursor:pointer;overflow:hidden';
        if (art) load(art).then((svg) => { if (svg) mini(b.appendChild(svg.cloneNode(true))); });
        b.onclick = () => {
          try { if (art) localStorage.setItem(key, art); else localStorage.removeItem(key); } catch (e) {   }
          mark();
          dispatchEvent(new StorageEvent('storage', { key, newValue: art || null }));
        };
      }
      mark(); follow(mark);
    }
    const show = async (art) => {
      if (pic.dataset.art === art) return;
      pic.dataset.art = art;
      const svg = art ? await load(art) : null;
      if (pic.dataset.art !== art) return;
      const now = svg && svg.cloneNode(true), old = drawn(n);
      if (now) now.setAttribute('stroke-opacity', SOFT);
      const put = () => { if (pic.dataset.art !== art) return; drawn(n)?.remove(); if (now) { pic.prepend(now); n.lay?.(); fit(now); } };
      if (old && now && !matchMedia('(prefers-reduced-motion: reduce)').matches) { old.style.transition = `opacity ${FADE}ms`; old.style.opacity = '0'; setTimeout(put, FADE); }
      else put();
    };
    const every = Math.max(0, Number(n.v.every) || 0) * 1000;
    let timer = 0;
    const step = () => {
      timer = 0;
      if (!pic.isConnected) return;
      if (!document.hidden) show(turn[(turn.indexOf(pic.dataset.art) + 1) % turn.length]);
      plan();
    };
    const plan = () => { clearTimeout(timer); timer = every && turn.length > 1 && !desk && !chosen() ? setTimeout(step, every) : 0; };
    const draw = () => {
      const art = chosen() || desk?.dataset.art;
      if (art) show(art); else if (!turn.includes(pic.dataset.art)) show(turn[0] || '');
      plan();
    };
    draw(); follow(draw);
    if (desk) {
      const eye = new MutationObserver(() => (pic.isConnected ? draw() : eye.disconnect()));
      eye.observe(desk, { attributes: true, attributeFilter: ['data-art'] });
      addEventListener('pagehide', (e) => { if (!e.persisted) eye.disconnect(); });
    }
    if (n.v.tag) import(new URL('call.js' + new URL(import.meta.url).search, import.meta.url)).then((m) => m.call(n, drawn)).catch(() => {   });
    new ResizeObserver(() => { n.lay?.(); const s = drawn(n); if (s) fit(s); n.el.querySelectorAll('button svg').forEach(mini); }).observe(pic);
  } });
window.sota.kit('wall');
