const { def, el, t, host, emit } = window.sota;

const I = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  chev: I('<path d="M6 3l5 5-5 5"/>'),
  folder: I('<path d="M1.5 4.2v7.6l.9.9h11.2l.9-.9V5.5l-.9-.9H6.7L5.5 3.3H2.4z"/>'),
  folderOpen: I('<path d="M1.5 12V3.3h4l1.2 1.3h6.8v2M3 6.6h11l-2 6.6H1.5z"/>'),
  file: I('<path d="M3.5 1.5H9l3 3v10H3.5zM9 1.5v3h3"/>')
};
const ICON_ACT = {
  newFile: I('<path d="M8.5 2H3.5v12h4M8.5 2v3h3M11.5 9v4M9.5 11h4"/>'),
  newFolder: I('<path d="M8 12.5H1.6V3.6h3.6l1.2 1.3h4.8v2.2M12 9v4M10 11h4"/>'),
  collapse: I('<path d="M4.5 7L8 4l3.5 3M4.5 12L8 9l3.5 3"/>')
};
const lazy = (f) => import(new URL(f + new URL(import.meta.url).search, import.meta.url).href).catch(() => null);
let EDIT = null, RIGHTS = null, RM = null;
const editMod = () => (EDIT ||= lazy('edit.js'));
const isRec = (v) => v instanceof Uint8Array || /^[\x01-\x08]/.test(v);
const yes = (v) => v === true || v === 'true' || v === 1 || v === '1';
const up = (p) => { const i = p.lastIndexOf('/'); return p === '/' || i < 0 ? null : i === 0 ? '/' : p.slice(0, i); };
const leafName = (p) => (p === '/' ? '/' : p.slice(p.lastIndexOf('/') + 1));
const join = (dir, name) => (dir === null ? name : dir === '/' ? '/' + name : dir + '/' + name);
function model(text) {
  const nodes = new Map(), roots = [];
  const need = (p) => {
    let x = nodes.get(p);
    if (!x) { nodes.set(p, x = { p, tags: [], kids: [], dir: false }); const u = up(p); (u === null ? roots : need(u).kids).push(x); }
    return x;
  };
  for (const line of String(text || '').split('\n')) {
    let [p, ...tags] = line.trim().split(/\s+/);
    if (!p) continue;
    const dir = p.length > 1 && p.endsWith('/');
    if (dir) p = p.slice(0, -1);
    const x = need(p);
    x.tags = tags; x.dir ||= dir;
  }
  for (const x of nodes.values()) if (x.kids.length) x.dir = true;
  return { nodes, roots };
}

