export function attach({ G, KIDS, node, silent, autoMark, toolShow, snapOf, sota, picked }) {
const KEY = (globalThis.__sotaNote ||= {});
const NOTES = {};
const OLD = [];
const SEG = 64, PATH = 80, MAX = 64 * 1024, IMG = 2 * 1024 * 1024, EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const BADNAME = 'назва групи не годиться для адреси документа';
const len = (t) => new TextEncoder().encode(t).length;
const tag = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => '0123456789abcdefghjkmnpqrstvwxyz'[b & 31]).join('');
const projOf = (group) => (G[group]?.plat === 'web' && G[KIDS[group]?.parent]?.plat === 'web' ? KIDS[group].parent : group);
const addrOf = (group, name) => {
  const proj = projOf(group), addr = `/${proj}/${name}`;
  return /^[^~/?#%\s()\\.][^/?#%\s()\\]*$/.test(proj) && !['index', 'page'].includes(proj) && len(name) <= SEG && len(addr) <= PATH ? addr : '';
};
const docOf = (group, id) => { const d = node(group, id)?.vars?.doc; return typeof d === 'string' && /^note-[0-9a-z]{8}\.md$/.test(d) ? d : ''; };
const why = (code) => (code === 401 || code === 403 ? 'немає права запису документів на пристрої (його має власник)' : code === 413 || code === 507 ? 'на пристрої немає місця для документа'
  : code ? `пристрій відповів ${code}` : 'немає звʼязку з пристроєм');
const fine = (code) => code >= 200 && code < 300;
const put = (addr, body) => fetch(addr, { method: 'PUT', headers: { 'X-Kind': '0' }, body, keepalive: typeof body === 'string' && len(body) < 30000 }).then((r) => r.status, () => 0);
const del = (addr) => fetch(addr, { method: 'DELETE' }).then((r) => r.status, () => 0);
const name = async (n, doc) => {
  await silent(n.group, { [n.id]: { '@c': 'u', doc } });
  autoMark();
};
function fire(group, id, ev, data) {
  const n = (NOTES[group + '/' + id] ||= { group, id, doc: '', text: '', run: Promise.resolve(), ask: false, dead: false });
  if (ev !== 'open' && data?.key !== KEY) return;
  if (ev === 'open') { n.on = null; soon(); if (n.ask) return; n.ask = true; }
  if (ev === 'save') autoMark();
  toolShow(group, id, ev, false);
  const tell = (fn, d) => { toolShow(group, id, fn, false); sota.pub(`${group}.${id}.${fn}`, { ...d, key: KEY }); };
  const job = ev === 'open' ? open : ev === 'save' ? save : ev === 'image' ? image : ev === 'entities' ? entities : null;
  if (job) n.run = n.run.then(() => job(n, tell, data)).catch((e) => tell('fail', { why: String(e?.message || e) })).then(() => { if (ev === 'open') n.ask = false; });
}
let due = false, mouse = -1e9;
addEventListener('mousedown', () => { mouse = performance.now(); }, true);
function sync() {
  due = false;
  const p = typeof picked === 'function' ? picked()
    : { group: null, ids: [...document.querySelectorAll('.sota-le-layer-comps [id$="_sel"]')].filter((x) => x.getAttribute('display') !== 'none').map((x) => x.id.slice(0, -4)) };
  const click = performance.now() - mouse < 250;
  for (const n of Object.values(NOTES)) {
    const on = !!p && (p.group === null || p.group === n.group) && p.ids.length === 1 && p.ids[0] === n.id && !!node(n.group, n.id) && !!document.getElementById(n.id + '_sel');
    if (on === n.on) continue;
    const was = n.on;
    n.on = on;
    if (on || was) toolShow(n.group, n.id, 'pick', false);
    sota.pub(`${n.group}.${n.id}.pick`, { value: on, edit: click, key: KEY });
  }
}
function soon() { if (!due) { due = true; setTimeout(sync, 0); } }
new MutationObserver(soon).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['display'] });
setInterval(soon, 1000);
async function open(n, tell, data) {
  const { group, id } = n;
  let doc = docOf(group, id);
  if (!doc && n.doc && data?.lost && data.key === KEY && node(group, id)) { doc = n.doc; await name(n, doc); }
  if (n.doc && n.doc !== doc) { OLD.push({ group, doc: n.doc, text: n.text, dead: n.dead }); n.doc = ''; n.text = ''; }
  n.dead = false;
  if (!doc) return tell('set', { value: '' });
  const addr = addrOf(group, doc);
  if (!addr) return tell('fail', { why: BADNAME });
  const twin = Object.values(NOTES).find((x) => x !== n && x.doc && addrOf(x.group, x.doc) === addr && node(x.group, x.id));
  if (twin) {
    n.doc = ''; n.text = '';
    await silent(group, { [id]: { '@c': 'u', doc: '' } });
    tell('set', { value: '' });
    return twin.text ? tell('paste', { value: twin.text }) : undefined;
  }
  const r = await fetch(addr, { cache: 'no-store' }).catch(() => null);
  if (r && r.ok) { n.doc = doc; n.text = (await r.text()).slice(0, MAX); return tell('set', { value: n.text }); }
  if (!r || r.status !== 404) return tell('fail', { why: r ? `опис не прочитано: пристрій відповів ${r.status}` : 'опис не прочитано: немає звʼязку з пристроєм' });
  const from = n.doc === doc ? n : [...Object.values(NOTES), ...OLD].find((x) => x !== n && x.doc === doc && x.text);
  const lost = from ? from.text : '';
  n.doc = doc; n.text = '';
  tell('set', { value: '' });
  if (lost) tell('paste', { value: lost });
}
async function save(n, tell, data) {
  const { group, id } = n, text = String(data?.value ?? '');
  let doc = docOf(group, id);
  if (!doc && n.doc && node(group, id)) { doc = n.doc; await name(n, doc); }
  if (!text.trim()) {
    const addr = doc && addrOf(group, doc), code = addr ? await del(addr) : 204;
    if (!fine(code) && code !== 404) return tell('fail', { why: why(code) });
    n.doc = doc; n.text = '';
    return tell('done', { value: text });
  }
  if (len(text) > MAX) return tell('fail', { why: 'опис задовгий: понад 64 КБ' });
  if (!doc) {
    doc = `note-${tag(8)}.md`;
    if (!addrOf(group, doc)) return tell('fail', { why: BADNAME });
    await name(n, doc);
  }
  const addr = addrOf(group, doc);
  if (!addr) return tell('fail', { why: BADNAME });
  const code = await put(addr, text);
  if (!fine(code)) return tell('fail', { why: why(code) });
  n.doc = doc; n.text = text;
  tell('done', { value: text });
}
async function image(n, tell, data) {
  const { group } = n, f = data?.value, ext = f instanceof Blob ? EXT[f.type] : '';
  if (!ext) return tell('fail', { why: 'картинка — лише jpg, png або webp' });
  if (f.size > IMG) return tell('fail', { why: 'картинка завелика: понад 2 МБ' });
  const base = String(data.name || '').replace(/\.[^.]*$/, '').normalize('NFC').replace(/[^\p{L}\p{N}_-]+/gu, '_').replace(/^_+|_+$/g, '') || 'img';
  const tail = `-${tag(4)}.${ext}`, head = [...base], room = Math.min(SEG, PATH - len(`/${projOf(group)}/`)) - len('img-' + tail);
  while (head.length > 1 && len(head.join('')) > room) head.pop();
  const addr = addrOf(group, 'img-' + head.join('') + tail);
  if (!addr) return tell('fail', { why: BADNAME });
  const code = await put(addr, f);
  if (!fine(code)) return tell('fail', { why: why(code) });
  tell('paste', { value: `![${head.join('')}](${addr})` });
}
async function entities(n, tell) {
  const r = await fetch('/~/web', { cache: 'no-store' }).catch(() => null), b = r && r.ok ? new Uint8Array(await r.arrayBuffer()) : new Uint8Array(0), q = b.length ? window.sota.rows(b) : null;
  const names = (q ? q.map((x) => String(x[0] ?? '')) : new TextDecoder().decode(b).split('\n').map((l) => l.trim().replace(/\s+\d+$/, ''))).filter(
   (x) => x && /^[^~./?#%\s()\\][^/?#%\s()\\]*$/.test(x) && projOf(x) === x);
  tell('offer', { value: [...new Set(names)].sort((a, b) => a.localeCompare(b)) });
}
const kept = (x) => { const g = G[x.group]; return !g || (g.plat === 'web' ? snapOf(x.group) !== g.base : g.tools === '?' || String(g.tools || '').includes(x.doc)); };
async function saved() {
  const live = new Set(Object.values(NOTES).filter((x) => x.doc && node(x.group, x.id)).map((x) => addrOf(x.group, x.doc)));
  for (const x of [...Object.values(NOTES), ...OLD]) {
    const addr = x.doc && !x.dead ? addrOf(x.group, x.doc) : '';
    if (!addr || live.has(addr) || !node(x.group, 'main') || kept(x)) continue;
    const code = await del(addr);
    if (fine(code) || code === 404) x.dead = true;
  }
}
return { fire, saved };
}
