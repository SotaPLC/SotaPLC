const { def, el, host, emit, encode, rows: recs } = window.sota;
const cl = (n) => n;
const SOURCE = cl(106, 'source');
const sources = (urls) => { const parts = urls.map((u) => encode({ op: 'CLASS', class: SOURCE, pairs: [[0, u]] })), b = new Uint8Array(parts.reduce((k, x) => k + x.length, 0)); let at = 0; for (const x of parts) { b.set(x, at); at += x.length; } return b; };

const lines = (t) => { const r = recs(t); return r ? r.map((x) => String(x[0] ?? '').trim()).filter(Boolean) : String(t || '').split('\n').map((x) => x.trim()).filter(Boolean); };
const root = (u) => (u.endsWith('/') ? u : u + '/');
const okUrl = (u) => /^https?:\/\/\S+$/.test(u);
const b64 = (buf) => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); };
const crc32 = (a) => { let c = 0xFFFFFFFF; for (const b of a) { c ^= b; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ((~c) >>> 0).toString(16).padStart(8, '0'); };
const dir = (p) => typeof p === 'string' && /^data\/[\w.-]+\/$/.test(p) && !p.includes('..');
const get = async (url, how) => { const r = await fetch(url, { signal: AbortSignal.timeout(6000), cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r[how](); };
const rows = (md) => {
  const s = String(md).split(/\n## /).find((x) => x.startsWith('Сутності')) || '';
  return [...s.matchAll(/^\|\s*\[[^\]]*\]\((data\/[\w.-]+\/)\)\s*\|\s*([^|]*)\|/gm)].map((m) => [m[1], m[2].trim()]);
};
function fromText(text, where = 'group.sa', byName = new Map()) {
  const out = [];
  text.split('\n').forEach((raw, n) => {
    const at = `${where}:${n + 1}`, s = raw;
    let i = 0;
    const ws = () => { while (i < s.length && (s[i] === ' ' || s[i] === '\t' || s[i] === '\r')) i++; };
    const end = () => { ws(); return i >= s.length || (s[i] === '#' && (i + 1 >= s.length || s[i + 1] === ' ' || s[i + 1] === '\t')); };
    const bad = (why) => { throw new Error(`${at}: ${why || 'не запис'}: ${raw.trim()}`); };
    const word = () => { ws(); const m = /^[^\s=]+/.exec(s.slice(i)); if (!m) bad(); i += m[0].length; return m[0]; };
    const value = () => {
      ws();
      if (s[i] === '"') {
        let j = i + 1;
        for (; j < s.length && s[j] !== '"'; j++) if (s[j] === '\\') j++;
        if (j >= s.length) bad('незакрита лапка');
        const t = s.slice(i, j + 1); i = j + 1;
        try { return JSON.parse(t); } catch (e) { bad('рядок не читається'); }
      }
      const m = /^(#\d+|-?\d+\.\d*(?:e[+-]?\d+)?|-?\d+e[+-]?\d+|-?\d+|true|false|null)(?=\s|$)/.exec(s.slice(i));
      if (!m) bad('значення не читається');
      i += m[1].length;
      const t = m[1];
      if (t[0] === '#') return { ref: +t.slice(1) };
      if (t === 'true' || t === 'false' || t === 'null') return JSON.parse(t);
      if (/[.e]/.test(t)) return { f: Math.fround(parseFloat(t)) };
      const k = +t;
      if (k < -2147483648 || k > 2147483647) bad('ціле поза межами');
      return k;
    };
    const ref = (c) => { ws(); const m = new RegExp('^\\' + c + '(\\d+)(?=\\s|$)').exec(s.slice(i)); if (!m) bad(); i += m[0].length; return +m[1]; };
    const slots = () => {
      const p = [];
      while (!end()) {
        const m = /^(\d+)=/.exec(s.slice(i));
        if (!m) bad();
        i += m[0].length;
        if (end()) bad('слот без значення');
        p.push([+m[1], value()]);
      }
      return p;
    };
    if (end()) return;
    const op = word();
    let r;
    if (op === 'CLASS') {
      const c = word();
      const id = /^\d+$/.test(c) ? +c : byName.get(c);
      if (id === undefined) bad(`класу «${c}» у таблиці немає`);
      r = { op, class: id, pairs: slots() };
    } else if (op === 'CHANGE') r = { op, ref: ref('#'), pairs: slots() };
    else if (op === 'UNMAKE') r = { op, ref: ref('#') };
    else if (op === 'WIRE') { const k = word(); if (k !== 'l' && k !== 'v') bad(); r = { op, sort: k === 'v' ? 1 : 0, src: ref('#'), sp: ref('.'), dst: ref('#'), dp: ref('.') }; }
    else if (op === 'main') { const a = value(), g = value(), p = value(); if (!Number.isInteger(p)) bad(); r = { op, address: a, group: g, platform: p }; }
    else bad();
    if (!end()) bad();
    out.push(r);
  });
  return out;
}

const DESC = window.sota.desc, DNAMES = new Map(DESC.NAMES.map((n) => [n, DESC.CL[n].id]));
const TNAMES = new Map('table part retired organ tag sort sel reason platform contour cls elem'.split(' ').map((n, k) => [n, -1 - k]));
const tableOf = async (from) =>  withRows( fromText(await get(from + 'data/table/table.sa', 'text'), 'table.sa', TNAMES) ) .filter((r) => r.class === TNAMES.get('cls'))
  .map((r) => { const v = new Map(r.pairs); return { id: v.get(0), name: v.get(2) , row: r.row  }; });
function packPart(encode, id, { row, edit, title, icon, scheme }) {
  const out = [], put = (r) => { for (const b of encode(r)) out.push(b); }, head = (g) => put({ op: 'main', address: null, group: g, platform: 1 });
  head('cls'); for (const r of row) put({ op: 'CLASS', class: id[r.class], pairs: r.pairs });
  if (edit?.length) { head('edit'); for (const r of edit) if (r.op !== 'main') put(r); }
  head('face'); for (const [k, v] of Object.entries({ title, icon, scheme })) if (v) put({ op: 'CLASS', class: id.option, pairs: [[0, k], [1, v]] });
  return Uint8Array.from(out);
}

const ROWID = { cls: cl(135, 'cls'), elem: cl(136, 'elem'), option: DNAMES.get('option') }, RECS = new WeakMap();
const withRows = (all) => { let at = null; for (const r of all) { if (r.class === TNAMES.get('cls')) at = r.row = [{ class: 'cls', pairs: r.pairs }]; else if (r.class === TNAMES.get('elem')) at?.push({ class: 'elem', pairs: r.pairs }); else at = null; } return all; };
const gzip = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
const objAt = (c) => `/index/plug/${c.cls}.sa`, ownIde = (c) => Object.values(c.ed?.fields || {}).some((f) => f?.ide === c.name);
const doc = async (method, path, body) => { for (let k = 0; ; k++) { const code = await fetch(path, body ? { method, body, headers: { 'Content-Encoding': 'gzip', 'X-Kind': '0' } } : { method }).then((r) => r.status, () => 0); if (code !== 503 || k > 1) return code; await new Promise((ok) => setTimeout(ok, 1000)); } };
async function layObj(c) {
  try {
    const icon = await get(c.from + c.icon, 'text').catch(() => ''), scheme = c.ed?.scheme === true && new Uint8Array(await get(c.from + c.path + 'scheme.sp', 'arrayBuffer'));
    const all = [[objAt(c), packPart(encode, ROWID, { row: c.row, edit: RECS.get(c.ed), title: c.title, icon, scheme })]];
    if (ownIde(c)) all.unshift([`/index/${c.name}/ide.js`, new Uint8Array(await get(c.from + c.path + 'ide.js', 'arrayBuffer'))]);
    for (const [path, b] of all) {
      const code = await doc('PUT', path, await gzip(b));
      if (code < 200 || code > 299) return code === 403 || code === 401 ? 'лише адміністратор' : code === 507 ? 'не вміщається' : code ? `пристрій відмовив (${code})` : 'обрив зв\'язку';
    }
    return '';
  } catch (e) { return e.name === 'TimeoutError' ? 'репозиторій не відповідає' : e.message; }
}
const dropObj = async (c) => { for (const path of [objAt(c), ...(ownIde(c) ? [`/index/${c.name}/ide.js`] : [])]) await doc('DELETE', path); };
const stands = (n, c) => sums(n)[c.cls] !== undefined;
const descOf = async (url, kind) => {
  const r = await fetch(url + kind + '.sa', { signal: AbortSignal.timeout(6000), cache: 'no-cache' });
   if (r.ok) { const q = fromText(await r.text(), kind + '.sa', DNAMES), o = DESC.obj(q, kind); RECS.set(o, q); return o; }
  if (r.ok) return DESC.obj(fromText(await r.text(), kind + '.sa', DNAMES), kind);
  if (r.status !== 404) throw new Error('HTTP ' + r.status);
  return get(url + kind + '.json', 'json');
};
const MAX = 4608;
const MAX_CHIP = 8192;
const out = (n, k, v) => { n.v[k] = v; n.say?.(k, v); };
const nums = (v) => { const r = recs(v); return new Set(r ? r.map((x) => (x[0] === undefined ? NaN : +x[0])) : String(v ?? '').split(',').map((x) => x.trim()).filter(Boolean).map(Number)); };
const WEBC = cl(105, 'webc');
const usedOf = (v) => { const r = recs(v), all = nums(v);
  if (!r || !r.some((x) => x.cls === WEBC)) return { dev: all, web: all };
  const set = (q) => new Set(q.map((x) => (x[0] === undefined || !/^\d+$/.test(String(x[0])) ? NaN : +x[0])));
  return { dev: set(r.filter((x) => x.cls !== WEBC)), web: set(r.filter((x) => x.cls === WEBC)) }; };
const used = (n, c) => usedOf(n.v.used)[c.platform === 'web' ? 'web' : 'dev'];
const have = (n) => nums(n.v.have);
const sums = (n) => { const r = recs(n.v.sums);
  return Object.fromEntries(r ? r.filter((x) => x[0] !== undefined).map((x) => [+x[0], x[1] === undefined ? '-' : String(x[1])]) : String(n.v.sums ?? '').split(',').map((x) => x.trim().split(':')).filter((p) => p.length === 2).map(([c, s]) => [+c, s])); };
const webs = (n) => { const r = recs(n.v.webs); return new Set(r ? r.map((x) => String(x[0] ?? '')).filter(Boolean) : String(n.v.webs ?? '').split(',').map((x) => x.trim()).filter(Boolean)); };
const own = (n, c) => c.platform === 'web' && n.v.webs != null && webs(n).has(c.name);
let WEB = null;
const webMod = () => (WEB ||= import(new URL('web.js' + new URL(import.meta.url).search, import.meta.url).href).catch(() => (WEB = null)));
const ARCH = ['aarch64', 'x86_64'];
const filed = (n, c) => !!c.so && sums(n)[c.cls] !== undefined;
const fixed = (n, c) => !!c.core && !filed(n, c) && (!c.so || have(n).has(c.cls));
const state = (n, c) => {
  if (c.platform === 'web') return own(n, c) || (n.sys || n.web)?.has(c.name) ? 'have' : '';
  if (filed(n, c)) { const s = sums(n)[c.cls]; return s && s !== '-' && !c.crcs.includes(s) ? 'upd' : 'have'; }
  if (c.core) return have(n).has(c.cls) ? 'have' : '';
  if (n.diff?.has(c.cls)) return 'upd';
  const s = sums(n)[c.cls];
  if (!have(n).has(c.cls) && s === undefined) return '';
  return s && s !== '-' && c.crc && s !== c.crc ? 'upd' : 'have';
};

const platformOf = (n) => n.v.platform || new URLSearchParams(globalThis.location?.search || '').get('platform') || 'esp8266';
def(57, 'repo', ['in', 'urls', 'cls', 'url', 'pick', 'repos', 'note', 'find', 'have', 'sums', 'mode', 'used', 'platform', 'docs', 'webs'], ['plug', 'save', 'drop', 'relink'],
  ['load', 'choose', 'fetch', 'add', 'del', 'done', 'fail'], {
  make(n) {
    n.cat = []; n.busy = ''; n.err = {}; n.seen = null;
    if (n.v.mode !== 'list') n.el = host(n).appendChild(el('div', 'mk ' + (n.v.cls || '')));
    setTimeout(() => this.set(n, 'urls'), 0);
  },
  set(n, s) {
    if (s === 'urls') {
      const now = lines(n.v.urls).join('\n');
      if (now === n.seen) return;
      n.seen = now;
      out(n, 'repos', now);
      if (n.v.mode !== 'list') this.load(n);
    }
    else if (s === 'find' || s === 'have' || s === 'sums' || s === 'pick' || s === 'used' || s === 'webs' || s === 'docs') {
      const k = String(n.v[s] ?? '');
      if ((n.last ||= {})[s] === k) return;
      n.last[s] = k;
      this.draw(n);
       if (s === 'sums') this.heal(n);
    }
  },
  draw(n) {
    if (!n.el) return;
    const q = String(n.v.find || '').trim().toLowerCase(), shown = n.cat.filter((c) => !q || (c.name + ' ' + c.title).toLowerCase().includes(q));
    const want = location.hash.slice(1);
    n.el.textContent = '';
    const host0 = n.el, list = n.el.appendChild(el('div', 'mk-list'));
    n.el = list;
    if (!shown.length) n.el.appendChild(el('div', 'mk-empty', n.cat.length ? 'нічого не знайдено' : lines(n.v.urls).length ? `для ${platformOf(n)} у каталозі нічого` : 'репозиторіїв немає — додай у «Налаштуваннях»'));
    for (const cat of [...new Set(shown.map((c) => c.category))]) {
      n.el.appendChild(el('div', 'mk-cat', cat));
      const grid = n.el.appendChild(el('div', 'mk-grid'));
      for (const c of shown.filter((x) => x.category === cat)) {
        const st = state(n, c), busy = n.busy === c.name || n.busy === '-' + c.name, err = n.err[c.name], inUse = !!st && used(n, c).has(c.cls);
        const t = grid.appendChild(el('div', 'mk-tile' + (st ? ' ' + st : '') + (inUse ? ' used' : '') + (busy ? ' busy' : '') + (err ? ' err' : '')));
        t.dataset.name = c.name;
        if (want && (want === c.name || want === String(c.cls))) { t.classList.add('want'); requestAnimationFrame(() => { if (t.isConnected && !n.wanted) { n.wanted = 1; t.scrollIntoView({ block: 'nearest' }); } }); }
        t.title = `${c.name} — ${c.title}${c.size ? ' · ' + c.size + ' Б' : ''}\n` + (err ? 'не вийшло: ' + err : busy ? (n.busy[0] === '-' ? 'знімаю…' : 'ставлю…') : st === 'have' ? (inUse ? 'стоїть на пристрої і задіяна в схемі' : 'стоїть на пристрої; ✕ — зняти') : st === 'upd' ? 'є оновлення — клац, щоб оновити' + (inUse ? ' (задіяна в схемі: оновиться, коли її приберуть з поля)' : '; ✕ — зняти') : 'клац — встановити');
        const i = t.appendChild(el('i', 'mk-ico'));
        if (c.icon) i.style.setProperty('--ico', `url("${c.from + c.icon}")`); else { i.className = 'mk-ico mk-letter'; i.textContent = c.name[0].toUpperCase(); }
        t.appendChild(el('span', 'mk-name', c.name));
        const pg = n.prog?.name === c.name ? n.prog : null;
        if (pg) {
          t.classList.add('prog');
          t.appendChild(el('span', 'mk-stage', pg.text));
          const bar = t.appendChild(el('i', 'mk-bar' + (pg.p < 0 ? ' run' : '') + (pg.bad ? ' bad' : '')));
          if (pg.p >= 0) bar.style.setProperty('--p', pg.p + '%');
        }
        if (fixed(n, c)) t.title = `${c.name} — ${c.title}\n` + (st ? 'вбудована в ядро цього пристрою' : 'у цьому ядрі її немає — прийде з оновленням ядра');
        if (st && own(n, c)) {
          t.appendChild(el('b', 'mk-mark', '✓'));
          const x = t.appendChild(el('button', 'mk-x', '✕'));
          x.title = 'Зняти з пристрою';
          x.onclick = (e) => { e.stopPropagation(); this.web(n, c, 'drop'); };
        }
        else if (st && (c.platform === 'web' || fixed(n, c))) t.appendChild(el('b', 'mk-mark', '✓'));
        else if (st) {
          t.appendChild(el('b', 'mk-mark', st === 'upd' ? '↑' : '✓'));
          if (inUse) t.appendChild(el('span', 'mk-use', 'у схемі'));
          else {
            const x = t.appendChild(el('button', 'mk-x', '✕'));
            x.title = 'Зняти з пристрою';
            x.onclick = (e) => { e.stopPropagation(); this.drop(n, c); };
          }
        }
        t.onclick = () => { n.v.pick = c.name; if (st !== 'have' && !n.busy) this.fetch(n, c.name); else this.draw(n); };
        if (fixed(n, c)) t.onclick = () => { n.v.pick = c.name; out(n, 'note', st ? `${c.name} вбудована в ядро — ставити нічого` : `${c.name}: у цьому ядрі її немає — прийде з оновленням ядра`); this.draw(n); };
      }
    }
    n.el = host0;
    const who = String(n.busy || '').replace(/^-/, '');
    const msg = n.busy ? (n.busy[0] === '-' ? `Знімаю ${who} і звільняю місце — не вимикай живлення` : `Ставлю ${who} — не вимикай живлення`)
      : n.said ? n.said.text : n.v.note || '';
    const sb = n.el.appendChild(el('div', 'mk-status' + (n.busy ? ' busy' : n.said?.bad ? ' bad' : '')));
    sb.appendChild(el('span', 'mk-msg', msg));
    if (n.busy) sb.appendChild(el('i', 'mk-run'));
  },
  async load(n) {
    const all = lines(n.v.urls).filter(okUrl), cat = [], bad = [], plat = platformOf(n);
    if (!all.length) { n.cat = []; out(n, 'note', ''); this.draw(n); return; }
    for (const u of all) {
      const from = root(u);
      try {
        const ents = (await get(from + 'data/index/index.json', 'json')).entities || [], at = new Map(ents.map((e) => [e.path, e]));
        const chain = [plat];
        for (let f = ents.find((x) => x.name === plat); f?.parent && chain.length < 8;) {
          const up = ents.find((x) => x.name === f.parent || x.id === f.parent), nm = up?.name || f.parent;
          if (chain.includes(nm)) break;
          chain.push(nm); f = up;
        }
        const core = chain.includes('linux') || chain.includes('esp32'), tbl = core ? await tableOf(from).catch(() => []) : [];
        const all2 = ents.filter((e) => e.type === 'repository' && dir(e.path)), own = all2.filter((e) => e.platform === plat);
        const repos = own.length ? own : all2.filter((e) => !e.platform || chain.includes(e.platform));
        if (!repos.length) throw new Error('у реєстрі немає сутності-репозиторію');
        const want = [];
        for (const rp of new Set([...repos, ...all2.filter((e) => !e.platform)])) for (const [path, kind] of rows(await get(from + rp.path + 'sota.md', 'text'))) {
          if (!kind.startsWith('component/')) continue;
          const e = at.get(path), pf = String(kind.split('/')[1] || e?.platform || '').split('+').find((x) => chain.includes(x));
          if (e && dir(path) && pf && (pf === 'web' || repos.includes(rp)) && /^[a-z][\w-]{0,30}$/.test(e.name) && !cat.some((x) => x.path === path) && !want.some((x) => x.path === path)) want.push({ e, path, pf });
        }
        cat.push(...(await Promise.all(want.map(async ({ e, path, pf }) => {
          const c = { path, name: e.name, title: String(e.title || '').split(' — ').slice(1).join(' — ').slice(0, 80) || e.name, from, platform: pf === 'web' ? 'web' : 'device', board: pf, icon: path + e.name + '.svg', category: 'DEVICE', size: 0, cls: 0, crc: '' };
          try {
            if (pf === 'web') { const conf = await descOf(from + path, 'conf'); c.cls = +conf.plc?.id || 0; c.category = String(conf.category || 'UI').toUpperCase().slice(0, 24); c.conf = conf; }
            else if (core) {
              const k = tbl.find((x) => x.name === e.name);
              if (!k) return null;
              c.core = true; c.cls = +k.id;
              {
                const files = chain.includes('linux') ? ARCH.map((a) => [a, e.name + '.' + a + '.so']) : [['esp32', e.name + '.esp32.plug']];
                const so = Object.fromEntries((await Promise.all(files.map(async ([a, f]) => [a, await get(from + path + f, 'arrayBuffer').then((b) => new Uint8Array(b)).catch(() => null)]))).filter((x) => x[1]?.length));
                if (Object.keys(so).length) { c.so = so; c.crcs = Object.values(so).map(crc32); c.size = Math.max(...Object.values(so).map((b) => b.length)); if (so.esp32) c.chip = 'esp32'; }
              }
              const ed = await descOf(from + path, 'edit').catch(() => ({}));
              c.category = String(ed.category || 'Device').toUpperCase().slice(0, 24);
               c.ed = ed; c.row = k.row;
              c.libs = Array.isArray(ed.libs) ? ed.libs.map(String).filter((x) => /^[a-z][\w-]{0,30}$/.test(x) && x !== e.name) : [];
            }
            else {
              const buf = new Uint8Array(await get(from + path + e.name + '.plug', 'arrayBuffer')), w = new DataView(buf.buffer), k = buf.length >= 12 ? w.getUint32(8, true) : 0;
              c.plug = path + e.name + '.plug'; c.buf = buf; c.size = buf.length; c.crc = crc32(buf);
              c.cls = k < 512 && 12 + 4 * k + 12 <= buf.length ? w.getUint32(12 + 4 * k + 8, true) : 0;
              const ed = await descOf(from + path, 'edit').catch(() => ({}));
              c.category = String(ed.category || 'Device').toUpperCase().slice(0, 24);
              c.libs = Array.isArray(ed.libs) ? ed.libs.map(String).filter((x) => /^[a-z][\w-]{0,30}$/.test(x) && x !== e.name) : [];
            }
            return c;
          } catch (err) { return null; }
        }))).filter(Boolean));
      } catch (e) { bad.push(u.replace(/^https?:\/\//, '').split('/')[0] + (e.name === 'TimeoutError' ? ' не відповідає' : ': ' + e.message)); }
    }
    if (!n.sys && !(n.sys = await (await webMod())?.sys()) && !n.web) {
      try { const d = await (await fetch('/index/index.json')).json(); n.web = new Set((d.entities || []).filter((e) => e.platform === 'web').map((e) => e.name)); } catch (e) { n.web = new Set(); }
    }
    n.cat = cat;
    out(n, 'note', bad.length ? `недосяжні: ${bad.join('; ')}` : cat.some((c) => c.so) ? 'Деталь із ✕ стоїть файлом — знімається; ✓ без ✕ — частина ядра цього пристрою'
      : cat.some((c) => c.core) ? 'Деталі пристрою тут вбудовано в ядро: ✓ — є в цьому ядрі; ставити й знімати нічого' : '');
    this.draw(n);
    this.relink(n);
     this.heal(n);
  },
  async heal(n) {
    for (const c of n.cat) {
      if (!c.so || !c.row || !stands(n, c) || n.busy || (n.healed ||= new Set()).has(c.cls)) continue;
      n.healed.add(c.cls);
      if (await fetch(objAt(c), { cache: 'no-cache' }).then((r) => r.status === 404, () => false)) await layObj(c);
    }
  },
  async fetch(n, name) {
    const want = name || String(n.v.pick || '').split(' ')[0], c = n.cat.find((x) => x.name === want);
    if (!c) return out(n, 'note', want ? `«${want}» у каталозі немає` : 'вибери деталь у каталозі');
    if (fixed(n, c)) return out(n, 'note', `${c.name} — деталь ядра: ставиться з оновленням ядра`);
    if (state(n, c) === 'have') return out(n, 'note', `${c.name} уже на пристрої`);
    if (c.platform === 'web') return this.web(n, c, 'put');
    const lack = (c.libs || []).filter((x) => !n.cat.some((k) => k.name === x && k.platform === 'device'));
    if (lack.length) { n.after = null; n.err[c.name] = `бібліотеки ${lack.join(', ')} у каталозі немає`; return this.stage(n, c.name, 100, 'не вийшло', true); }
    const need = (c.libs || []).map((x) => n.cat.find((k) => k.name === x)).filter((k) => !state(n, k)), dead = need.filter((k) => k.core && !k.so);
    if (dead.length) { n.after = null; n.err[c.name] = `бібліотека ${dead.map((k) => k.name).join(', ')} приходить лише з оновленням ядра`; return this.stage(n, c.name, 100, 'не вийшло', true); }
    if (need.length) { n.after = [...need.slice(1).map((k) => k.name), c.name, ...(n.after || [])]; return this.fetch(n, need[0].name); }
    if (c.so) return this.so(n, c, 0);
    n.busy = c.name; delete n.err[c.name]; this.stage(n, c.name, 0, 'завантаження 0%');
    try {
      let buf = c.buf;
      if (!buf) {
        const r = await fetch(c.from + c.plug, { signal: AbortSignal.timeout(8000) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const all = +r.headers.get('content-length') || c.size || 0, parts = [];
        let got = 0;
        for (const rd = r.body.getReader(); ;) {
          const { done, value } = await rd.read();
          if (done) break;
          parts.push(value); got += value.length;
          if (all) this.stage(n, c.name, Math.min(50, Math.round(got * 50 / all)), `завантаження ${Math.min(100, Math.round(got * 100 / all))}%`);
        }
        buf = new Uint8Array(got);
        for (let o = 0, i = 0; i < parts.length; o += parts[i].length, i++) buf.set(parts[i], o);
      }
      this.stage(n, c.name, 50, 'завантажено');
      if (buf.length > MAX) throw new Error(`завелика: ${buf.length} Б`);
      this.stage(n, c.name, -1, 'ставлю й запускаю на пристрої…');
      n.doc = c;
      emit(n, 0, b64(buf));
    } catch (e) { n.busy = ''; n.err[c.name] = e.name === 'TimeoutError' ? 'репозиторій не відповідає' : e.message; this.stage(n, c.name, 100, 'не вийшло', true); }
  },
  async so(n, c, i) {
    const order = [...new Set([n.arch, ...ARCH, ...Object.keys(c.so)])].filter((a) => c.so[a]), buf = c.so[order[i]];
    n.busy = c.name; delete n.err[c.name]; n.lay = { c, i, more: i + 1 < order.length, arch: order[i] };
    this.stage(n, c.name, -1, 'ставлю й запускаю на пристрої…');
    n.doc = c;
     if (!i && !(c.chip && buf.length > MAX_CHIP)) {
      const why = await layObj(c);
      if (why) { n.busy = ''; n.lay = null; n.doc = null; n.after = null; n.err[c.name] = why; if (!stands(n, c)) void dropObj(c); return void this.stage(n, c.name, 100, 'не вийшло', true); }
    }
    if (buf.length <= MAX) return void emit(n, 0, b64(buf));
    if (c.chip && buf.length > MAX_CHIP) { n.busy = ''; n.lay = null; n.doc = null; n.err[c.name] = `завелика: ${buf.length} Б`; return void this.stage(n, c.name, 100, 'не вийшло', true); }
    const m = await webMod(), code = m ? await m.lay(c.cls, buf) : -1;
    if (code >= 200 && code <= 299) return void emit(n, 0, `/~/plug/${c.cls}.plug`);
    n.busy = ''; n.lay = null; n.doc = null;
     if (!stands(n, c)) void dropObj(c);
    n.err[c.name] = code < 0 ? 'на цій платі файли не кладуться' : code === 403 || code === 401 ? 'лише адміністратор' : code === 413 ? 'файл завеликий для пристрою'
      : code === 405 && c.chip ? `ядро пристрою не приймає файлів понад ${MAX} Б — оновіть ядро` : code ? `пристрій відмовив (${code})` : 'обрив зв\'язку';
    this.stage(n, c.name, 100, 'не вийшло', true);
  },
  async web(n, c, how) {
    const m = await webMod();
    if (m) return m[how](this, n, c, webs);
    n.err[c.name] = 'на цій платі веб-компоненти не ставляться'; this.stage(n, c.name, 100, 'не вийшло', true);
  },
  async relink(n) {
    for (const c of n.cat) {
      if (c.platform !== 'device' || !c.buf || (n.relinked ||= new Set()).has(c.cls) || !have(n).has(c.cls) || sums(n)[c.cls] !== '-') continue;
      n.relinked.add(c.cls);
      n.relinking = c.cls;
      emit(n, 3, b64(c.buf));
      await new Promise((r) => setTimeout(r, 800));
      n.relinking = 0;
    }
  },
  stage(n, name, p, text, bad) {
    clearTimeout(n.progT);
    n.prog = { name, p, text, bad };
    if (p >= 100) n.progT = setTimeout(() => { n.prog = null; this.draw(n); }, 2000);
    this.draw(n);
  },
  pagesUse(n, c) { const u = usedOf(n.v.used).web; return u.has(c.cls) || [...u].some(Number.isNaN); },
  drop(n, c, auto) {
    if (n.busy) return;
    const on = n.cat.filter((k) => k !== c && k.platform === 'device' && (k.libs || []).includes(c.name) && state(n, k)).map((k) => k.name);
    if (on.length) {
      n.err[c.name] = `на ній стоїть ${on.join(', ')} — спершу зніми ${on.length > 1 ? 'їх' : 'його'}`;
      n.said = { text: `${c.name}: ${n.err[c.name]}`, bad: true }; clearTimeout(n.saidT); n.saidT = setTimeout(() => { n.said = null; this.draw(n); }, 6000);
      return this.draw(n);
    }
    if (!auto && !globalThis.confirm?.(`Зняти ${c.name} з пристрою?`)) return;
    n.busy = '-' + c.name; delete n.err[c.name]; this.stage(n, c.name, -1, 'знімаю й звільняю місце…');
    n.doc = c;
    emit(n, 2, c.cls);
  },
  edit(n, url, add) {
    const u = String(url || n.v.url || '').trim(), now = lines(n.v.urls);
    if (add && !okUrl(u)) return out(n, 'note', 'адреса репозиторію — http(s)://… без пробілів');
    const next = add ? [...now.filter((x) => x !== u), u] : now.filter((x) => x !== u && root(x) !== root(u));
    n.v.urls = recs(n.v.urls) ? sources(next) : next.join('\n');
    out(n, 'note', '');
    emit(n, 1, n.v.urls);
    this.set(n, 'urls');
  },
  call(n, p, arg) {
    const name = this.points[p];
    if (name === 'load') this.load(n);
    else if (name === 'choose') { n.v.pick = String(arg ?? '').split(' ')[0]; this.draw(n); }
    else if (name === 'fetch') this.fetch(n, arg ? String(arg).split(' ')[0] : '');
    else if (name === 'add') this.edit(n, arg, true);
    else if (name === 'del') this.edit(n, arg, false);
    else if (name === 'done' || name === 'fail') {
      const code = +arg, who = String(n.busy).replace(/^-/, '');
      const lay = n.lay && n.lay.c.name === who && n.busy[0] !== '-' ? n.lay : null;
      n.lay = null;
      if (lay && name === 'fail' && code === 400 && lay.more) { n.busy = ''; return void this.so(n, lay.c, lay.i + 1); }
      if (lay && name === 'done' && !lay.c.chip) n.arch = lay.arch;
      if (name === 'fail' && n.relinking && !n.busy) { (n.diff ||= new Set()).add(n.relinking); n.relinking = 0; return this.draw(n); }
      if (who) n.said = { text: name === 'done' ? (n.busy[0] === '-' ? `${who} знято, місце звільнено` : `${who} встановлено`) : `${who}: не вийшло`, bad: name !== 'done' };
      if (who) n.prog = { name: who, p: 100, text: name === 'done' ? (n.busy[0] === '-' ? 'знято' : 'готово') : 'не вийшло', bad: name !== 'done' };
      if (who) { clearTimeout(n.progT); n.progT = setTimeout(() => { n.prog = null; this.draw(n); }, 2000); }
      clearTimeout(n.saidT); n.saidT = setTimeout(() => { n.said = null; this.draw(n); }, 6000);
      if (name === 'fail' && who) n.err[who] = code === 409 ? (n.busy[0] === '-' ? 'стоїть у схемі — спершу прибери її з поля' : 'така сама вже стоїть або зайнята в схемі')
        : code === 403 ? 'немає права' : code === 507 ? 'на пристрої немає місця' : code === 415 ? 'деталь зібрано для іншого процесора'
        : code === 424 ? 'спершу поставте деталь, на якій вона стоїть'
        : code === 404 && lay ? 'покладений файл на пристрої не знайшовся — спробуйте ще раз'
        : code === 400 ? (lay?.c.chip ? 'файл деталі пошкоджено або він під інше ядро' : lay ? 'файл не для процесора цього пристрою' : 'файл — не деталь') : 'пристрій відмовив' + (code ? ` (${code})` : '');
      const doc = n.doc, off = n.busy[0] === '-';
      n.doc = null;
      if (name === 'done' && who && off) {
        const c = n.cat.find((x) => x.name === who), free = (c?.libs || []).map((x) => n.cat.find((k) => k.name === x))
          .filter((k) => k && (!k.core || filed(n, k)) && state(n, k) && !used(n, k).has(k.cls) && !n.cat.some((o) => o !== c && (o.libs || []).includes(k.name) && state(n, o)));
        if (free.length) n.after = [...free.map((k) => '-' + k.name), ...(n.after || [])];
      }
      const next = name === 'done' && who && n.after?.length ? n.after.shift() : null;
      if (name !== 'done') n.after = null;
       if (doc?.so && doc.name === who) { if (off ? name === 'done' : name === 'fail' && !stands(n, doc)) void dropObj(doc); } else
      if (name === 'done' && doc && doc.name === who) void webMod().then((m) => m?.part(doc, off ? 'drop' : '')).then((why) => {
        if (!why) return;
        n.said = { text: off ? `${who} знято; файли редактора пристрій не зняв: ${why}` : `${who} встановлено, але файли редактора на пристрій не лягли: ${why} — полів деталі в редакторі не буде, поставте її ще раз`, bad: true };
        clearTimeout(n.saidT); n.saidT = setTimeout(() => { n.said = null; this.draw(n); }, 12000);
        this.draw(n);
      });
      n.busy = ''; this.draw(n);
      if (next) { const k = n.cat.find((x) => x.name === next.replace(/^-/, '')); if (k) { if (next[0] === '-') this.drop(n, k, true); else this.fetch(n, k.name); } }
    }
  } });
window.sota.kit('repo');
