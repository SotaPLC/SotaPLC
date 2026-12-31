const { def, el, t, api, host, LANG } = window.sota;

Object.assign(LANG.uk, {
  fm_home: 'Головна', fm_places: 'Місця', fm_quick: 'Швидкий доступ', fm_recent: 'Недавні', fm_starred: 'Обране', fm_trash: 'Кошик', fm_root: 'Файли',
  fm_search: 'Пошук у файлах…', fm_found: 'Знайдено', fm_new: 'Нова тека', fm_add: 'Додати файли', fm_refresh: 'Оновити', fm_back: 'Назад', fm_fwd: 'Вперед',
  fm_list: 'Список', fm_grid: 'Плитка', fm_name: 'Назва', fm_type: 'Тип', fm_date: 'Змінено', fm_deleted: 'Видалено', fm_size: 'Розмір', fm_dir: 'Тека', fm_file: 'Файл',
  fm_empty: 'Тека порожня. Перетягніть файли сюди або натисніть «Додати файли».', fm_none: 'Нічого немає', fm_bin_empty: 'Кошик порожній',
  fm_items: 'Обʼєктів', fm_free: 'вільно', fm_of: 'з', fm_sending: 'Передаю', fm_big: 'Файл більший за вільне місце:', fm_here: 'Файли кладуться лише в теку',
  fm_star: 'В обране', fm_unstar: 'Прибрати з обраного', fm_save: 'Зберегти на компʼютер', fm_ren: 'Перейменувати', fm_rm: 'У кошик',
  fm_restore: 'Відновити', fm_erase: 'Видалити назавжди', fm_erase_q: 'Видалити назавжди?', fm_clear: 'Очистити кошик', fm_clear_q: 'Очистити кошик? Файли зникнуть назавжди.',
  fm_yes: 'Так', fm_no: 'Ні', fm_restored: 'Відновлено:', fm_denied: 'Немає прав', fm_off: 'Пристрій не відповідає', fm_exists: 'Таке імʼя вже є',
  fm_full: 'Немає місця на пристрої', fm_bad: 'Неприпустиме імʼя', fm_gone: 'Теки, куди кладете, вже немає', fm_nf: 'Такого вже немає', fm_err: 'Помилка',
  fm_more: 'Показано не все: записів понад 5000', fm_replace_q: 'Уже є — замінити?', fm_b: 'Б', fm_kb: 'КБ', fm_mb: 'МБ', fm_gb: 'ГБ' });
Object.assign(LANG.en, {
  fm_home: 'Home', fm_places: 'Places', fm_quick: 'Quick access', fm_recent: 'Recent', fm_starred: 'Starred', fm_trash: 'Trash', fm_root: 'Files',
  fm_search: 'Search files…', fm_found: 'Found', fm_new: 'New folder', fm_add: 'Add files', fm_refresh: 'Refresh', fm_back: 'Back', fm_fwd: 'Forward',
  fm_list: 'List', fm_grid: 'Tiles', fm_name: 'Name', fm_type: 'Type', fm_date: 'Modified', fm_deleted: 'Deleted', fm_size: 'Size', fm_dir: 'Folder', fm_file: 'File',
  fm_empty: 'The folder is empty. Drop files here or press «Add files».', fm_none: 'Nothing here', fm_bin_empty: 'Trash is empty',
  fm_items: 'Items', fm_free: 'free', fm_of: 'of', fm_sending: 'Sending', fm_big: 'The file is larger than the free space:', fm_here: 'Files go into a folder only',
  fm_star: 'Star', fm_unstar: 'Unstar', fm_save: 'Save to computer', fm_ren: 'Rename', fm_rm: 'Move to trash',
  fm_restore: 'Restore', fm_erase: 'Delete forever', fm_erase_q: 'Delete forever?', fm_clear: 'Empty trash', fm_clear_q: 'Empty trash? Files will be gone for good.',
  fm_yes: 'Yes', fm_no: 'No', fm_restored: 'Restored:', fm_denied: 'Access denied', fm_off: 'The device does not answer', fm_exists: 'This name is taken',
  fm_full: 'No space left on the device', fm_bad: 'Invalid name', fm_gone: 'The target folder is gone', fm_nf: 'It is gone already', fm_err: 'Error',
  fm_more: 'Not everything is shown: over 5000 entries', fm_replace_q: 'Already there — replace?', fm_b: 'B', fm_kb: 'KB', fm_mb: 'MB', fm_gb: 'GB' });

