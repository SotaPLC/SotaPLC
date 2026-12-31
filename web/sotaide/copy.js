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
const f32 = (x) => Math.fround(x);
function num(v) {
  const x = f32(v);
  let t = String(x);
  for (let p = 1; p <= 9; p++) { const s = x.toPrecision(p); if (f32(parseFloat(s)) === x) { t = String(parseFloat(s)); break; } }
  return /[.e]/.test(t) || !Number.isFinite(x) ? t : t + '.0';
}
const str = (s) => '"' + s.replace(/["\\]|[\x00-\x1f\x7f]/g, (c) => (c === '"' || c === '\\' ? '\\' + c : '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))) + '"';
function val(v) {
  if (v === null || typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (typeof v === 'string') return str(v);
  if (v && typeof v === 'object' && 'ref' in v) return '#' + v.ref;
  if (v && typeof v === 'object' && 'f' in v) return num(v.f);
  throw new Error('значення, якого текст не несе: ' + JSON.stringify(v));
}
const pairs = (p) => p.map(([k, v]) => ` ${k}=${val(v)}`).join('');
function toLine(r, byId = new Map()) {
  switch (r.op) {
    case 'main': return `main ${val(r.address)} ${val(r.group)} ${r.platform}`;
    case 'CLASS': return `CLASS ${byId.get(r.class) ?? r.class}${pairs(r.pairs)}`;
    case 'CHANGE': return `CHANGE #${r.ref}${pairs(r.pairs)}`;
    case 'WIRE': return `WIRE ${r.sort ? 'v' : 'l'} #${r.src} .${r.sp} #${r.dst} .${r.dp}`;
    case 'UNMAKE': return `UNMAKE #${r.ref}`;
  }
  throw new Error('запис, якого текст не несе: ' + r.op);
}
export { fromText, toLine };
export const MARK = '# sota-copy 2', CLIP_DEEP_MAX = 262144;

export class ClipError extends Error {
  constructor(message, info) { super(message); Object.assign(this, info); }
}

export function makeClip(j, parse, line) {
  const size = (t) => new TextEncoder().encode(t).length;
  const head = (group, platform) => ({ op: 'main', address: null, group, platform });
  const counted = (r) => r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE';
  const KEY = j.layRec({ key: '' }).pairs[0][0], NAME = j.layRec({ name: '' }).pairs[0][0], AT = j.layRec({ at: null }).pairs[0][0], LAYER = j.layRec({ key: '' }).class;
  const deep = (text) => typeof text === 'string' && text.trimStart().startsWith(MARK);

  function text(model, max = CLIP_DEEP_MAX) {
    const parts = [], sizes = {};
    for (const g of model.groups) {
      const recs = [head(g.name, g.platform), ...g.recs, ...(g.lay?.length ? [head(null, 0), ...g.lay] : [])], t = recs.map(line).join('\n');
      sizes[g.name] = size(t) + 1;
      parts.push(t);
    }
    const place = Object.entries(model.place || {});
    if (place.length) parts.push([head('.place', 0), ...place.map(([name, p]) => j.layRec({ name, value: p.n, label: p.kind }))].map(line).join('\n'));
    if (model.drop?.length) parts.push([head('.drop', 0), ...model.drop.map((d) => j.layRec({ key: d.group, name: d.node, label: d.field }))].map(line).join('\n'));
    parts.push([head('.end', 0), j.layRec({ value: model.groups.length })].map(line).join('\n'));
    const out = MARK + '\n' + parts.join('\n') + '\n', n = size(out);
    if (n > max) {
      const big = Object.keys(sizes).sort((a, b) => sizes[b] - sizes[a])[0];
      throw new ClipError(`копія завелика: вийшло ${n} Б, межа ${max} Б; найбільша група «${big}» — ${sizes[big]} Б`, { size: n, max, group: big });
    }
    return out;
  }

  function read(t, max = CLIP_DEEP_MAX) {
    if (!deep(t)) throw new ClipError('це не копія схеми углиб');
    if (size(t) > max) throw new ClipError(`копія завелика: ${size(t)} Б, межа ${max} Б`, { size: size(t), max });
    const model = { groups: [], place: {}, drop: [] };
    let g = null, part = '', layer = false, end = -1;
    for (const r of parse(t, 'копія')) {
      if (r.op === 'main') {
        if (r.address !== null) throw new ClipError('у копії заголовок з адресою пристрою: копія не привʼязана до пристроїв');
        if (r.group === null) { if (!g) throw new ClipError('шар редактора без групи'); layer = true; continue; }
        if (typeof r.group !== 'string' || !r.group) throw new ClipError('заголовок групи без імені');
        layer = false;
        if (r.group[0] === '.') { part = r.group; g = null; continue; }
        if (model.groups.some((x) => x.name === r.group)) throw new ClipError(`група «${r.group}» у копії двічі`);
        part = '';
        model.groups.push(g = { name: r.group, platform: r.platform, recs: [], lay: [] });
        continue;
      }
      if (part) {
        const v = j.layVal(r);
        if (!v) continue;
        if (part === '.place' && typeof v.name === 'string') model.place[v.name] = { n: v.value, ...(v.label !== undefined ? { kind: v.label } : {}) };
        else if (part === '.drop') model.drop.push({ group: v.key, node: v.name, field: v.label });
        else if (part === '.end') end = v.value;
        continue;
      }
      if (!g) throw new ClipError('запис до заголовка групи');
      if (r.op !== 'CLASS' && r.op !== 'WIRE' && !(r.op === 'CHANGE' && r.ref === 0)) throw new ClipError(`у групі копії лише записи CLASS, WIRE і контур CHANGE #0, а тут ${r.op}${r.op === 'CHANGE' ? ' #' + r.ref : ''}`);
      (layer ? g.lay : g.recs).push(r);
    }
    if (end !== model.groups.length || !model.groups.length) throw new ClipError('копія неповна: текст обірвано (кінцевого пакета немає або груп менше, ніж названо)');
    return model;
  }

  function subset(recs, keep) {
    const map = {}, out = [];
    let n = 0;
    for (const r of recs) {
      if (r.op === 'CHANGE' && r.ref === 0 && keep(0, r)) out.unshift(r);
      if (!counted(r)) continue;
      n++;
      if (r.op === 'UNMAKE') continue;
      if (r.op === 'WIRE') {
        if (map[r.src] && map[r.dst]) { out.push({ ...r, src: map[r.src], dst: map[r.dst] }); map[n] = out.length; }
        continue;
      }
      if (!keep(n, r)) continue;
      const refs = r.pairs.filter(([, v]) => v && typeof v === 'object' && 'ref' in v);
      if (refs.some(([, v]) => !map[v.ref])) continue;
      out.push(refs.length ? { ...r, pairs: r.pairs.map(([s, v]) => [s, v && typeof v === 'object' && 'ref' in v ? { ref: map[v.ref] } : v]) } : r);
      map[n] = out.length;
    }
    return { recs: out, map };
  }

  function strip(recs, { secret = () => false, address = () => false } = {}) {
    const dropped = [];
    let n = 0;
    const out = recs.map((r) => {
      if (counted(r)) n++;
      if (r.op !== 'CLASS') return r;
      const pairs = r.pairs.filter(([s, v]) => {
        if (address(r.class, s)) return false;
        if (!secret(r.class, s)) return true;
        if (v !== null && v !== '') dropped.push({ n, class: r.class, slot: s });
        return false;
      });
      return pairs.length === r.pairs.length ? r : { ...r, pairs };
    });
    return { recs: out, dropped };
  }

  function rename(model, names, link = () => false) {
    const nm = (x) => (typeof x === 'string' && Object.prototype.hasOwnProperty.call(names, x) ? names[x] : x);
    const rec = (r) => (r.op === 'CLASS' && link(r.class) && r.pairs.some(([s, v]) => s === 0 && nm(v) !== v) ? { ...r, pairs: r.pairs.map(([s, v]) => [s, s === 0 ? nm(v) : v]) } : r);
    const lay = (r) => {
      if (r.op !== 'CLASS' || r.class !== LAYER) return r;
      const at = r.pairs.some(([s]) => s === AT);
      return r.pairs.some(([s, v]) => (s === KEY || (s === NAME && at)) && nm(v) !== v) ? { ...r, pairs: r.pairs.map(([s, v]) => [s, s === KEY || (s === NAME && at) ? nm(v) : v]) } : r;
    };
    return {
      groups: model.groups.map((g) => ({ name: nm(g.name), platform: g.platform, recs: g.recs.map(rec), lay: (g.lay || []).map(lay) })),
      place: Object.fromEntries(Object.entries(model.place || {}).map(([k, v]) => [nm(k), v])),
      drop: (model.drop || []).map((d) => ({ ...d, group: nm(d.group) })),
    };
  }

  function needs(model, layer = LAYER) {
    const out = {};
    for (const g of model.groups) {
      const p = model.place?.[g.name];
      if (!p) continue;
      const o = (out[p.n] ||= { kind: p.kind, groups: [], classes: [] });
      o.groups.push(g.name);
      for (const r of g.recs) if (r.op === 'CLASS' && r.class !== layer && !o.classes.includes(r.class)) o.classes.push(r.class);
    }
    for (const o of Object.values(out)) o.classes.sort((a, b) => a - b);
    return out;
  }

  return { deep, text, read, subset, strip, rename, needs };
}

export const TPL_PART = '.tpl', TPL_LIST = '# sota-tpl 1', TPL_SECTION = 'Шаблони', TPL_NAME_MAX = 23;

export class TplError extends Error {
  constructor(message, info) { super(message); Object.assign(this, info); }
}

const LAT = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'yi', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', ы: 'y', э: 'e', ё: 'yo', ъ: '', 'ʼ': '', '’': '', "'": '' };

export function makeTpl(j, parse, line) {
  const clip = makeClip(j, parse, line);
  const size = (t) => new TextEncoder().encode(t).length;
  const head = (group, platform) => ({ op: 'main', address: null, group, platform });
  const field = (name, value) => j.layRec({ name, value });
  const FIELDS = ['title', 'icon', 'section'];

  function ident(title) {
    const t = String(title ?? '').trim();
    if (!t) throw new TplError('дайте групі назву: вона стане іменем компонента');
    const lat = [...t.toLowerCase()].map((c) => (Object.prototype.hasOwnProperty.call(LAT, c) ? LAT[c] : c)).join('');
    const name = lat.replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+/, '').slice(0, TPL_NAME_MAX).replace(/-+$/, '');
    if (!name) throw new TplError(`з назви «${t}» не виходить ім'я компонента: у ній потрібна хоч одна літера`);
    return name;
  }

  function make(model, h, max = CLIP_DEEP_MAX) {
    const title = String(h?.title ?? '').trim(), name = ident(title);
    const body = clip.text(model, Number.MAX_SAFE_INTEGER), end = body.lastIndexOf(line(head('.end', 0)));
    const part = [head(TPL_PART, 0), field('name', name), field('title', title), field('icon', typeof h?.icon === 'string' ? h.icon : ''), field('section', String(h?.section || TPL_SECTION))].map(line).join('\n') + '\n';
    const out = body.slice(0, end) + part + body.slice(end), n = size(out);
    if (n > max) throw new TplError(`шаблон «${title}» завеликий: вийшло ${n} Б, межа ${max} Б`, { size: n, max });
    return out;
  }

  function read(text, max = CLIP_DEEP_MAX) {
    let model, recs, part = '';
    const h = {};
    try { model = clip.read(text, max); recs = parse(text, 'шаблон'); }
    catch (e) { if (e instanceof ClipError) throw e; throw new TplError(`шаблон зіпсовано: ${String(e.message || e).split('\n')[0]}`); }
    for (const r of recs) {
      if (r.op === 'main') { part = typeof r.group === 'string' && r.group[0] === '.' ? r.group : ''; continue; }
      if (part !== TPL_PART) continue;
      const v = j.layVal(r);
      if (v && typeof v.name === 'string' && typeof v.value === 'string') h[v.name] = v.value;
    }
    if (!h.title || !/^[a-z][a-z0-9-]{0,22}$/.test(h.name || '')) throw new TplError('це копія схеми, а не шаблон: шапки з назвою в ній немає');
    return { model, head: { name: h.name, title: h.title, icon: h.icon || '', section: h.section || TPL_SECTION } };
  }

  function listText(list) {
    return [TPL_LIST, ...(list || []).flatMap((t) => [head(t.name, t.platform || 0), ...FIELDS.map((k) => field(k, String(t[k] ?? '')))].map(line))].join('\n') + '\n';
  }
  function list(text) {
    if (typeof text !== 'string' || !text.trim()) return [];
    const out = [];
    let cur = null, recs;
    try { recs = parse(text, 'покажчик шаблонів'); } catch (e) { throw new TplError(`покажчик шаблонів зіпсовано: ${String(e.message || e).split('\n')[0]}`); }
    for (const r of recs) {
      if (r.op === 'main') { cur = typeof r.group === 'string' && /^[a-z][a-z0-9-]{0,22}$/.test(r.group) ? { name: r.group, title: r.group, icon: '', section: TPL_SECTION, platform: r.platform || 0 } : null; if (cur) out.push(cur); continue; }
      const v = cur && j.layVal(r);
      if (v && FIELDS.includes(v.name) && typeof v.value === 'string' && (v.value || v.name === 'icon')) cur[v.name] = v.value;
    }
    return out.map(({ name, title, icon, section, platform }) => ({ name, title, icon, section, platform }));
  }
  function add(list0, t, taken = new Set()) {
    if ((list0 || []).some((x) => x.name === t.name) || taken.has(t.name)) throw new TplError(`назву «${t.title}» вже має інший компонент`, { name: t.name });
    return [...(list0 || []), { name: t.name, title: t.title, icon: t.icon || '', section: t.section || TPL_SECTION, platform: t.platform || 0 }];
  }
  const drop = (list0, name) => (list0 || []).filter((x) => x.name !== name);

  return { ident, make, read, list, listText, add, drop };
}