function draw(n, keep) {
  const T = n.el, edit = yes(n.v.edit), title = String(n.v.title || ''), was = keep ? T.querySelector('.dl-tree__rename')?.value : undefined;
  const recs = isRec(n.v.items) && (RM ? RM.records(n.v.items) : ((RIGHTS ||= lazy('rights.js').then((m) => (RM = m))).then((m) => m && draw(n, 1)), {}));
  const { nodes, roots } = model(recs ? recs.text : n.v.items);
  n.nodes = nodes; n.rules = recs.rules;
  const mark = String(n.v.mark || ''), bits = String(n.v.bits || '');
  const show = (v) => (bits && /^\d+$/.test(v) ? [...bits].map((c, i) => (+v >> (bits.length - 1 - i) & 1 ? c : '-')).join('') : v);
  T.textContent = '';
  if (title || edit) {
    const head = T.appendChild(el('div', 'dl-tree__head'));
    head.appendChild(el('span', '', title));
    const acts = head.appendChild(el('span', 'dl-tree__actions'));
    const act = (a, ic, tip) => { const b = acts.appendChild(el('button', 'dl-tree__act')); b.dataset.act = a; b.title = tip; b.innerHTML = ic; };
    if (edit) { act('newfile', ICON_ACT.newFile, 'Новий файл'); act('newfolder', ICON_ACT.newFolder, 'Нова тека'); }
    act('collapse', ICON_ACT.collapse, 'Згорнути все');
  }
  if (!roots.length && !n.adding) T.appendChild(el('div', 'muted dl-tree__row dl-tree__empty', t('@empty')));
  const row = (x, guides, adding) => {
    const r = T.appendChild(el('div', 'dl-tree__row')), open = x.dir && !n.shut.has(x.p);
    r.dataset.p = x.p;
    guides.forEach((g) => r.appendChild(el('span', 'dl-tree__indent' + (g ? ' is-guide' : ''))));
    const ch = r.appendChild(el('span', 'dl-tree__chev' + (x.dir ? open ? ' is-open' : '' : ' is-leaf')));
    ch.innerHTML = ICON.chev; ch.dataset.chev = '1';
    const ic = r.appendChild(el('span', 'dl-tree__icon dl-tree__icon--' + (x.dir ? 'folder' : 'file')));
    ic.innerHTML = x.dir ? open ? ICON.folderOpen : ICON.folder : ICON.file;
    if (adding || n.renaming === x.p) {
      const inp = r.appendChild(el('input', 'dl-tree__rename'));
      inp.value = adding ? '' : leafName(x.p);
      inp.dataset.edit = adding ? 'add' : 'rename';
      return r;
    }
    r.appendChild(el('span', 'dl-tree__name', leafName(x.p)));
    const tags = r.appendChild(el('span', 'dl-tree__tags'));
    if (n.rules && bits) { RM.chips(n, x.p, tags, mark, bits, H);  if (/(^| )words( |$)/.test(n.v.cls || '')) wordy(tags);  }
    else {
      let hit = !mark;
      for (const tag of x.tags) {
        const i = tag.indexOf(':'), k = i < 0 ? tag : tag.slice(0, i), on = !!mark && (k === mark || k === '*');
        hit ||= on;
        tags.appendChild(el('b', on ? 'on' : '', i < 0 ? tag : `${k} ${show(tag.slice(i + 1))}`));
      }
      r.classList.toggle('dim', !hit);
    }
    r.classList.toggle('is-active', x.p === T.value);
    return r;
  };
  const walk = (list, guides) => list.forEach((x, i) => {
    row(x, guides);
    const kids = n.adding && n.adding.dir === x.p ? [...x.kids, null] : x.kids;
    if (x.dir && !n.shut.has(x.p)) kids.forEach((k, j) => (k ? walk([k], guides.concat([j < kids.length - 1])) : row({ p: join(x.p, ''), tags: [], kids: [], dir: n.adding.folder }, guides.concat([false]), true)));
    void i;
  });
  walk(roots, []);
  if (n.adding && n.adding.dir === null) row({ p: '', tags: [], kids: [], dir: n.adding.folder }, [], true);
  const inp = T.querySelector('.dl-tree__rename');
  if (inp) { inp.focus(); const dot = inp.value.lastIndexOf('.'); if (was !== undefined) inp.value = was; else if (dot > 0) inp.setSelectionRange(0, dot); else inp.select(); editMod().then((m) => m?.bindName(n, inp, H)); }
  else n.adding = n.renaming = null;
}
const WORD = ['немає', 'запуск', 'запис', 'запис і запуск', 'читання', 'читання й запуск', 'читання й запис', 'усе'], NEXT = { 0: 4, 4: 6, 6: 5, 5: 7 };
function wordy(tags) {
  const all = [...tags.children];
  for (const b of all) {
    const v = [...b.querySelectorAll('.is-set')].reduce((s, i) => s | i.dataset.bit, 0), w = el('i', v ? 'is-set' : '', t(WORD[v]));
    w.dataset.bit = v ^ (NEXT[v] || 0);
    if (all.length < 2) b.firstChild.textContent = '';
    b.replaceChildren(b.firstChild, w);
  }
}
function pick(n, p) {
  n.el.value = p;
  for (const r of n.el.querySelectorAll('.dl-tree__row')) r.classList.toggle('is-active', r.dataset.p === p);
  n.el.dispatchEvent(new Event('input'));
  emit(n, 0);
}
function wire(n) {
  const T = n.el;
  let lastP = null, lastT = 0, dragged = false;
  T.addEventListener('click', (e) => {
    if (dragged) return;
    const ab = e.target.closest('.dl-tree__act');
    if (ab) {
      const a = ab.dataset.act;
      if (a === 'collapse') { for (const x of n.nodes.values()) if (x.dir) n.shut.add(x.p); draw(n); }
      else {
        const cur = n.nodes.get(T.value), dir = cur ? cur.dir ? cur.p : up(cur.p) : null;
        for (let d = dir; d !== null; d = up(d)) n.shut.delete(d);
        n.adding = { dir, folder: a === 'newfolder' };
        draw(n);
      }
      return;
    }
    const r = e.target.closest('.dl-tree__row');
    if (!r || r.dataset.p === undefined || e.target.closest('.dl-tree__rename')) return;
    const p = r.dataset.p, x = n.nodes.get(p), bit = e.target.closest('[data-bit]');
    if (bit && n.rules && yes(n.v.toggle)) { RM.click(n, p, bit, H); return; }
    if (e.target.closest('[data-chev]') && x?.dir) { if (n.shut.has(p)) n.shut.delete(p); else n.shut.add(p); draw(n); return; }
    const now = Date.now();
    if (lastP === p && now - lastT < 450) {
      lastP = null;
      if (yes(n.v.edit) && p !== '/') { n.renaming = p; draw(n); }
      else if (x?.dir) { if (n.shut.has(p)) n.shut.delete(p); else n.shut.add(p); draw(n); }
      return;
    }
    lastP = p; lastT = now;
    pick(n, p);
  });
  T.addEventListener('pointerdown', (e) => {
    if (yes(n.v.edit)) editMod().then((m) => m?.drag(n, e, H, () => { dragged = true; setTimeout(() => { dragged = false; }, 0); }));
  });
}
def(46, 'tree', ['in', 'items', 'mark', 'bits', 'cls', 'value', 'title', 'edit', 'right', 'toggle'], ['pick', 'rename', 'move', 'add', 'grant'], [], {
  make(n) { n.el = host(n).appendChild(el('div', 'tree dl-tree ' + (n.v.cls || ''))); n.el.value = ''; n.shut = new Set(); if (yes(n.v.edit)) editMod(); wire(n); draw(n); },
  set(n, s) { if (/^(items|mark|bits|title|edit|toggle)$/.test(s)) draw(n, 1); } });
const H = { draw, up, join, leafName, emit, el, t };
window.sota.kit('tree');