const P = {
  home: '<path d="M2.5 7.5 8 3l5.5 4.5V13a.5.5 0 0 1-.5.5h-3.5v-4h-3v4H3a.5.5 0 0 1-.5-.5z"/>',
  desk: '<rect x="1.5" y="2.5" width="13" height="8.5" rx="1"/><path d="M5.5 14h5M8 11v3"/>',
  docs: '<path d="M4 1.5h5l3 3v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z"/><path d="M9 1.5v3h3M5.5 8h5M5.5 10.5h5"/>',
  down: '<path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11"/>',
  pics: '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><circle cx="5.5" cy="6" r="1.2"/><path d="m2 12 3.5-3.5 2.5 2.5 2-2 4 3.5"/>',
  clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
  star: '<path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/>',
  bin: '<path d="M2.5 4.5h11M6 4.5v-2h4v2M4 4.5l.7 9h6.6l.7-9M6.7 7v4.5M9.3 7v4.5"/>',
  folder: '<path d="M1.5 4.5a1 1 0 0 1 1-1h3L7 5h6.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"/>',
  file: '<path d="M4 1.5h5l3 3v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z"/><path d="M9 1.5v3h3"/>',
  back: '<path d="M10 3 5 8l5 5"/>', fwd: '<path d="m6 3 5 5-5 5"/>', find: '<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3.5 3.5"/>',
  plus: '<path d="M8 3v10M3 8h10"/>', up: '<path d="M8 13V3M4 7l4-4 4 4"/>', again: '<path d="M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3"/>',
  list: '<path d="M2 4h12M2 8h12M2 12h12"/>', grid: '<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/>',
  save: '<path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11"/>', pen: '<path d="M11 2.5 13.5 5l-8 8H3v-2.5z"/>', undo: '<path d="M5.5 3 2.5 6l3 3"/><path d="M2.5 6H10a3.5 3.5 0 0 1 0 7H7"/>',
};
const ico = (k, size = 16) => `<svg viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${P[k] || ''}</svg>`;
const icon = (k, cls, size) => { const e = el('span', 'fm-ico ' + (cls || '')); e.innerHTML = ico(k, size); return e; };

const PLACES = [['/', 'home', '@fm_home'], ['cap', '', '@fm_places'], ['/Робочий стіл/', 'desk'], ['/Документи/', 'docs'], ['/Завантаження/', 'down'], ['/Зображення/', 'pics'],
  ['cap', '', '@fm_quick'], ['~recent', 'clock', '@fm_recent'], ['~starred', 'star', '@fm_starred'], ['~trash', 'bin', '@fm_trash']];
const IMG = /\.(png|jpe?g|gif|webp|svg)$/i;
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
const hidden = (rel) => rel.split('/').some((s) => s.startsWith('.'));
const name = (rel) => rel.replace(/\/$/, '').split('/').pop();
const parent = (rel) => rel.replace(/\/$/, '').split('/').slice(0, -1).join('/');
const size = (b) => {
  const u = [['@fm_gb', 2 ** 30], ['@fm_mb', 2 ** 20], ['@fm_kb', 1024]].find(([, k]) => b >= k);
  return u ? `${(b / u[1]).toFixed(b / u[1] < 10 ? 1 : 0).replace('.', ',')} ${t(u[0])}` : `${b} ${t('@fm_b')}`;
};
const two = (x) => String(x).padStart(2, '0');
const when = (ms) => { if (!ms) return ''; const d = new Date(ms); return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const type = (x) => (x.dir ? t('@fm_dir') : (/\.([^./]{1,8})$/.exec(x.name)?.[1] || '').toUpperCase() || t('@fm_file'));
const why = (s) => (s === 401 || s === 403 ? '@fm_denied' : s === 507 ? '@fm_full' : s === 412 || s === 405 ? '@fm_exists' : s === 400 || s === 414 ? '@fm_bad'
  : s === 409 ? '@fm_gone' : s === 404 ? '@fm_nf' : `${t('@fm_err')} ${s}`);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {   } } };