export function tplAttach(x) {
  const { sota, journal, table, vf, G, KIDS, ADDR, DEV, KNOWN, PLUGOF, PICK, REASON, SP, post, pack, unpack, spLoad, devView, groupIcon, note } = x;
  const INDEX = '/tpl/tpl-index.sa', doc = (name) => `/tpl/tpl-${name}.sa`, fine = (code) => code >= 200 && code < 300;
  const why = (code) => (code === 401 || code === 403 ? 'немає права запису документів на пристрої (його має власник)' : code === 413 || code === 507 ? 'на пристрої немає місця для документа'
    : code ? `пристрій відповів ${code}` : 'немає звʼязку з пристроєм');
  const put = (addr, body) => fetch(addr, { method: 'PUT', headers: { 'X-Kind': '0' }, body }).then((r) => r.status, () => 0);
  const get = (addr) => fetch(addr, { cache: 'no-store' }).then(async (r) => ({ code: r.status, text: r.ok ? await r.text() : '' }), () => ({ code: 0, text: '' }));
  const secKey = (t) => window.sota?.pal?.key?.(t) ?? t, secName = (k) => window.sota?.pal?.cat?.(k) ?? k;
  let LIST = [];
  function kit() {
    const dev = table.filter((c) => c.platform === 'esp8266' && c.cfg !== undefined), LAYER = journal.layRec({ key: '' }).class;
    const byName = new Map([...dev.map((c) => [c.name, c.id]), ['layer', LAYER]]), byId = new Map([...dev.map((c) => [c.id, c.name]), [LAYER, 'layer']]);
    return { ...makeTpl(journal, (t, where) => fromText(t, where, byName), (r) => toLine(r, byId)), taken: new Set([...dev.map((c) => c.name), 'index']) };
  }
  function tiles() {
    try {
      const t = JSON.parse(vf['esp8266/editor.json']), rest = (t.components || []).filter((c) => !String(c.type).startsWith('tpl:'));
      const mine = LIST.map((s) => ({ type: 'tpl:' + s.name, category: s.section, label: s.title, icon: s.icon || 'components', level: 1 }));
      if (JSON.stringify(t.components) === JSON.stringify([...rest, ...mine])) return;
      t.components = [...rest, ...mine];
      vf['esp8266/editor.json'] = JSON.stringify(t);
      x.relevel();
    } catch (e) {   }
  }
  function index(text) {
    try { LIST = text.trim() ? kit().list(text) : []; } catch (e) { note(String(e.message || e), true); return; }
    tiles();
  }
  async function fresh() { const got = await get(INDEX); if (got.code === 200 || got.code === 404) { index(got.text); x.indexed(got.text); } }
  function compact(got) {
    const map = { 0: 0 }, rows = got.filter((r) => r.op === 'CLASS' || r.op === 'WIRE' || r.op === 'UNMAKE');
    let k = 0;
    rows.forEach((r, i) => { if (r.op !== 'UNMAKE') map[i + 1] = ++k; });
    return rows.filter((r) => r.op !== 'UNMAKE').map((r) => (r.op === 'WIRE' ? { ...r, src: map[r.src] ?? 0, dst: map[r.dst] ?? 0 }
      : { op: 'CLASS', class: r.class, pairs: r.pairs.map(([s, v]) => [s, v && typeof v === 'object' && 'ref' in v ? { ref: map[v.ref] ?? 0 } : v]) }));
  }
  async function save(parent, node, section) {
    let title = node;
    try {
      if (KIDS[node]?.plat !== 'esp8266' || KIDS[node].parent !== parent || !G[node]) throw new Error(`«${node}» — не вузол групи пристрою: шаблон робиться з групи`);
      if (ADDR[node] === PICK) throw new Error(`групі «${node}» ще не обрано пристрою — шаблон робити ні з чого`);
      title = String(sota.getEditor?.(parent, node)?.name || node).trim();
      const t = kit(), name = t.ident(title), icon = groupIcon(node), sec = secKey(String(section || '').trim()) || undefined;
      await x.chain().catch(() => {});
      const got = await post(node, [{ op: 'QUERY', sel: 0, values: [] }]), cls = (r) => DEV['#' + r.class];
      if (got.some((r) => r.op === 'CLASS' && ['esp8266', 'web'].includes(cls(r)?.name))) throw new Error(`у групі «${node}» є вкладені групи — такий шаблон поки не робиться`);
      const lost = [];
      const recs = compact(got).map((r, i) => { const c = r.op === 'CLASS' ? cls(r) : null;
        return !c || c.stub || c.thin ? r : { ...r, pairs: r.pairs.filter(([s, v]) => {
          if (s >= c.cfg) return false;
          if (!c.secret?.includes(c.slots[s])) return true;
          if (v !== null && v !== '') lost.push({ group: name, node: c.name + (i + 1), field: c.slots[s] });
          return false; }) }; });
      const per = got.find((r) => r.op === 'CHANGE' && !r.ref)?.pairs.find(([s]) => s === 0)?.[1];
      const view = await devView(node), lay = unpack(SP.pack({ [name]: { editor: { nodes: view ? JSON.parse(view) : {} } } })).slice(1);
      await fresh();
      const list = t.add(LIST, { name, title, icon, section: sec, platform: 0 }, t.taken);
      const text = t.make({ groups: [
        { name: '_', platform: 0, recs: [{ op: 'CLASS', class: DEV.esp8266.id, pairs: [[0, name]] }], lay: [journal.layRec({ key: name, label: title, ...(icon ? { icon } : {}) })] },
        { name, platform: 0, recs: [...(per ? [{ op: 'CHANGE', ref: 0, pairs: [[0, per]] }] : []), ...recs], lay }], place: {}, drop: lost }, { title, icon, section: sec });
      const c1 = await put(doc(name), text);
      if (!fine(c1)) throw new Error(`шаблон «${title}» не покладено: ${why(c1)}`);
      const all = t.listText(list), c2 = await put(INDEX, all);
      if (!fine(c2)) { await fetch(doc(name), { method: 'DELETE' }).catch(() => {}); throw new Error(`шаблон «${title}» не покладено: ${why(c2)}`); }
      LIST = list; x.indexed(all);
      tiles();
      note(`шаблон «${title}» на панелі компонентів, розділ «${secName(list[list.length - 1].section)}»` + (lost.length ? `; секрети в шаблон не пішли: ${lost.map((d) => d.node + '.' + d.field).join(', ')}` : ''));
      for (let i = 0, el = null; i < 20 && !el; i++) {
        await new Promise((r) => setTimeout(r, 100));
        el = [...document.querySelectorAll('.sota-palette-item')].find((e) => e.dataset.type === 'tpl:' + name && e.offsetParent);
        el?.scrollIntoView({ block: 'nearest' });
      }
      return name;
    } catch (e) { note(String(e.message || e), true); return null; }
  }
  const carried = (c, kc) => !!c && !c.stub && !c.thin && (c.only ? Array.isArray(kc) && kc.includes(c.id) : !Array.isArray(kc) || kc.includes(c.id))
    && !(PLUGOF[c.name] !== undefined && x.plugs() && !x.plugs().has(PLUGOF[c.name]));
  async function place(group, name, pos) {
    let made = '', title = LIST.find((s) => s.name === name)?.title || name;
    const person = x.byPerson();
    try {
      if (x.roStop(group)) return null;
      if (G[group]?.plat !== 'esp8266') throw new Error('шаблон групи ставиться в групу пристрою');
      if (x.home() || ADDR[group]) throw new Error('шаблон поки ставиться лише в групу цього пристрою');
      const t = kit(), got = await get(doc(name));
      if (got.code === 404) throw new Error(`шаблона «${title}» на пристрої вже немає`);
      if (!fine(got.code)) throw new Error(`шаблон «${title}» не прочитано: ${why(got.code)}`);
      const { model, head } = t.read(got.text);
      title = head.title;
      if (model.groups.length !== 2) throw new Error(`у шаблоні «${title}» є вкладені групи — такий поки не ставиться`);
      const body = model.groups[1], kc = x.kcOf(group);
      for (const r of body.recs) {
        const c = r.op === 'CLASS' ? DEV['#' + r.class] : null;
        if (r.op === 'CLASS' && !carried(c, kc)) throw new Error(`на пристрої немає деталі «${c && !c.stub ? c.name : r.class}» — поставте її з магазину, тоді шаблон «${title}» стане`);
      }
      const busy = (n) => !!(G[n] || KIDS[n] || KNOWN.has(n) || sota.list(group).some((i) => i.id === n));
      let free = head.name;
      for (let k = 2; busy(free) && k < 99; k++) free = head.name.slice(0, 23 - String(k).length - 1) + '-' + k;
      if (busy(free)) throw new Error(`вільного імені для копії шаблона «${title}» немає`);
      const B = x.board(), taken = x.portsTaken(group, '', ''), mine = new Set(), lost = [];
      let n = 0;
      const recs = body.recs.map((r) => {
        if (r.op === 'CLASS' || r.op === 'WIRE') n++;
        const c = r.op === 'CLASS' ? DEV['#' + r.class] : null, ports = c && B?.ports ? x.portFields(c.name).map(([k]) => c.slots.indexOf(k)).filter((s) => s >= 0) : [];
        if (!ports.length) return r;
        return { ...r, pairs: r.pairs.map(([s, v]) => {
          if (!ports.includes(s) || !Number.isInteger(v) || v < 0) return [s, v];
          const p = x.portOf(v, B);
          if (p && (p.share ? x.mates(p, taken, c.name) : !taken.has(v) && !mine.has(v))) { if (!p.share) mine.add(v); return [s, v]; }
          lost.push(c.name + n);
          return [s, -1];
        }) };
      });
      made = free;
      const f = (await post(free, recs, null)).find((r) => r.op === 'FAIL');
      if (f) throw new Error(`пристрій не прийняв шаблон «${title}»: ${REASON[f.reason] || f.reason}`);
      const lay = SP.read(pack(free, body.lay))[free]?.editor;
      if (lay) (await spLoad(''))[free] = { editor: lay };
      await sota.dna({ [group]: { [free]: { '@c': 'c', '@k': x.tile(), main_id: `scope_${group}_ide-le-hidden` } } });
      if (!KIDS[free]) throw new Error(`вузол групи «${free}» не став — шаблон «${title}» не поставлено`);
      await x.ensure(free);
      await x.chain().catch(() => {});
      sota.setEditor?.(group, free, { ...(Array.isArray(pos) ? { pos } : {}), name: title, icon: null });
      G[free].dirty = true;
      if (person) x.mark();
      note(`шаблон «${title}» поставлено: група «${free}»` + (lost.length ? `; порт зайнятий — оберіть інший: ${[...new Set(lost)].join(', ')}` : ''));
      return free;
    } catch (e) {
      if (made) { await post(made, [{ op: 'UNMAKE', ref: 0 }], null).catch(() => {}); delete (await spLoad(''))[made]; }
      note(String(e.message || e), true);
      return null;
    }
  }
  async function drop(name, sure) {
    const title = LIST.find((s) => s.name === name)?.title || name;
    try {
      if (!sure && !confirm(`Прибрати шаблон «${title}» з панелі компонентів?\n\nГрупи, вже поставлені з нього, лишаються.`)) return false;
      await fresh();
      if (LIST.some((s) => s.name === name)) {
        const t = kit(), list = t.drop(LIST, name), all = t.listText(list), code = await put(INDEX, all);
        if (!fine(code)) throw new Error(`шаблон «${title}» не прибрано: ${why(code)}`);
        LIST = list; x.indexed(all);
        tiles();
        await fetch(doc(name), { method: 'DELETE' }).catch(() => {});
      }
      note(`шаблон «${title}» прибрано з панелі компонентів; групи, поставлені з нього, лишились`);
      return true;
    } catch (e) { note(String(e.message || e), true); return false; }
  }
  const X = '.sota-palette-item[data-type^="tpl:"]', css = document.createElement('style');
  css.textContent = `${X}{position:relative}${X}::after{content:"✕";position:absolute;top:0;right:0;width:18px;line-height:18px;text-align:center;font-size:11px;opacity:0;cursor:pointer}${X}:hover::after{opacity:.65}@media(hover:none){${X}::after{opacity:.45}}`;
  document.head.appendChild(css);
  document.addEventListener('click', (e) => {
    const el = e.target.closest?.(X), b = el?.getBoundingClientRect();
    if (!b || e.clientX < b.right - 18 || e.clientY > b.top + 18) return;
    e.stopPropagation();
    void drop(el.dataset.type.slice(4));
  }, true);
  let hot = [];
  css.textContent += '.sota-palette.plc-tpl-drop{outline:1px dashed var(--accent,#4f8cff);outline-offset:-3px}.sota-palette-group.plc-tpl-sec{background:var(--accent-weak,rgba(79,140,255,.14))}';
  function over(group, p) {
    for (const el of hot) el.classList.remove('plc-tpl-drop', 'plc-tpl-sec');
    hot = [];
    const at = p && p.out !== false ? document.elementFromPoint(p.x, p.y) : null, pal = at?.closest?.('.sota-palette'), sec = at?.closest?.('.sota-palette-group');
    if (!pal) return null;
    if (KIDS[p.id]?.plat === 'esp8266' && KIDS[p.id].parent === group) {
      pal.classList.add('plc-tpl-drop'); hot.push(pal);
      if (sec) { sec.classList.add('plc-tpl-sec'); hot.push(sec); }
    }
    return { section: secKey(sec?.querySelector('.sota-palette-group-title')?.textContent || '') };
  }
  function dropped(group, p) {
    const to = p && over(group, { ...p, out: true });
    over(group, null);
    if (!to) return null;
    if (KIDS[p.id]?.plat !== 'esp8266' || KIDS[p.id].parent !== group) { note('на панель компонентів кладеться група: шаблон робиться з групи, а не з окремої деталі', true); return null; }
    return save(group, p.id, to.section);
  }
  const tool = { name: 'group_template', description: 'Шаблон групи на панелі компонентів пристрою — схема групи, яку можна ставити знову як нову групу (не зібраний компонент). action: "list" — шаблони панелі (name, title, section, icon); "save" — зробити шаблон із вузла групи id, що стоїть у групі group (імʼя шаблона утворюється з «Назви» вузла; section — розділ панелі, без нього «Шаблони»); "place" — поставити незалежну копію шаблона name новою групою в групу group; "remove" — прибрати шаблон name з панелі (поставлені копії лишаються) — спершу спитай людину. Те саме, що людина робить мишею, з тими самими правами. Відмова — речення в error: перекажи його людині. Значок групи — не тут: dna_publish, оновлення (@c u) обʼєкта main цієї групи полем icon.',
    parameters: { type: 'object', properties: { action: { type: 'string', enum: ['list', 'save', 'place', 'remove'] }, group: { type: 'string', description: 'save — група, де стоїть вузол; place — група, куди ставити копію' },
      id: { type: 'string', description: 'save — id вузла групи' }, name: { type: 'string', description: 'place, remove — імʼя шаблона з list' }, section: { type: 'string', description: 'save — розділ панелі' } }, required: ['action'], additionalProperties: false } };
  async function ask(a) {
    const said = [], on = (e) => said.push(e.detail), last = (bad) => said.filter((n) => !!n.bad === bad).pop()?.text;
    window.addEventListener('plc-note', on);
    try {
      const act = a?.action, name = String(a?.name || ''), group = String(a?.group || '');
      if (act === 'list') { await fresh(); return { templates: LIST.map((t) => ({ name: t.name, title: t.title, section: t.section, ...(t.icon ? { icon: t.icon } : {}) })) }; }
      if (act === 'save') { const made = await save(group, String(a.id || ''), a.section); return made ? { ok: true, name: made, said: last(false) } : { error: last(true) || 'шаблон не зроблено' }; }
      if (act === 'place') { const made = await place(group, name); return made ? { ok: true, group: made, said: last(false) } : { error: last(true) || 'копію шаблона не поставлено' }; }
      if (act === 'remove') { await fresh();
        if (!LIST.some((t) => t.name === name)) return { error: `шаблона «${name}» на панелі немає` };
        return (await drop(name, true)) ? { ok: true, said: last(false) } : { error: last(true) || 'шаблон не прибрано' }; }
      return { error: 'дія (action) — одна з: list, save, place, remove' };
    } finally { window.removeEventListener('plc-note', on); }
  }
  return { index, save, place, drop, over, dropped, tool, ask, list: () => LIST.map((s) => ({ ...s })) };
}