const parse = (n, xml) => xml.split('<D:response>').slice(1).map((s) => {
  const href = decodeURIComponent((/<D:href>([^<]*)</.exec(s) || [])[1] || '');
  const num = (tag) => { const m = new RegExp(`${tag}>(\\d+)<`).exec(s); return m ? +m[1] : undefined; };
  const rel = href.startsWith(n.root) ? href.slice(n.root.length) : href;
  return { rel, name: name(rel), dir: s.includes('<D:collection'), size: num('getcontentlength') || 0, time: Date.parse((/getlastmodified>([^<]*)</.exec(s) || [])[1] || '') || 0,
    free: num('quota-available-bytes'), used: num('quota-used-bytes') };
});
const order = (a, b) => b.dir - a.dir || a.name.localeCompare(b.name);

def(18, 'filemanager', ['in', 'path', 'view', 'cls', 'room'], [], ['refresh'], {
  make(n) {
    n.el = host(n).appendChild(el('div', 'fm ' + (n.v.cls || '')));
    n.view = store.get('fm-view') || (n.v.view === 'grid' ? 'grid' : 'list');
    const side = n.el.appendChild(el('nav', 'fm-side'));
    n.places = [];
    for (const [go, ic, label] of PLACES) {
      if (go === 'cap') { const c = side.appendChild(el('div', 'fm-cap', t(label))); if (label === '@fm_places') n.places.push(c); continue; }
      const b = side.appendChild(el('button'));
      if (!label) n.places.push(b);
      b.dataset.go = go;
      b.append(icon(ic), el('span', '', label ? t(label) : go.slice(1, -1)));
      b.onclick = () => this.go(n, go);
    }
    const main = n.el.appendChild(el('div', 'fm-main'));
    const top = main.appendChild(el('div', 'fm-top'));
    const nb = (cls, ic, title, fn) => { const b = el('button', 'fm-ib ' + cls); b.innerHTML = ico(ic); b.title = t(title); b.onclick = fn; return top.appendChild(b); };
    n.back = nb('fm-back', 'back', '@fm_back', () => this.step(n, -1));
    n.fwd = nb('fm-fwd', 'fwd', '@fm_fwd', () => this.step(n, 1));
    n.crumbs = top.appendChild(el('div', 'fm-crumbs'));
    const find = top.appendChild(el('label', 'fm-find'));
    find.append(icon('find'));
    n.find = find.appendChild(el('input'));
    n.find.type = 'search'; n.find.placeholder = t('@fm_search');
    n.find.oninput = () => { clearTimeout(n.typing); n.typing = setTimeout(() => this.search(n), 250); };
    const tools = main.appendChild(el('div', 'fm-tools'));
    const tb = (cls, ic, text, fn) => { const b = tools.appendChild(el('button', 'fm-btn ' + cls)); b.append(icon(ic), el('span', 'fm-lbl', t(text))); b.title = t(text); b.onclick = fn; return b; };
    n.mk = tb('fm-new', 'plus', '@fm_new', () => this.mkdir(n));
    n.add = tb('fm-add primary', 'up', '@fm_add', () => n.pick.click());
    n.clear = tb('fm-empty danger', 'bin', '@fm_clear', () => this.ask(n, '@fm_clear_q', () => { n.sum = undefined; this.done(n, api(this.url(n, '.trash/'), { method: 'DELETE' })); }));
    tools.appendChild(el('span', 'grow'));
    const rb = tools.appendChild(el('button', 'fm-ib fm-refresh'));
    rb.innerHTML = ico('again'); rb.title = t('@fm_refresh'); rb.onclick = () => this.call(n);
    const seg = tools.appendChild(el('div', 'fm-view'));
    for (const v of ['list', 'grid']) {
      const b = seg.appendChild(el('button'));
      b.dataset.view = v; b.innerHTML = ico(v); b.title = t(v === 'list' ? '@fm_list' : '@fm_grid');
      b.onclick = () => { n.view = v; store.set('fm-view', v); this.draw(n); };
    }
    n.pick = n.el.appendChild(el('input'));
    n.pick.type = 'file'; n.pick.multiple = true; n.pick.hidden = true;
    n.pick.onchange = () => { const f = [...n.pick.files]; n.pick.value = ''; this.upload(n, f); };
    n.msg = main.appendChild(el('div', 'fm-msg'));
    n.list = main.appendChild(el('div', 'fm-list'));
    n.foot = main.appendChild(el('div', 'fm-foot'));
    n.list.ondragover = (e) => { e.preventDefault(); n.list.classList.add('drop'); };
    n.list.ondragleave = () => n.list.classList.remove('drop');
    n.list.ondrop = (e) => { e.preventDefault(); n.list.classList.remove('drop'); this.upload(n, [...(e.dataTransfer?.files || [])]); };
    this.open(n);
  },
  set(n, s) {
    if (s === 'path') this.open(n);
    if (s === 'view' && !store.get('fm-view')) { n.view = n.v.view === 'grid' ? 'grid' : 'list'; this.draw(n); }
  },
  call(n) { n.sum = undefined; return this.load(n); },

  async open(n) {
    const own = document.querySelector('meta[name="sota:files"]')?.content || '', p = n.v.path && n.v.path !== '/~/files/' ? n.v.path : own || '/~/files/';
    n.root = p.endsWith('/') ? p : `${p}/`; n.top = null;
    n.hist = []; n.pos = -1; n.items = []; n.stars = new Set();
    let top = await this.propfind(n, '', '1');
    if (top.error === '@fm_nf' && (n.root === '/~/files/' || n.root === own)) {
      if (n.root !== own) { n.root = '/files/'; top = await this.propfind(n, '', '1'); }
      if (top.error === '@fm_nf') { const r = await this.dav(n, 'MKCOL', '').catch(() => null); if (r?.ok) top = await this.propfind(n, '', '1'); else if (r) top = { error: why(r.status) }; }
      if (top.error) { n.at = '/'; n.el.dataset.at = '/'; this.say(n, top.error, 'err'); return this.draw(n); }
    }
    n.small = !top.error && top.items[0]?.free === undefined;
    n.sum = undefined;
    for (const e of n.places) e.hidden = n.small;
    n.top = top.error ? null : top;
    await this.loadStars(n);
    try { return await this.go(n, '/'); } finally { n.top = null; }
  },
  url(n, rel) { return n.root + enc(rel); },
  say(n, text, cls) { n.msg.textContent = text ? t(text) : ''; n.msg.className = `fm-msg ${cls || ''}`; },
  ask(n, q, yes) {
    this.say(n, q, 'warn');
    const y = n.msg.appendChild(el('button', 'yn y', t('@fm_yes'))), no = n.msg.appendChild(el('button', 'yn', t('@fm_no')));
    y.onclick = () => { this.say(n, ''); yes(); };
    no.onclick = () => this.say(n, '');
  },

  go(n, at, push = true) {
    if (push) { n.hist = n.hist.slice(0, n.pos + 1); n.hist.push(at); n.pos = n.hist.length - 1; }
    n.at = at;
    if (at !== '~search' && n.find.value) n.find.value = '';
    this.say(n, '');
    return this.load(n);
  },
  step(n, d) { const i = n.pos + d; if (i >= 0 && i < n.hist.length) { n.pos = i; this.go(n, n.hist[i], false); } },
  search(n) {
    const q = n.find.value.trim();
    if (!q) { if (n.at === '~search') this.go(n, n.before || '/', false); return; }
    if (n.at !== '~search') n.before = n.at;
    n.at = '~search';
    return this.load(n);
  },

  async load(n, keep) {
    const seq = (n.seq || 0) + 1;
    n.seq = seq;
    n.el.classList.add('busy');
    try {
      const got = await this.read(n);
      if (n.small && n.v.room > 0 && n.at.startsWith('/') && !got.error) {
        if (n.sum === undefined) await this.tree(n);
        got.used = n.sum || 0; got.free = Math.max(0, n.v.room - got.used);
      }
      if (seq !== n.seq) return;
      n.free = got.free; n.used = got.used;
      if (got.error) { n.items = []; this.say(n, got.error, 'err'); } else { n.items = got.items; if (got.more) this.say(n, '@fm_more', 'warn'); else if (!keep) this.say(n, ''); }
      this.draw(n);
    } finally {
      if (seq === n.seq) { n.el.classList.remove('busy'); n.el.dataset.at = n.at; }
    }
  },
  async propfind(n, rel, depth) {
    if (n.top && !rel && depth === '1') return n.top;
    let r;
    try { r = await api(this.url(n, rel), { method: 'PROPFIND', headers: { Depth: depth } }); } catch (e) { return { error: '@fm_off' }; }
    if (r.status === 404 && rel.startsWith('.trash')) return { items: [] };
    if (!r.ok) return { error: why(r.status) };
    return { items: parse(n, await r.text()), more: r.headers.get('X-Sota-More') === '1' };
  },
  async inRoot(n, name) {
    const top = await this.propfind(n, '', '1');
    return !!(top.error || top.more) || top.items.some((x) => x.rel.replace(/\/$/, '') === name);
  },
  async tree(n) {
    const all = [], todo = [''];
    while (todo.length) {
      const got = await this.propfind(n, todo.pop(), '1');
      if (got.error) { if (!all.length) return got; continue; }
      for (const x of got.items.slice(1)) { all.push(x); if (x.dir) todo.push(x.rel); }
    }
    n.sum = all.reduce((s, x) => s + x.size, 0);
    return { items: [{}, ...all] };
  },
  async read(n) {
    const at = n.at;
    if (at.startsWith('/')) {
      const got = await this.propfind(n, at.slice(1), '1');
      if (got.error) return got;
      const [self, ...rest] = got.items;
      return { items: rest.filter((x) => !hidden(x.rel)).sort(order), free: self?.free, used: self?.used, more: got.more };
    }
    if (at === '~trash') {
      if (!(await this.inRoot(n, '.trash'))) return { items: [] };
      const got = await this.propfind(n, '.trash/', '1');
      if (got.error) return got;
      const ids = got.items.slice(1).filter((x) => x.dir).map((x) => x.name);
      const each = await Promise.all(ids.map((id) => this.propfind(n, `.trash/${id}/`, '1')));
      if (each.some((g) => g.error === '@fm_off')) return { error: '@fm_off' };
      return { items: each.flatMap((g, i) => (g.items || []).slice(1).filter((x) => x.name !== '.from').map((x) => ({ ...x, id: ids[i], time: Number(ids[i].split('-')[0]) || x.time, where: '' })))
        .sort((a, b) => b.time - a.time) };
    }
    const got = n.small ? await this.tree(n) : await this.propfind(n, '', 'infinity');
    if (got.error) return got;
    const all = got.items.slice(1).filter((x) => !hidden(x.rel)).map((x) => ({ ...x, where: parent(x.rel) || t('@fm_root') })), more = got.more;
    if (at === '~recent') return { more, items: all.filter((x) => !x.dir).sort((a, b) => b.time - a.time).slice(0, 50) };
    if (at === '~starred') { await this.loadStars(n); return { more, items: all.filter((x) => n.stars.has(x.rel.replace(/\/$/, ''))).sort(order) }; }
    const q = n.find.value.trim().toLowerCase();
    return { more, items: all.filter((x) => x.name.toLowerCase().includes(q)).sort(order) };
  },

  draw(n) {
    const at = n.at, folder = at.startsWith('/'), bin = at === '~trash';
    for (const b of n.el.querySelectorAll('.fm-side [data-go]')) b.classList.toggle('on', b.dataset.go === (at === '~search' ? '' : at));
    for (const b of n.el.querySelectorAll('.fm-view button')) b.classList.toggle('on', b.dataset.view === n.view);
    n.back.disabled = n.pos <= 0; n.fwd.disabled = n.pos >= n.hist.length - 1;
    n.mk.hidden = n.add.hidden = !folder; n.clear.hidden = !bin || !n.items.length;
    n.crumbs.textContent = '';
    if (folder) {
      const parts = at.split('/').filter(Boolean);
      const crumb = (label, to) => { n.crumbs.appendChild(el('button', '', label)).onclick = () => this.go(n, to); };
      crumb(t('@fm_root'), '/');
      parts.forEach((p, i) => { n.crumbs.appendChild(el('i', '', '›')); crumb(p, `/${parts.slice(0, i + 1).join('/')}/`); });
    } else n.crumbs.appendChild(el('b', '', at === '~search' ? `${t('@fm_found')}: «${n.find.value.trim()}»` : t({ '~recent': '@fm_recent', '~starred': '@fm_starred', '~trash': '@fm_trash' }[at])));
    n.list.textContent = '';
    n.list.classList.toggle('grid', n.view === 'grid');
    const head = n.list.appendChild(el('div', 'fm-head'));
    for (const [k, c] of [['@fm_name', 'fm-cell'], ['@fm_type', 'fm-type'], [bin ? '@fm_deleted' : '@fm_date', 'fm-date'], ['@fm_size', 'fm-size'], ['', 'fm-act']]) head.appendChild(el('span', c, k ? t(k) : ''));
    if (!n.items.length && !n.msg.classList.contains('err')) n.list.appendChild(el('div', 'fm-none', t(folder ? '@fm_empty' : bin ? '@fm_bin_empty' : '@fm_none')));
    for (const x of n.items) n.list.appendChild(this.row(n, x));
    n.foot.textContent = `${folder ? t('@fm_items') : at === '~search' ? t('@fm_found') : t('@fm_items')}: ${n.items.length}`
      + (folder && n.free !== undefined ? ` · ${t('@fm_free')} ${size(n.free)} ${t('@fm_of')} ${size(n.free + (n.used || 0))}` : '');
  },

  row(n, x) {
    const bin = n.at === '~trash', url = this.url(n, x.rel), r = el('div', 'fm-row');
    r.dataset.path = x.rel; r.dataset.dir = x.dir ? '1' : '0';
    const cell = r.appendChild(el('div', 'fm-cell'));
    const pic = cell.appendChild(el('span', 'fm-thumb'));
    if (n.view === 'grid' && !x.dir && !bin && IMG.test(x.name)) { const i = pic.appendChild(el('img')); i.src = url; i.alt = ''; i.loading = 'lazy'; i.onerror = () => i.replaceWith(icon('file', '', 36)); } else pic.append(icon(x.dir ? 'folder' : 'file', x.dir ? 'd' : '', n.view === 'grid' ? 36 : 18));
    const txt = cell.appendChild(el('span', 'fm-txt'));
    let nm;
    if (bin) nm = el('span', 'fm-name', x.name);
    else if (x.dir) { nm = el('button', 'fm-name', x.name); nm.onclick = () => this.go(n, `/${x.rel}`); }
    else { nm = el('a', 'fm-name', x.name); nm.href = url; nm.target = '_blank'; nm.rel = 'noopener'; }
    txt.appendChild(nm);
    if (x.where !== undefined && x.where !== '') txt.appendChild(el('span', 'fm-where', x.where));
    r.appendChild(el('span', 'fm-type', type(x)));
    r.appendChild(el('span', 'fm-date', when(x.time)));
    r.appendChild(el('span', 'fm-size', x.dir ? '' : size(x.size)));
    const act = r.appendChild(el('span', 'fm-act'));
    const b = (k, ic, title, fn, cls) => { const e = act.appendChild(el('button', cls || '')); e.dataset.act = k; e.innerHTML = ico(ic); e.title = t(title); e.onclick = fn; return e; };
    if (bin) {
      b('restore', 'undo', '@fm_restore', () => this.restore(n, x));
      b('erase', 'bin', '@fm_erase', () => {
        act.textContent = '';
        act.appendChild(el('span', 'fm-q', t('@fm_erase_q')));
        act.appendChild(el('button', 'yn y', t('@fm_yes'))).onclick = () => { n.sum = undefined; this.done(n, api(this.url(n, `.trash/${x.id}/`), { method: 'DELETE' })); };
        act.appendChild(el('button', 'yn', t('@fm_no'))).onclick = () => this.draw(n);
      }, 'danger');
      return r;
    }
    const key = x.rel.replace(/\/$/, ''), on = n.stars.has(key);
    b('star', 'star', on ? '@fm_unstar' : '@fm_star', () => this.star(n, key), `fm-star${on ? ' on' : ''}`);
    if (!x.dir) { const a = act.appendChild(el('a')); a.dataset.act = 'save'; a.innerHTML = ico('save'); a.title = t('@fm_save'); a.href = url; a.download = x.name; }
    b('ren', 'pen', '@fm_ren', () => this.edit(r, x.name, (to) => this.rename(n, x, to)));
    b('trash', 'bin', '@fm_rm', () => this.trash(n, x), 'danger');
    return r;
  },

  edit(row, value, done, cancel) {
    const nm = row.querySelector('.fm-name'), inp = el('input');
    inp.value = value;
    nm.replaceWith(inp);
    inp.focus(); inp.select();
    let fin = false;
    const end = (ok) => {
      if (fin) return;
      fin = true;
      const v = inp.value.trim();
      if (ok && v && v !== value) done(v); else if (cancel) cancel(); else inp.replaceWith(nm);
    };
    inp.onkeydown = (e) => { if (e.key === 'Enter') end(true); else if (e.key === 'Escape') end(false); };
    inp.onblur = () => end(false);
  },
  bad(name) { return !name || name.startsWith('.') || /[/\\\0-\x1f]/.test(name) || new TextEncoder().encode(name).length > 255; },
  mkdir(n) {
    n.list.querySelector('.fm-none')?.remove();
    const r = el('div', 'fm-row');
    r.appendChild(el('div', 'fm-cell')).append(el('span', 'fm-thumb'), el('span', 'fm-name'));
    r.querySelector('.fm-thumb').append(icon('folder', 'd', n.view === 'grid' ? 36 : 18));
    n.list.querySelector('.fm-head').after(r);
    this.edit(r, '', (to) => (this.bad(to) ? (this.say(n, '@fm_bad', 'err'), r.remove()) : this.done(n, api(`${this.url(n, n.at.slice(1) + to)}/`, { method: 'MKCOL' }))), () => r.remove());
  },

  async done(n, req, ok) {
    n.el.classList.add('busy');
    let r;
    try { r = await req; } catch (e) { this.say(n, '@fm_off', 'err'); return this.load(n, true); }
    if (!r.ok) this.say(n, why(r.status), 'err'); else if (ok) this.say(n, ok, 'ok');
    await this.load(n, true);
    return r.ok;
  },
  dav(n, method, rel, headers, body) { n.top = null; return api(this.url(n, rel), { method, headers, body }); },
  move(n, from, to, headers = {}) { return this.dav(n, 'MOVE', from, { Destination: this.url(n, to), Overwrite: 'F', ...headers }); },

  async rename(n, x, to) {
    if (this.bad(to)) { this.say(n, '@fm_bad', 'err'); return this.draw(n); }
    const from = x.rel.replace(/\/$/, ''), dst = (parent(from) ? `${parent(from)}/` : '') + to;
    if (await this.done(n, this.move(n, from, dst))) await this.restar(n, from, dst);
  },
  async restar(n, from, to) {
    await this.loadStars(n);
    const next = new Set([...n.stars].map((s) => (s === from || s.startsWith(`${from}/`) ? (to === null ? null : to + s.slice(from.length)) : s)).filter((s) => s !== null));
    if (next.size !== n.stars.size || [...next].some((s) => !n.stars.has(s))) { n.stars = next; await this.saveStars(n); }
  },
  async star(n, key) {
    n.el.classList.add('busy');
    await this.loadStars(n);
    const was = new Set(n.stars);
    if (n.stars.has(key)) n.stars.delete(key); else n.stars.add(key);
    if (!(await this.saveStars(n))) n.stars = was;
    this.draw(n);
    n.el.classList.remove('busy');
  },
  async loadStars(n) {
    if (!(await this.inRoot(n, '.starred'))) { n.stars = new Set(); return; }
    try { const r = await api(this.url(n, '.starred')); if (r.ok) n.stars = new Set((await r.text()).split('\n').filter(Boolean)); else if (r.status === 404) n.stars = new Set(); } catch (e) {   }
  },
  async saveStars(n) {
    try { const r = await this.dav(n, 'PUT', '.starred', {}, [...n.stars].join('\n')); if (!r.ok) this.say(n, why(r.status), 'err'); return r.ok; } catch (e) { this.say(n, '@fm_off', 'err'); return false; }
  },

  async trash(n, x) {
    const from = x.rel.replace(/\/$/, ''), id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    n.el.classList.add('busy');
    try {
      await this.dav(n, 'MKCOL', '.trash/');
      let r = await this.dav(n, 'MKCOL', `.trash/${id}/`);
      if (r.ok) r = await this.dav(n, 'PUT', `.trash/${id}/.from`, {}, from);
      if (r.ok && n.sum !== undefined) n.sum += new TextEncoder().encode(from).length;
      if (r.ok) r = await this.move(n, from, `.trash/${id}/${x.name}`);
      if (!r.ok) { await this.dav(n, 'DELETE', `.trash/${id}/`); this.say(n, why(r.status), 'err'); return this.load(n, true); }
    } catch (e) { this.say(n, '@fm_off', 'err'); return this.load(n, true); }
    await this.restar(n, from, null);
    return this.load(n);
  },
  async restore(n, x) {
    n.el.classList.add('busy');
    let to = x.name;
    try { const r = await this.dav(n, 'GET', `.trash/${x.id}/.from`); if (r.ok) to = (await r.text()).replace(/\n$/, '') || x.name; } catch (e) { this.say(n, '@fm_off', 'err'); return this.load(n, true); }
    if (await this.done(n, this.move(n, `.trash/${x.id}/${x.name}`, to), `${t('@fm_restored')} ${to}`)) {
      await this.dav(n, 'DELETE', `.trash/${x.id}/`).catch(() => {});
      await this.load(n, true);
    }
  },

  upload(n, files) {
    if (!files.length) return;
    if (!n.at.startsWith('/')) return this.say(n, '@fm_here', 'err');
    const dir = n.at, taken = files.filter((f) => n.items.some((x) => !x.dir && x.name === f.name));
    if (!taken.length) return this.send(n, dir, files);
    this.ask(n, `${taken.map((f) => f.name).join(', ')}: ${t('@fm_replace_q')}`, () => this.send(n, dir, files));
    n.msg.querySelector('.yn:not(.y)').onclick = () => { this.say(n, ''); const rest = files.filter((f) => !taken.includes(f)); if (rest.length) this.send(n, dir, rest); };
  },
  async send(n, dir, files) {
    n.el.classList.add('busy');
    let i = 0, bad = false, free = n.free;
    for (const f of files) {
      this.say(n, `${t('@fm_sending')} ${++i}/${files.length}: ${f.name}…`);
      if (free !== undefined && f.size > free) { this.say(n, `${t('@fm_big')} ${f.name}`, 'err'); bad = true; break; }
      if (this.bad(f.name)) { this.say(n, `${t('@fm_bad')}: ${f.name}`, 'err'); bad = true; break; }
      let r;
      try { r = await api(this.url(n, dir.slice(1) + f.name), { method: 'PUT', body: f }); } catch (e) { this.say(n, '@fm_off', 'err'); bad = true; break; }
      if (!r.ok) { this.say(n, `${t(why(r.status))} — ${f.name}`, 'err'); bad = true; break; }
      if (free !== undefined) free -= f.size;
      if (n.sum !== undefined) n.sum += f.size - (n.items.find((x) => !x.dir && x.name === f.name)?.size || 0);
    }
    if (!bad) this.say(n, '');
    return this.load(n, bad);
  } });
window.sota.kit('filemanager');
