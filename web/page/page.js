const __plc = window.sota;
const { encode, decode } = __plc;
const __V = new URL(import.meta.url).search;

const __each = (l) => (Array.isArray(l[0]) ? l : [l]);
const sota = (() => {
  const subs = new Map();
  const root = {};
  const instances = new Map();
  const confs = {};
  const loaded = new Map();
  let registry = null;

  const BASE = new URL("/", import.meta.url);

  const topicOf = (g, id, fn) => g + "." + id + "." + fn;

  function sub(topic, fn) {
    if (!subs.has(topic)) subs.set(topic, new Set());
    subs.get(topic).add(fn);
  }
  function unsub(topic, fn) {
    const s = subs.get(topic);
    if (s) { s.delete(fn); if (!s.size) subs.delete(topic); }
  }
  function pub(topic, msg) {
    if (globalThis.__plcTap) globalThis.__plcTap(topic, msg);
    const s = subs.get(topic);
    if (s) for (const fn of s) { try { fn(msg); } catch (e) { console.error("[sota] sub \"" + topic + "\":", e); } }
  }

  let jwt = null;
  try { jwt = globalThis.sessionStorage ? globalThis.sessionStorage.getItem("sota_token") : null; } catch { jwt = null; }
  function setJwt(token) {
    jwt = token || null;
    try {
      if (!globalThis.sessionStorage) return;
      if (jwt) globalThis.sessionStorage.setItem("sota_token", jwt);
      else globalThis.sessionStorage.removeItem("sota_token");
    } catch {   }
  }

  async function fetchText(path) {
    const r = await fetch(new URL(path, BASE), jwt ? { headers: { Authorization: "Bearer " + jwt } } : undefined);
    if (!r.ok) throw new Error("fetch " + path + ": " + r.status);
    return r.text();
  }

  async function loadRegistry() {
    if (!registry) {
      const idx = await (await fetch(new URL("index/index.json" + __V, BASE))).json();
      if (Array.isArray(idx.shards)) {
        const parts = await Promise.all(idx.shards.map((s) =>
          fetch(new URL("index/" + s, BASE)).then((r) => {
            if (!r.ok) throw new Error("реєстр: відсутній шард " + s);
            return r.json();
          })));
        idx.entities = parts.flatMap((p) => p.entities);
      }
      registry = idx;
    }
    return registry;
  }

  function define(name, factory) {
    root[name] = factory;
  }

  async function ensureConf(type, ent) {
    if (type in confs) return;
    try {
      confs[type] = await __plc.confAt(new URL(ent.path, BASE).pathname, __V);
    } catch { confs[type] = null; }
  }

  function loadFile(url) {
    const abs = new URL(url + __V, BASE).href;
    if (loaded.has(abs)) return loaded.get(abs);
    const ext = (url.split(".").pop() || "").toLowerCase();
    const p = (async () => {
      if (ext === "js") {
        await import(abs);
      } else if (ext === "css") {
        if (typeof document === "undefined") return;
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = abs;
        document.head.appendChild(link);
        await new Promise((res) => { link.onload = link.onerror = res; });
      } else if (ext === "svg" || ext === "json") {
        try { await fetch(abs); } catch {   }
      }
    })();
    loaded.set(abs, p);
    return p;
  }

  async function resolve(k) {
    if (root[k]) return root[k];
    const idx = await loadRegistry();
    const ent = idx.entities.find(
      (e) => e.type === "component" && e.name === k && (e.platform === "web" || !e.platform)
    );
    if (!ent) throw new Error("клас не знайдено в index/: " + k);
    await ensureConf(k, ent);
    const conf = confs[k];
    const files = conf && Array.isArray(conf.files) && conf.files.length ? conf.files.slice() : [k + ".js"];
    if (!files.some((f) => (f.split("/").pop() || "") === k + ".js")) files.unshift(k + ".js");
    await Promise.all(files.map((f) => loadFile(/^(https?:)?\//i.test(f) ? f : ent.path + f)));
    if (!root[k]) throw new Error("компонент не зареєстрував клас: " + k);
    return root[k];
  }

  const stripMeta = (cart) =>
    Object.fromEntries(Object.entries(cart).filter(([k]) => !k.startsWith("@")));

  const isMap = (o) => o && typeof o === "object" && !Array.isArray(o);

  function parseCart(cart) {
    return {
      type: cart["@k"],
      fn: cart["@f"] || "insert",
      vlinks: isMap(cart["@v"]) ? cart["@v"] : null,
      links: isMap(cart["@l"]) ? { ...cart["@l"] } : {},
      vars: stripMeta(cart),
    };
  }

  function mergeArgs(type, vars, payload) {
    return Object.assign({}, (confs[type] && confs[type].option) || {}, vars || {}, payload || {});
  }

  function resolveLinkInto(group, inst) {
    const vmap = inst.vlinks;
    if (!isMap(vmap)) return;
    for (const argName of Object.keys(vmap)) {
      const ref = vmap[argName];
      if (!Array.isArray(ref)) continue;
      const srcId = ref[0], varName = ref[2];
      const src = instances.get(group + "/" + srcId);
      inst.args[argName] = src
        ? (src.state[varName] !== undefined ? src.state[varName] : (src.args ? src.args[varName] : undefined))
        : undefined;
    }
  }

  function wireLinkWatchers(group, id, inst) {
    const vmap = inst.vlinks;
    if (!isMap(vmap)) return;
    const seen = new Set();
    const onChange = () => queueMicrotask(() => {
      if (!instances.has(group + "/" + id)) return;
      const refFn = typeof inst.factory.update === "function" ? "update" : inst.fn;
      pub(topicOf(group, id, refFn), null);
    });
    for (const argName of Object.keys(vmap)) {
      const ref = vmap[argName];
      if (!Array.isArray(ref)) continue;
      for (const t of [topicOf(group, ref[0], ref[1] || "insert"), ref[2] ? topicOf(group, ref[0], ref[2]) : null]) {
        if (!t || seen.has(t)) continue;
        seen.add(t);
        inst._subs.push([t, onChange]);
        sub(t, onChange);
      }
    }
  }

  function makeCtx(group, id, inst) {
    return {
      group, id,
      state: inst.state,
      get args() { return inst.args; },
      get dom() { return inst.dom; },
      set dom(v) { inst.dom = v; },
      fire(name, payload) {
        pub(topicOf(group, id, name), payload || {});
        const link = inst.links && inst.links[name];
        if (link) for (const l of __each(link)) pub(topicOf(group, l[0], l[1]), Object.assign({}, l[2] || {}, payload || {}));
      },
      sub(topic, fn) { inst._subs.push([topic, fn]); sub(topic, fn); },
      pub,
      bus: { sub, pub },
    };
  }

  async function apply(group, id, cart) {
    try { await _applyCore(group, id, cart); }
    finally { pub(group + ".@c", { [id]: cart }); }
  }
  async function _applyCore(group, id, cart) {
    const key = group + "/" + id;
    const cmd = cart["@c"];

    if (cmd === "d") {
      const inst = instances.get(key);
      if (inst && typeof inst.factory.despawn === "function") {
        try { await inst.factory.despawn(inst.ctx); } catch (e) { console.error("[sota] " + key + ".despawn:", e); }
      }
      if (inst) {
        for (const [t, f] of (inst._subs || [])) unsub(t, f);
        try { if (inst.dom && inst.dom.remove) inst.dom.remove(); } catch {   }
      }
      instances.delete(key);
      pub(topicOf(group, id, "delete"), null);
      return;
    }
    if (cmd === "r") {
      const inst = instances.get(key);
      pub(topicOf(group, id, "read"), inst ? inst.state : null);
      return;
    }
    if (!cmd && instances.has(key) && typeof cart["@f"] === "string") {
      pub(topicOf(group, id, cart["@f"]), stripMeta(cart));
      return;
    }
    if (cmd === "u" && instances.has(key)) {
      const inst = instances.get(key);
      const patch = stripMeta(cart);
      Object.assign(inst.vars, patch);
      if (isMap(cart["@v"])) inst.vlinks = cart["@v"];
      if (isMap(cart["@l"])) Object.assign(inst.links, cart["@l"]);
      const fn = cart["@f"] || (typeof inst.factory.update === "function" ? "update" : null);
      if (fn) pub(topicOf(group, id, fn), patch);
      return;
    }

    const parsed = parseCart(cart);
    const factory = await resolve(parsed.type).catch((e) => { console.error(key, e); const show = (ctx) => { if (!ctx.dom) { const a = ctx.args.main_id; ctx.dom = __plc.missing((a && document.getElementById(a)) || document.body, parsed.type); } }; return { [parsed.fn]: show }; });
    const inst = {
      factory, type: parsed.type, fn: parsed.fn,
      vars: parsed.vars, links: parsed.links, vlinks: parsed.vlinks,
      state: {}, dom: null, args: {}, _subs: [],
    };
    const ctx = makeCtx(group, id, inst);
    inst.ctx = ctx;
    instances.set(key, inst);

    for (const fnName of Object.keys(factory)) {
      if (typeof factory[fnName] !== "function") continue;
      const handler = (payload) => {
        inst.args = mergeArgs(parsed.type, inst.vars, payload);
        resolveLinkInto(group, inst);
        try { factory[fnName](ctx, payload == null ? inst.args : payload); }
        catch (e) { console.error("[sota] " + group + "." + id + "." + fnName + ":", e); }
      };
      inst._subs.push([topicOf(group, id, fnName), handler]);
      sub(topicOf(group, id, fnName), handler);
    }
    wireLinkWatchers(group, id, inst);

    pub(topicOf(group, id, inst.fn), null);
  }

  async function dna(schema) {
    for (const [group, ids] of Object.entries(schema))
      for (const [id, cart] of Object.entries(ids)) await apply(group, id, cart);
  }

  function list(group) {
    const out = [];
    for (const [key, inst] of instances) {
      const i = key.indexOf("/");
      if (key.slice(0, i) !== group) continue;
      out.push({ id: key.slice(i + 1), type: inst.type, args: inst.args, vars: inst.vars, state: inst.state, links: inst.links, dom: inst.dom });
    }
    return out;
  }

  async function unload(group) {
    const ids = [];
    for (const key of instances.keys()) {
      const i = key.indexOf("/");
      if (key.slice(0, i) === group) ids.push(key.slice(i + 1));
    }
    for (const id of ids) await apply(group, id, { "@c": "d" });
  }

  function conf(type) {
    return confs[type] || null;
  }

  function serialize(group) {
    const out = {};
    let found = false;
    for (const [key, inst] of instances) {
      const i = key.indexOf("/");
      if (key.slice(0, i) !== group) continue;
      found = true;
      const id = key.slice(i + 1);
      const c = { "@k": inst.type, "@f": inst.fn || "insert" };
      if (isMap(inst.vlinks) && Object.keys(inst.vlinks).length) c["@v"] = JSON.parse(JSON.stringify(inst.vlinks));
      const links = {};
      for (const n of Object.keys(inst.links || {})) if (inst.links[n]) links[n] = inst.links[n];
      if (Object.keys(links).length) c["@l"] = JSON.parse(JSON.stringify(links));
      for (const k of Object.keys(inst.vars || {})) c[k] = JSON.parse(JSON.stringify(inst.vars[k] === undefined ? null : inst.vars[k]));
      out[id] = c;
    }
    return found ? out : null;
  }

  function pointsOf(group, id) {
    const inst = instances.get(group + "/" + id);
    if (!inst) return null;
    const base = (confs[inst.type] && confs[inst.type].points) || {};
    const ov = (inst.vars && isMap(inst.vars.points)) ? inst.vars.points : {};
    const out = {};
    for (const side of ["L", "R", "T", "B"]) {
      const arr = (base[side] || []).map((p) => ({ ...p }));
      for (const o of (ov[side] || [])) {
        if (!o || !o.name) continue;
        const i = arr.findIndex((p) => p.name === o.name);
        if (i >= 0) arr[i] = { ...arr[i], ...o };
        else arr.push({ ...o });
      }
      out[side] = arr;
    }
    return out;
  }

  function groupHash(group) {
    const dict = serialize(group);
    if (!dict) return null;
    const s = JSON.stringify(dict);
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return String(h >>> 0);
  }

  const editorMeta = {};
  function getEditor(group, id) {
    if (id == null) return editorMeta[group] || null;
    return (editorMeta[group] && editorMeta[group][id]) || null;
  }
  function setEditor(group, id, patch) {
    if (!isMap(patch)) return;
    const g = (editorMeta[group] = editorMeta[group] || {});
    g[id] = Object.assign({}, g[id], patch);
    pub(group + ".@c", { editor: { "@c": "u", nodes: { [id]: { ...g[id] } } } });
  }
  function selectNode(group, id) {
    pub(group + ".@c", { editor: { "@f": "select", id: id == null ? null : String(id) } });
  }

  return { sub, unsub, pub, define, resolve, apply, dna, unload, list, conf, serialize, groupHash, pointsOf, getEditor, setEditor, selectNode, fetch: fetchText, loadRegistry, setJwt, root, confs };
})();

globalThis.sota = sota;
globalThis.Sota = sota;
globalThis.root = sota.root;

Object.assign(sota, __plc);
await sota.resolve('main');
const __journal = (() => {

const MAIN = ['title', 'label', 'z', 'poll', 'desk', 'hide'];
const MAIN_X = ['icon', 'href', 'target', 'sub' , 'about', 'image' ];
const mainHead = (m) => [...MAIN.map((k, i) => [i, m[k]]), ...MAIN_X.map((k, i) => [10 + i, m[k]])].filter(([, v]) => v !== undefined);
const SIDES = ['L', 'R', 'T', 'B'], KIND = { L: 'fn', R: 'rlink', T: 'var', B: 'val' };
const WORD = { L: 'in', R: 'out', T: 'get', B: 'put' };
const UPDATE = 64, SET = 128, FN = 256, PULL = 512;
 const SUB = 96, SUB_MAX = 32;
const MAIN_EV = ['offline', 'online'], MAIN_FN = ['insert', 'update', 'debug', 'switchView', 'setLeftView', 'toggleDrawer', 'openScope', 'closeScope'];
const NATIVE = new Set([...MAIN_FN, 'r1', 'r2', 'r3']), WHO = { user: 25, role: 26, ava: 37 }, WHO_AT = { 25: 'user', 26: 'role', 37: 'ava' };
const own = (pts, s) => ((pts || {})[s] || []).map((x) => x.name).filter((n) => !NATIVE.has(n) && !(s === 'T' && n in WHO));
const TRACK = ['nat', 'min', 'max'], SPOT = ['col', 'row', 'colSpan', 'rowSpan', 'visible'];
const clone = (x) => JSON.parse(JSON.stringify(x)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function makeCodec(classes) {
  const second = (c) => (Number.isInteger(c.two) ? c.two : c.new);
  const byName = Object.fromEntries(classes.map((c) => [c.name, c])), byId = Object.fromEntries([...classes.filter((c) => Number.isInteger(second(c))).map((c) => [second(c), c]), ...classes.map((c) => [c.id, c])]);
  const ids = new Set(classes.map((c) => c.id));
  const fail = (why) => { throw new Error('journal: ' + why); };
  const seq = (p, n) => Array.from({ length: n }, (_, i) => p + i);
  const stub = (id) => (byName['cls' + id] ||= { id, name: 'cls' + id, stub: true, slots: seq('s', 1024), events: seq('e', 256), points: seq('p', 256) });
  const classOf = (id) => byId[id] || stub(id), nodeName = (cls, N) => cls.name + (cls.stub ? '_' : '') + N;
  const alien = (k) => typeof k === 'string' && /^cls\d+$/.test(k) && !(byName[k] && !byName[k].stub);
  const runnable = (carts) => (Object.values(carts).some((c) => c && alien(c['@k'])) ? Object.fromEntries(Object.entries(carts).filter(([, c]) => !(c && alien(c['@k'])))) : carts);
  const need = (name) => byName[name] || (alien(name) ? stub(+name.slice(3)) : fail(`класу «${name}» немає в таблиці`));
  const slotOf = (c, k) => { const s = (c.slots || []).indexOf(k === 'main_id' ? 'in' : k); return s < 0 ? fail(`у класу «${c.name}» немає слота «${k}»`) : s; };
  const ref = (n) => ({ ref: n });
  const isRef = (v) => v && typeof v === 'object' && 'ref' in v;
  const callOf = (c, f) => { const p = (c.points || []).indexOf(f); return p >= 0 ? p : f === 'update' ? UPDATE : f === 'insert' ? UPDATE + 1 : -1; };

  function ends(carts, id, name, tid, fn) {
    const pts = carts.main?.points || {};
    const cls = id === 'main' ? null : need(carts[id]?.['@k']), tcls = tid === 'main' ? null : need(carts[tid]?.['@k'] || fail(`зв'язок веде до невідомого вузла «${tid}»`));
    const side = (s, n) => (s === 'T' && n in WHO ? WHO[n] : own(pts, s).indexOf(n));
     const sub = (c, s, n, who) => { const k = c.stub ? -1 : own(carts[who].points, s).indexOf(n); return k < 0 ? k : k < SUB_MAX ? SUB + k : fail(`точка «${n}» вузла «${who}»: номер понад ${SUB_MAX - 1}`); };
    let sort = 0, sp = cls ? (cls.events || []).indexOf(name) : side('L', name), dp;
     if (sp < 0 && cls) sp = sub(cls, 'R', name, id);
    if (sp < 0 && !cls && MAIN_EV.includes(name)) sp = 64 + MAIN_EV.indexOf(name);
    if (sp < 0) { sort = 1; sp = cls ? slotOf(cls, name) : side('T', name); if (sp < 0) fail(`у контурі немає точки «${name}»`); }
    if (!tcls) dp = sort ? side('B', fn) : side('R', fn) >= 0 ? side('R', fn) : MAIN_FN.includes(fn) ? 64 + MAIN_FN.indexOf(fn) : -1;
    else if (sort) dp = (tcls.slots || []).includes(fn) ? slotOf(tcls, fn) : callOf(tcls, fn) >= 0 ? FN + callOf(tcls, fn) : -1;
    else dp = callOf(tcls, fn) >= 0 ? callOf(tcls, fn) :  !(tcls.slots || []).includes(fn) && (dp = sub(tcls, 'L', fn, tid)) >= 0 ? dp :  SET + slotOf(tcls, fn);
    if (dp < 0) fail(`у цілі «${tid}» немає точки «${fn}»`);
    return { sort, sp, dp, tcls };
  }

  const fresh = () => ({ n: 1, nodes: {}, cells: {}, tracks: {}, wires: {}, grids: {}, pts: [0, 0, 0, 0] });
  function writer(at, out) {
    const add = (r) => { out.push(r); return at.n++; };
    const make = (name, pairs) => add({ op: 'CLASS', class: need(name).id, pairs });
    const owner = (of) => (of ? [[0, ref(of)]] : []);
    const spot = (c, base) => SPOT.map((k, i) => [base + i, c[k]]).filter(([, v]) => v !== undefined);
    const line = (t) => TRACK.map((k, i) => [1 + i, t[k]]).filter(([, v]) => v !== undefined);
    const track = (kind, of, t) => { const N = make(kind, [...owner(of), ...line(t)]); (at.tracks[of] ||= { cols: [], rows: [] })[kind + 's'].push(N); return N; };
    const cell = (of, name, c) => (at.cells[name] = make('cell', [...owner(of), ...spot(c, 1)]));
    const grid = (of, g) => {
      if (!g) return;
      for (const t of g.cols || []) track('col', of, t);
      for (const t of g.rows || []) track('row', of, t);
      for (const [name, c] of Object.entries(g.cells || {})) cell(of, name, c);
      for (const s of g.snapshots || []) {
        const v = make('view', [...owner(of), [1, s.width]]);
        for (const t of s.cols || []) make('col', [[0, ref(v)], ...line(t)]);
        for (const t of s.rows || []) make('row', [[0, ref(v)], ...line(t)]);
        for (const [name, c] of Object.entries(s.cells || {})) make('place', [[0, ref(v)], [1, ref(at.cells[name] || fail(`розкладка згадує невідому комірку «${name}»`))], ...spot(c, 2)]);
      }
      at.grids[of] = clone(g);
    };
    const pairsOf = (cls, c) => Object.entries(c).filter(([k, v]) => k[0] !== '@' && k !== 'grid' &&  k !== 'points' &&  v !== undefined && !(k === 'main_id' && v === null && !cls.slots.includes('in')) && !(cls.stub && !/^s\d+$/.test(k))).map(([k, v]) => [slotOf(cls, k), k === 'main_id' && (at.cells[v] || (cls.name !== 'grid' && at.nodes[v])) ? ref(at.cells[v] || at.nodes[v]) : v]);
    const node = (id, c) => {
      const cls = need(c['@k']);
      at.nodes[id] = make(cls.name, pairsOf(cls, c).filter(([s, v]) => !(cls.slots[s] === 'in' && v === null)));
      if (c.grid) grid(at.nodes[id], c.grid);
    };
    const at0 = (id) => (id === 'main' ? 0 : at.nodes[id] ?? fail(`зв'язок веде до невідомого вузла «${id}»`));
    const link = (carts, id, name, [tid, fn, args]) => {
      const e = ends(carts, id, name, tid, fn), W = add({ op: 'WIRE', sort: e.sort, src: at0(id), sp: e.sp, dst: at0(tid), dp: e.dp });
      (at.wires[id + '.' + name] ||= []).push({ N: W, to: tid });
      const data = Object.entries(args || {});
      if (data.length) out.push({ op: 'CHANGE', ref: W, pairs: data.map(([k, v]) => [slotOf(e.tcls || fail('дані на дроті до контуру'), k), v]) });
    };
    const vlink = (carts, id, key, [sid, sfn, svar]) => {
      if (sfn !== svar) fail(`посилання @v «${id}.${key}»: функція і змінна джерела різні — такого журнал не описує`);
      const sp = sid !== 'main' ? slotOf(need(carts[sid]['@k']), svar) : svar in WHO ? WHO[svar] : own(carts.main?.points, 'T').indexOf(svar);
      if (sp < 0) fail(`посилання @v «${id}.${key}»: у контурі немає змінної «${svar}»`);
      const W = add({ op: 'WIRE', sort: 1, src: at0(sid), sp, dst: at0(id), dp: PULL + slotOf(need(carts[id]['@k']), key) });
      at.wires[id + '.@v.' + key] = [{ N: W, to: sid }];
    };
    const links = (carts, id, c) => {
      for (const [name, l] of Object.entries(c['@l'] || {})) if (Array.isArray(l)) for (const one of Array.isArray(l[0]) ? l : [l]) link(carts, id, name, one);
      for (const [key, l] of Object.entries(c['@v'] || {})) if (Array.isArray(l)) vlink(carts, id, key, l);
    };
    return { make, track, cell, grid, node, pairsOf, links };
  }

  function unfold(carts) {
    const recs = [], at = fresh(), w = writer(at, recs), main = carts.main || {}, pts = main.points || {};
    const head = mainHead(main);
    SIDES.forEach((s, i) => { at.pts[i] = own(pts, s).length; if (at.pts[i]) head.push([6 + i, at.pts[i]]); });
    if (head.length) recs.push({ op: 'CHANGE', ref: 0, pairs: head });
    w.grid(0, main.grid);
    const nodes = Object.entries(carts).filter(([id, c]) => id !== 'main' && c && c['@k']);
    const ids = new Set(nodes.map(([id]) => id)), owner = {}, put = new Set();
    for (const [id, c] of nodes) if (c.grid) for (const k of Object.keys(c.grid.cells || {})) owner[k] = id;
    const dep = (id, c) => { const d = owner[c.main_id] || (!c.grid && ids.has(c.main_id) ? c.main_id : null); return d && d !== id && !put.has(d) ? d : null; };
    for (let left = [...nodes.filter(([, c]) => c.grid), ...nodes.filter(([, c]) => !c.grid)]; left.length;) {
      const wait = left.filter(([id, c]) => dep(id, c)), go = wait.length < left.length ? left.filter(([id, c]) => !dep(id, c)) : left;
      for (const [id, c] of go) { w.node(id, c); put.add(id); }
      left = go === left ? [] : wait;
    }
    for (const [id, c] of [['main', main], ...nodes]) w.links(carts, id, c);
    const flip = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
    const names = { nodes: flip(at.nodes), cells: flip(at.cells) };
    if (main.points) names.points = main.points;
     for (const [id, c] of nodes) if (c.points) (names.subs ||= {})[id] = c.points;
    if (carts.editor) names.editor = carts.editor;
    return { recs, names, at };
  }

  function delta(at, carts, id, cart) {
    const out = [], w = writer(at, out);
    if (id === 'editor' || !cart || typeof cart !== 'object') return out;
    const unwire = (key) => { for (const x of at.wires[key] || []) out.push({ op: 'UNMAKE', ref: x.N }); delete at.wires[key]; };
    const relink = (c) => {
      for (const name of Object.keys(c['@l'] || {})) unwire(id + '.' + name);
      for (const key of Object.keys(c['@v'] || {})) unwire(id + '.@v.' + key);
      w.links(carts, id, c);
    };
    const relay = (who) => {
      for (const key of Object.keys(at.wires)) {
        const [src, name] = key.split('.');
        if (key.includes('.@v.') || (src !== who && !at.wires[key].some((x) => x.to === who))) continue;
        const l = carts[src]?.['@l']?.[name];
        unwire(key);
        if (Array.isArray(l)) w.links(carts, src, { '@l': { [name]: l } });
      }
    };
    const regrid = (of, g) => {
      const old = at.grids[of] || {};
      if (!same(old.snapshots || [], g.snapshots || [])) return false;
      for (const kind of ['cols', 'rows']) {
        const A = old[kind] || [], B = g[kind] || [], Ns = (at.tracks[of] ||= { cols: [], rows: [] })[kind];
        B.forEach((t, i) => {
          if (i >= A.length) w.track(kind.slice(0, -1), of, t);
          else if (!same(A[i], t)) out.push({ op: 'CHANGE', ref: Ns[i], pairs: TRACK.map((k, j) => [1 + j, t[k] ?? null]).filter(([, v], j) => v !== (A[i][TRACK[j]] ?? null)) });
        });
        while (Ns.length > B.length) out.push({ op: 'UNMAKE', ref: Ns.pop() });
      }
      for (const [name, c] of Object.entries(g.cells || {})) {
        const was = old.cells?.[name];
        if (!was) w.cell(of, name, c);
        else if (!same(was, c)) out.push({ op: 'CHANGE', ref: at.cells[name], pairs: SPOT.map((k, j) => [1 + j, c[k] ?? null]).filter(([, v], j) => v !== (was[SPOT[j]] ?? null)) });
      }
      for (const name of Object.keys(old.cells || {})) if (!(name in (g.cells || {}))) { out.push({ op: 'UNMAKE', ref: at.cells[name] }); delete at.cells[name]; }
      at.grids[of] = clone(g);
      return true;
    };
    if (id === 'main') {
      const head = mainHead(cart);
      let moved = false;
      if (cart.points) { moved = true; SIDES.forEach((s, i) => { const k = own(cart.points, s).length; if (k !== at.pts[i]) { head.push([6 + i, k]); at.pts[i] = k; } }); }
      if (head.length) out.push({ op: 'CHANGE', ref: 0, pairs: head });
      if (cart.grid && !regrid(0, cart.grid)) return null;
      if (moved) relay(id); else relink(cart);
      return out;
    }
    if (cart['@c'] === 'd') {
      if (!at.nodes[id]) return out;
      out.push({ op: 'UNMAKE', ref: at.nodes[id] });
      delete at.nodes[id];
      for (const key of Object.keys(at.wires)) {
        if (key.startsWith(id + '.')) delete at.wires[key];
        else { at.wires[key] = at.wires[key].filter((x) => x.to !== id); if (!at.wires[key].length) delete at.wires[key]; }
      }
      return out;
    }
    if (!at.nodes[id]) { if (!cart['@k']) return out; w.node(id, cart); w.links(carts, id, cart); return out; }
    const cls = need(carts[id]?.['@k'] || cart['@k']), pairs = w.pairsOf(cls, cart);
    if (pairs.length) out.push({ op: 'CHANGE', ref: at.nodes[id], pairs });
    if (cart.grid && !regrid(at.nodes[id], cart.grid)) return null;
     if (cart.points) relay(id); else  relink(cart);
    return out;
  }

  function live(names = {}) {
    const carts = { main: { '@k': 'main', main_id: 'app-root', sota: ['web', 1] } }, R = [null];
    const main = carts.main, count = {}, who = new Set(), calls = [];
    const gridOf = (of) => { const o = R[of]; const host = !of ? main : o.kind === 'view' ? o.snap : carts[o.id]; return (host.grid ||= {}); };
    const tracksOf = (of) => (!of ? gridOf(0) : R[of].kind === 'view' ? R[of].snap : gridOf(of));
    const idOf = (N) => (N ? R[N].id : 'main');
    const pname = (s, k) => (s === 'T' && WHO_AT[k] ? (who.add(WHO_AT[k]), WHO_AT[k]) : own(names.points, s)[k] ?? WORD[s] + k);
    const put = (o, k, x) => { if (x === null || x === undefined) delete o[k]; else o[k] = x; };
    const spoint = (o, s, k, nat) => {
       if (nat === undefined && !o.cls.stub && k >= SUB && k < SUB + SUB_MAX) {
        const P = (carts[o.id].points ||= {}), l = (P[s] ||= []);
        for (k -= SUB; own(P, s).length <= k;) l.push({ name: WORD[s] + own(P, s).length, type: KIND[s], visible: true });
        return own(P, s)[k];
      }
      return nat;
    };
    const dropLink = (cart, name, link) => {
      const L = cart?.['@l'];
      if (!L || !(name in L)) return;
      if (L[name] === link) delete L[name];
      else if (Array.isArray(L[name][0])) { L[name] = L[name].filter((x) => x !== link); if (L[name].length === 1) L[name] = L[name][0]; else if (!L[name].length) delete L[name]; }
      if (!Object.keys(L).length) delete cart['@l'];
    };
    const drop = (N) => {
      const o = R[N];
      if (!o) return;
      R[N] = null;
      if (o.kind === 'track') o.list.splice(o.list.indexOf(o.t), 1);
      else if (o.kind === 'cell' || o.kind === 'place') delete o.cells[o.name];
      else if (o.kind === 'view') o.list.splice(o.list.indexOf(o.snap), 1);
      else if (o.kind === 'wire') dropLink(o.from(), o.name, o.link);
      else if (o.kind === 'vlink') { const c = carts[o.id]; if (c?.['@v']) { delete c['@v'][o.key]; if (!Object.keys(c['@v']).length) delete c['@v']; } }
      else if (o.kind === 'node') {
        R.forEach((x, k) => { if (x && (x.kind === 'wire' || x.kind === 'vlink') && (x.src === N || x.dst === N)) drop(k); });
        delete carts[o.id];
      }
    };
    function feed(r) {
      if (r.op === 'CLASS') {
        const cls = classOf(r.class), N = R.length, v = Object.fromEntries(r.pairs.map(([s, x]) => [cls.slots[s] ?? fail(`клас ${r.class}: слот ${s} поза межею`), x]));
        const of = isRef(v.of) ? v.of.ref : 0;
        if (cls.name === 'col' || cls.name === 'row') {
          const t = Object.fromEntries(TRACK.filter((k) => v[k] !== undefined).map((k) => [k, v[k]])), list = (tracksOf(of)[cls.name + 's'] ||= []);
          list.push(t); R.push({ kind: 'track', t, list });
        } else if (cls.name === 'cell') {
          const name = names.cells?.[N] ?? 'c' + N, c = Object.fromEntries(SPOT.filter((k) => v[k] !== undefined).map((k) => [k, v[k]])), cells = (gridOf(of).cells ||= {});
          cells[name] = c; R.push({ kind: 'cell', name, c, cells });
        } else if (cls.name === 'view') {
          const snap = { width: v.width }, list = (gridOf(of).snapshots ||= []);
          list.push(snap); R.push({ kind: 'view', snap, list });
        } else if (cls.name === 'place') {
          const c = Object.fromEntries(SPOT.filter((k) => v[k] !== undefined).map((k) => [k, v[k]])), cells = (R[v.view.ref].snap.cells ||= {}), name = R[v.cell.ref].name;
          cells[name] = c; R.push({ kind: 'place', c, cells, name });
        } else {
          const id = names.nodes?.[N] ?? nodeName(cls, N), cart = { '@k': cls.name };
          for (const [k, x] of Object.entries(v)) cart[k === 'in' ? 'main_id' : k] = cls.stub ? x : isRef(x) ? R[x.ref].name ?? R[x.ref].id : x;
           if (names.subs?.[id]) cart.points = clone(names.subs[id]);
          carts[id] = cart; R.push({ kind: 'node', id, cls });
        }
      } else if (r.op === 'WIRE') {
        const s = R[r.src], t = R[r.dst];
        const name = r.src ? (r.sort ? s.cls.slots[r.sp] : spoint(s, 'R', r.sp, s.cls.events?.[r.sp])) : !r.sort && r.sp >= 64 ? MAIN_EV[r.sp - 64] : pname(r.sort ? 'T' : 'L', r.sp);
        if (r.sort && r.dst && r.dp >= PULL) {
          const key = t.cls.slots[r.dp - PULL];
          (carts[t.id]['@v'] ||= {})[key] = [idOf(r.src), name, name]; R.push({ kind: 'vlink', id: t.id, key, src: r.src, dst: r.dst });
          return;
        }
        const call = (c, f) => (f === UPDATE ? 'update' : f === UPDATE + 1 ? 'insert' : c.points?.[f]);
        const fn = !r.dst ? (r.sort ? pname('B', r.dp) : r.dp >= 64 ? MAIN_FN[r.dp - 64] : pname('R', r.dp))
          : r.sort ? (r.dp >= FN ? call(t.cls, r.dp - FN) : t.cls.slots[r.dp]) : r.dp >= SET ? t.cls.slots[r.dp - SET] : spoint(t, 'L', r.dp, call(t.cls, r.dp));
        if ((s?.cls?.stub && name === undefined) || (t?.cls?.stub && fn === undefined)) fail(`дріт #${R.length}: кінець у заглушки поза межею`);
        const src = r.src ? s.id : 'main', from = () => (src === 'main' ? main : carts[src]), link = [idOf(r.dst), fn, {}], L = (from()['@l'] ||= {});
        if (!(name in L)) L[name] = link; else L[name] = Array.isArray(L[name][0]) ? [...L[name], link] : [L[name], link];
        R.push({ kind: 'wire', link, cls: r.dst ? t.cls : null, from, name, src: r.src, dst: r.dst });
      } else if (r.op === 'CHANGE') {
        const o = R[r.ref];
        if (!r.ref) for (const [s, x] of r.pairs) { if (s < 6) put(main, MAIN[s], x); else if (s < 10) count[SIDES[s - 6]] = x; else if (MAIN_X[s - 10]) put(main, MAIN_X[s - 10], x); }
        else if (o?.kind === 'wire') for (const [s, x] of r.pairs) put(o.link[2], o.cls.slots[s], x);
        else if (o?.kind === 'node') for (const [s, x] of r.pairs) put(carts[o.id], o.cls.slots[s] === 'in' ? 'main_id' : o.cls.slots[s], isRef(x) ? R[x.ref].name ?? R[x.ref].id : x);
        else if (o?.kind === 'track') for (const [s, x] of r.pairs) put(o.t, TRACK[s - 1], x);
        else if (o?.kind === 'cell' || o?.kind === 'place') for (const [s, x] of r.pairs) put(o.c, SPOT[s - (o.kind === 'cell' ? 1 : 2)], x);
        else fail(`CHANGE #${r.ref}: такого запису немає`);
      } else if (r.op === 'UNMAKE') { if (r.ref >= R.length) R.push(null); else drop(r.ref); }
      else if (r.op === 'INVOKE') calls.push(r);
    }
    function done() {
      if (names.points) main.points = names.points;
      else if (Object.values(count).some(Boolean) || who.size) {
        main.points = Object.fromEntries(SIDES.filter((s) => count[s]).map((s) => [s, Array.from({ length: count[s] }, (_, k) => ({ name: WORD[s] + k, type: KIND[s], visible: true }))]));
        for (const n of who) (main.points.T ||= []).push({ name: n, type: 'var', visible: true });
      } else delete main.points;
      if (names.editor) carts.editor = names.editor;
      return carts;
    }
    return { feed, done, get next() { return R.length; }, take: () => calls.splice(0) };
  }
  function fold(recs, names = {}) { const s = live(names); for (const r of recs) s.feed(r); return s.done(); }

  function diff(a, b) {
    const out = {};
    for (const [id, y] of Object.entries(b)) {
      if (id === 'editor') continue;
      const x = a[id], p = {};
      if (!x) { out[id] = { '@c': 'c', ...y }; continue; }
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
        if (k === '@l' || k === '@v') {
          const m = {};
          for (const n of new Set([...Object.keys(x[k] || {}), ...Object.keys(y[k] || {})])) if (!same(x[k]?.[n], y[k]?.[n])) m[n] = y[k]?.[n] ?? null;
          if (Object.keys(m).length) p[k] = m;
        } else if (!same(x[k], y[k])) p[k] = y[k] === undefined ? null : y[k];
      }
      if (Object.keys(p).length) out[id] = { '@c': 'u', ...p };
    }
    for (const id of Object.keys(a)) if (!(id in b) && id !== 'editor') out[id] = { '@c': 'd' };
    return out;
  }

  const BEND = ['x', 'y', 'lx', 'rx', 'ty', 'by'];
  const num = (v) => (Number.isInteger(v) && v >= -2147483648 && v <= 2147483647 ? v : { f: v });
  const unnum = (v) => (typeof v?.f === 'number' ? parseFloat(v.f.toPrecision(7)) : v);
  const layRec = (o) => { const lay = byName.layer || fail('немає класу шару редактора (layer)'); return { op: 'CLASS', class: lay.id, pairs: Object.entries(o).filter(([, x]) => x !== undefined).map(([k, x]) => [lay.slots.indexOf(k), typeof x === 'number' ? num(x) : x]) }; };
  const layVal = (r) => { const lay = r?.op === 'CLASS' && byId[r.class], v = {}; if (lay?.name !== 'layer') return null; for (const [k, x] of r.pairs) if (lay.slots[k]) v[lay.slots[k]] = unnum(x); return v; };
  const edLay = (v) => ({ x: v?.pos?.[0], y: v?.pos?.[1], w: v?.size?.[0], h: v?.size?.[1], ...Object.fromEntries(BEND.map((k) => ['b' + k, v?.bend?.[k]])), label: v?.name, icon: v?.icon });
  const layEd = (v) => {
    const e = {}, b = Object.fromEntries(BEND.filter((k) => v['b' + k] !== undefined).map((k) => [k, v['b' + k]]));
    if (v.x !== undefined) e.pos = [v.x, v.y];
    if (v.w !== undefined) e.size = [v.w, v.h];
    if (Object.keys(b).length) e.bend = b;
    if (v.label !== undefined) e.name = v.label;
    if (v.icon !== undefined) e.icon = v.icon;
    return e;
  };
  function layerOut(tail, at) {
    const out = [], put = (o) => out.push(layRec(o));
    for (const [N, name] of [...Object.entries(tail.nodes || {}), ...Object.entries(tail.cells || {})]) put({ at: { ref: +N }, name });
    for (const [key, pts] of [[undefined, tail.points] , ...Object.entries(tail.subs || {}) ]) SIDES.forEach((s, side) => (pts?.[s] || []).forEach((x) => put({ key, name: x.name, side, kind: x.type !== KIND[s] ? x.type : undefined, shown: x.visible === false ? false : undefined })));
    const lay = tail.editor?.lay || [], own = new Set(lay.map((v) => v.cls !== undefined && v.key));
    for (const [key, v] of Object.entries(tail.editor?.nodes || {})) if (v && (key in at.nodes || own.has(key) || /^wh_|-kontur$/.test(key))) put({ key, ...edLay(v) });
    lay.forEach(put);
    return out;
  }
  function layerIn(bytes, io) {
    const t = { nodes: {}, cells: {} }, ed = {}, lay = [];
    for (let i = 0, d; i < bytes.length; i += d.used) {
      try { d = io.decode(bytes, i); } catch (e) { break; }
      if (!d?.used || d.rec.op === 'main') break;
      const v = layVal(d.rec);
      if (!v) continue;
      if (v.cls !== undefined || v.to !== undefined || 'value' in v) lay.push(v);
      else if (SIDES[v.side]) ((v.key === undefined ? (t.points ||= {}) : ((t.subs ||= {})[v.key] ||= {}))[SIDES[v.side]] ||= []).push({ name: v.name, type: v.kind ?? KIND[SIDES[v.side]], visible: v.shown !== false });
      else if (v.key !== undefined) ed[v.key] = layEd(v);
      else if (isRef(v.at)) t.nodes[v.at.ref] = t.cells[v.at.ref] = v.name;
    }
    if (Object.keys(ed).length || lay.length) t.editor = { nodes: ed, ...(lay.length ? { lay } : {}) };
    return t;
  }

  const join = (parts) => { const out = new Uint8Array(parts.reduce((k, x) => k + x.length, 0)); let o = 0; for (const x of parts) { out.set(x, o); o += x.length; } return out; };
  const packet = (group, address, recs, io) => join([{ op: 'main', address, group, platform: 1 }, ...recs].map(io.encode));
  const EMPTY = { op: 'main', address: null, group: null, platform: 0 }, isEmpty = (r) => r.op === 'main' && r.address === null && r.group === null;
  function pack(group, carts, io) {
    const { recs, names, at } = unfold(carts), tail = {};
    let n = 0;
    for (const r of recs) {
      if (r.op !== 'CLASS' && r.op !== 'WIRE') continue;
      n++;
      const c = r.op === 'CLASS' ? nodeName(classOf(r.class), n) : '';
      if (names.nodes[n] !== undefined && names.nodes[n] !== c) (tail.nodes ||= {})[n] = names.nodes[n];
      if (names.cells[n] !== undefined && names.cells[n] !== 'c' + n) (tail.cells ||= {})[n] = names.cells[n];
    }
    const plainOf = (pts) => (s) => (pts[s] || []).every((x, k) => x.type === KIND[s] && x.visible === true && Object.keys(x).length === 3 && (x.name === WORD[s] + k || (s === 'T' && x.name in WHO)));
    if (names.points && !SIDES.every(plainOf(names.points))) tail.points = names.points;
     for (const [id, pts] of Object.entries(names.subs || {})) if (!SIDES.every(plainOf(pts))) (tail.subs ||= {})[id] = pts;
    if (names.editor && Object.keys(names.editor).length) tail.editor = names.editor;
    const body = packet(group, null, recs, io), lay = Object.keys(tail).length ? layerOut(tail, at) : [];
    return lay.length ? join([body, io.encode(EMPTY), ...lay.map(io.encode)]) : body;
  }
  const read = (bytes, io) => {
    const recs = [];
    let i = 0, head = null;
    while (i < bytes.length) { const d = io.decode(bytes, i); if (!d) fail('журнал обірваний'); i += d.used; if (isEmpty(d.rec)) break; if (d.rec.op === 'main') head = d.rec; else recs.push(d.rec); }
    return { head, recs, rest: bytes.subarray(i) };
  };
  function open(bytes, io) {
    if (bytes[0] === 0x7b) return { carts: JSON.parse(new TextDecoder().decode(bytes)), apply: () => null };
    const { recs, rest } = read(bytes, io), old = rest[0] === 0x7b;
    let t = {};
    if (old) { try { t = JSON.parse(new TextDecoder().decode(rest)); } catch (e) { t = {}; } }
    else if (rest.length) t = layerIn(rest, io);
    const s = live(t);
    for (const r of recs) s.feed(r);
    s.take();
    return {
      carts: clone(s.done()),
      calls() {
        return s.take().map((r) => ({ node: r.pairs.find(([k]) => k === 2)?.[1], point: r.pairs.find(([k]) => k === 3)?.[1], data: r.pairs.find(([k]) => k === 0) })).filter((c) => typeof c.node === 'string' && typeof c.point === 'string' && c.node !== 'main');
      },
      apply(pk) {
        const p = read(pk, io);
        if (!p.head || typeof p.head.address !== 'string') return null;
        if (p.head.address === '0') return 'reload';
        if (+p.head.address !== s.next) return null;
        try { for (const r of p.recs) s.feed(r); } catch (e) { s.take(); throw e; }
        return clone(s.done());
      } };
  }
  const unpack = (bytes, io) => open(bytes, io).carts;
  const learn = (more) => { for (const c of Array.isArray(more) ? more : []) if (c && typeof c.name === 'string' && Number.isInteger(c.id) && Array.isArray(c.slots)) { byName[c.name] = c; ids.add(c.id); byId[c.id] = c; if (Number.isInteger(second(c)) && !ids.has(second(c)) && (!byId[second(c)] || byId[second(c)].name === c.name)) byId[second(c)] = c; } };

  return { unfold, fold, delta, diff, pack, unpack, open, packet, learn, alien, runnable, layRec, layVal, edLay, layEd };
}
return makeCodec([{"id":16,"name":"window","slots":["in","title","src"],"points":["close"],"two":67584},{"id":18,"name":"filemanager","slots":["in","path","view","cls","room"],"points":["refresh"],"two":67585},{"id":24,"name":"box","slots":["in","cls"],"two":67591},{"id":25,"name":"label","slots":["in","text","cls"],"two":67592},{"id":26,"name":"input","slots":["in","hint","type","value","cls","rule","form"],"points":["focus"],"events":["enter"],"two":67593},{"id":27,"name":"click","slots":["in","text","cls","off","form"],"events":["press"],"two":67594},{"id":28,"name":"select","slots":["in","options","store","cls","value"],"events":["change"],"two":67595},{"id":29,"name":"clock","slots":["in","cls","short"],"points":["set"],"two":67596},{"id":32,"name":"mark","slots":["in","cls","anim"],"two":67597},{"id":35,"name":"go","slots":["url"],"points":["open"],"events":["back"],"two":67600},{"id":36,"name":"cond","slots":["value"],"events":["yes","no"],"two":8188},{"id":37,"name":"list","slots":["in","items","view","cls","value","rest"],"points":["click"],"events":["pick"],"two":67601},{"id":38,"name":"level","slots":["in","value","cls"],"two":67602},{"id":39,"name":"map","slots":["value","map","text"],"events":["change"],"two":67603},{"id":40,"name":"tiles","slots":["in","items","cls","value"],"events":["pick"],"two":67604},{"id":41,"name":"windows","slots":["in","open"],"points":["open"],"two":67605},{"id":42,"name":"slider","slots":["in","value","min","max","cls"],"events":["change"],"two":67606},{"id":43,"name":"switch","slots":["in","value","cls","text"],"events":["change"],"two":67607},{"id":44,"name":"lamp","slots":["in","value","text","cls"],"points":["on","off","set"],"two":67608},{"id":45,"name":"chart","slots":["in","value","max","cls","min","target"],"points":["set","target"],"two":67609},{"id":46,"name":"tree","slots":["in","items","mark","bits","cls","value","title","edit","right","toggle"],"events":["pick","rename","move","add","grant"],"two":67610},{"id":47,"name":"circuit","slots":["in","cls"],"two":67611},{"id":48,"name":"hub","slots":["ins","outs"],"points":["in1","in2","in3","in4","in5","in6","in7","in8"],"events":["out1","out2","out3","out4","out5","out6","out7","out8"],"two":8191},{"id":49,"name":"cell","slots":["of","col","row","colSpan","rowSpan","visible"],"two":8161},{"id":50,"name":"col","slots":["of","nat","min","max"],"two":8160},{"id":51,"name":"row","slots":["of","nat","min","max"],"two":8159},{"id":52,"name":"view","slots":["of","width"],"two":8158},{"id":53,"name":"place","slots":["view","cell","col","row","colSpan","rowSpan","visible"],"two":8157},{"id":54,"name":"pair","slots":["in","from"],"points":["open","key"],"events":["kname","ask","got","add"],"two":67612},{"id":55,"name":"grid","slots":["in","parent","position","z"],"two":67613},{"id":56,"name":"chat","slots":["in","title","history","cls","prompt","work","total","used"],"points":["say","note","busy","cfg","show","hide","clear","conf","ctx","rows","part"],"events":["send","config","stop","more"],"two":67614},{"id":57,"name":"repo","slots":["in","urls","cls","url","pick","repos","note","find","have","sums","mode","used","platform","docs","webs"],"points":["load","choose","fetch","add","del","done","fail"],"events":["plug","save","drop","relink"],"two":67615},{"id":58,"name":"sheet","slots":["in","data","view","cls","value"],"points":["set","clear"],"events":["change"],"two":67616},{"id":59,"name":"video","slots":["in","src","label","meta","cls","state","fps","kbps","age","agemax","dropped"],"points":["rec","snap","cross","frame","zoom","audio"],"events":["onRec","onSnap","onCross","onZoom"],"two":67617},{"id":60,"name":"joystick","slots":["in","size","hold","cls","rate","value"],"events":["move","stop"],"two":67618},{"id":61,"name":"search","slots":["in","hint","groups","cls","value"],"events":["change","enter"],"two":67619},{"id":62,"name":"liquid","slots":["in","value","status","max","cls"],"points":["set"],"two":67620},{"id":63,"name":"netmenu","slots":["in","cls","ssid","ip","rssi","trial","list","name","pass","kinds","lock"],"points":["lost","back"],"events":["apply","scan","none","skip","nolink","open"],"two":67621},{"id":64,"name":"devscan","slots":["in","cls","nearby","list","me","name","url","key"],"points":["found","done","fail","rescan"],"events":["add","scan","del"],"two":67622},{"id":65,"name":"rows","slots":["in","data","cols","hint","cls","value","pick"],"points":["set","clear"],"events":["change"],"two":67623},{"id":66,"name":"choice","slots":["in","items","cls","value","store","role"],"points":["set"],"events":["change"],"two":67624},{"id":67,"name":"feed","slots":["in","items","cls","empty","value"],"events":["pick"],"two":67625},{"id":68,"name":"flash","slots":["in","cls","hold"],"points":["ok","err","clear"],"two":67626},{"id":69,"name":"reader","slots":["in","text","cls","mode","empty"],"two":67627},{"id":73,"name":"web3d","slots":["in","cls"],"points":["level"],"two":67628},{"id":114,"name":"gis","slots":["in","cls","center","zoom","pitch","ready","lon","lat"],"points":["center","view"],"events":["pick"],"two":67640},{"id":170,"name":"mnemo","slots":["in","cls","ready","count"],"two":67660},{"id":84,"name":"entitymap","slots":["in","src","value","cls"],"points":["open"],"events":["pick"],"two":67639},{"id":85,"name":"layer","slots":["at","name","x","y","w","h","icon","bx","by","blx","brx","bty","bby","side","kind","shown","hide","gone","label","key","cls","to","fn","value"],"two":8156},{"id":86,"name":"desc","slots":["type","portable_id","platform","category","caption","label","visual","resize","bus","doc","free","sub","title","dynamic"],"two":8155},{"id":87,"name":"file","slots":["name","list"],"two":8154},{"id":88,"name":"point","slots":["side","name","type","visible"],"two":8153},{"id":89,"name":"option","slots":["key","value","kind"],"two":8152},{"id":90,"name":"field","slots":["key","label","type","default","description","min","max","none","by","catalog","ide","when"],"two":8151},{"id":91,"name":"variant","slots":["value","label"],"two":8150},{"id":92,"name":"item","slots":["key","value","kind"],"two":8149},{"id":189,"name":"wall","slots":["in","store","arts","pick","every","tag","link"],"two":67678},{"id":208,"name":"pinout","slots":["in","board","table","pin"],"events":["pick"],"two":67682},{"id":210,"name":"agree","slots":["in","text","need","value"],"points":["pass"],"events":["yes","no","held","free"],"two":67683},{"id":148,"name":"sysview","slots":["in","cls","state","load"],"points":["set"],"events":["open"],"two":67684},{"id":149,"name":"profile","slots":["in","cls","user","role","ava","me"],"points":["saved","wrong","denied"],"events":["change"],"two":67685}]);
})();
{ const io = { encode, decode }; sota.journal = __plc.journal = { pack: (group, carts) => __journal.pack(group, carts, io), unpack: (bytes) => __journal.unpack(bytes, io), open: (bytes) => __journal.open(bytes, io), layRec: __journal.layRec, layVal: __journal.layVal, edLay: __journal.edLay, layEd: __journal.layEd,
  session: (carts) => __journal.unfold(carts).at, delta: __journal.delta, diff: __journal.diff, packet: (group, address, recs) => __journal.packet(group, address, recs, io), learn: __journal.learn, alien: __journal.alien, runnable: __journal.runnable }; }

__plc.CLASSES['~fire'] = { id: '~fire', call(nd, dp, arg) { nd.fire(arg); } };
let __holder;
const __plcStream = () => (__plc.stream ||= import('/page/stream.js' + __V).then((m) => ((__plc.thin = m.thin), m)));
const __host = (id, group) => {
  if (!id) return null;
  const own = group ? sota.list(group).find((i) => i.id === id)?.state?.n?.el : null;
  return own || [...document.querySelectorAll(`[id="${CSS.escape(String(id))}"]`)].find((e) => e instanceof HTMLElement && !e.dataset.plc) || null;
};
const __hidden = () => (__holder ||= document.body.appendChild(Object.assign(document.createElement('div'), { hidden: true })));

sota.kit = __plc.kit = (name) => {
  const w = sota.confs[name]?.plc, c = w && __plc.CLASSES[w.id];
  if (!c) throw new Error(`kit: у компонента «${name}» немає conf.json із ключем plc або класу ${w?.id}`);
  const refs = w.refs || [];
  const val = (k, v) => (refs.includes(k) ? { ref: v } : v);
  const mount = (ctx) => {
    const a = ctx.args || {}, old = ctx.state.n?.el, home = old?.parentNode, next = old?.nextSibling;
    old?.remove();
    const nodes = new Proxy({}, { get: (_, k) => (typeof k !== 'string' ? undefined
      : k[0] === '~' ? { c: { id: '~fire' }, fire: (arg) => { const ev = c.events[+k.slice(1)]; ctx.fire(ev, arg !== undefined ? { value: arg } : (w.V || []).includes(ev) ? { value: ctx.state.value } : undefined); } }
        : sota.list(ctx.group).find((i) => i.id === k)?.state.n) });
    const v = {};
    for (const s of c.slots) if (s !== 'in' && a[s] !== undefined && a[s] !== null && a[s] !== '') v[s] = val(s, a[s]);
     for (const s of c.live || []) if (s in (ctx.state.n?.v || {})) v[s] = ctx.state.n.v[s];
         const n = ctx.state.n = { a: { ...a }, g: { nodes, wires: c.events.map((_, ev) => ({ sort: 0, src: ctx.id, sp: ev, dst: '~' + ev, dp: 0 })) },
      i: ctx.id, grp: ctx.group, c, v, el: null, parent: __host(a.main_id, ctx.group) || __hidden(),
      say: (name, value) => { ctx.state[name] = value; ctx.fire(name, { value }); } };
    c.make(n);
    if (!n.el) return;
    n.el.dataset.plc = name; if (!n.el.id) n.el.id = ctx.id; ctx.dom = n.el;
    if (home && n.el.parentNode === home && next !== n.el) home.insertBefore(n.el, next);
    if ('value' in (n.val || n.el)) Object.defineProperty(ctx.state, 'value', { configurable: true, get() {
      const e = ctx.state.n?.val || ctx.state.n?.el;
      return !e ? undefined : e.type === 'number' || e.type === 'range' ? +e.value : e.type === 'checkbox' ? e.checked : e.value; } });
    if ((w.B || []).includes('value')) n.el.addEventListener('input', () => ctx.fire('value', { value: ctx.state.value }));
    for (const i of sota.list(ctx.group)) {
      const ce = i.state?.n?.el;
      if (ce && i.id !== ctx.id && ({ ...i.vars, ...i.args }).main_id === n.el.id && ce.parentNode !== n.el) n.el.appendChild(ce);
    }
  };
  const f = {
    insert(ctx) { mount(ctx); },
    update(ctx, patch) {
      const n = ctx.state.n, keys = Object.keys(patch || {});
      if (!patch && n?.el) {
        const a = ctx.args || {};
        for (const k of w.T || []) if (c.set && (a[k] ?? '') !== (n.v[k] ?? '')) { n.v[k] = a[k] ?? ''; c.set(n, k); }
        return;
      }
      if (n?.el && keys.length && keys.every((k) => k === 'main_id')) {
        const p = __host(patch.main_id, ctx.group);
        if (p && n.el.parentNode !== p) p.appendChild(n.el);
        if (p) n.a.main_id = patch.main_id;
        return;
      }
      const same = (x, y) => (x ?? '') === (y ?? '') || (typeof x === 'object' && x !== null && JSON.stringify(x) === JSON.stringify(y));
      const at = n?.el && __host(patch.main_id ?? n.a.main_id, ctx.group);
      if (n?.el && keys.every((k) => same(patch[k], c.slots.includes(k) ? n.v[k] : n.a[k])) && !keys.some((k) => refs.includes(k)) && (!at || at === n.el.parentNode)) return;
      const diff = keys.filter((k) => c.slots.includes(k) && k !== 'in' && !refs.includes(k) && (patch[k] ?? '') !== (n?.v[k] ?? ''));
      if (n && keys.every((k) => k === 'main_id' || c.slots.includes(k)) && diff.every((k) => k === 'text' || k === 'value' || (w.T || []).includes(k)  || c.live?.includes(k) ) && c.set
        && (!n.el || patch.main_id === undefined || __host(patch.main_id, ctx.group) === n.el.parentNode)) {
        for (const k of diff) { n.v[k] = patch[k]; c.set(n, k); }
        Object.assign(n.a, patch);
      } else {  for (const k of c.live || []) if (n && k in patch) n.v[k] = patch[k];  mount(ctx); }
    },
    despawn(ctx) { ctx.state.n?.el?.remove(); } };
  c.points.forEach((p, i) => { f[p] = (ctx, payload) => c.call?.(ctx.state.n, i, payload?.value, payload); });
  for (const v of w.T || []) f[v] = (ctx, p) => f.update(ctx, { [v]: p && p.value !== undefined && p.value !== null ? p.value : '' });
  root[name] = f;
};

const WHO = { user: 25, role: 26, ava: 37 };
const contourPoints = (pts, native = true) => {
  const base = new Set(native ? Object.values(sota.confs.main?.points || {}).flat().map((p) => p.name) : []), o = {};
  for (const side of ['L', 'R', 'T', 'B']) o[side] = ((pts || {})[side] || []).filter((p) => p && p.name && !base.has(p.name)).map((p) => p.name);
  o.who = o.T.filter((n) => n in WHO);
  o.T = o.T.filter((n) => !(n in WHO));
  return o;
};
__plc.contourPoints = sota.contourPoints = contourPoints;

window.__plcPanels = {
  has: () => ({ left: !!document.querySelector('.sota-grid-cell[id^="app-left"]'), right: !!document.querySelector('.sota-grid-cell[id^="app-right"]') }),
  shown: (side) => !(window.__plcSides || {})[side],
  toggle(side) {
    const s = window.__plcSides ||= {};
    s[side] = !s[side];
    for (const w of window.__plcWraps || []) if (w.isConnected) w.__plcRelayout?.();
    return !s[side];
  } };

const KIN = (() => { try { return top.sota?.live ? top : window; } catch (e) { return window; } })();
const kin = (url, fn) => {
  const on = (e) => { if (e.url === url && e.by !== fn) fn(new Uint8Array(e.bytes)); };
  KIN.addEventListener('sota:took', on);
  addEventListener('pagehide', () => KIN.removeEventListener('sota:took', on));
  return (bytes) => { KIN.dispatchEvent(Object.assign(new KIN.Event('sota:took'), { url, bytes, by: fn })); };
};
async function contour(g, carts, id = 'main', url = null) {
  const P = contourPoints(carts[id]?.points, id === 'main');
  if (!P.R.length && !P.L.length && !P.T.length && !P.B.length && !P.who.length) return;
  const inst = (x) => sota.list(g).find((i) => i.id === x);
  url ||= g === 'sotaos' ? '/' : `/${encodeURIComponent(g)}/`;
  const from = {};
  for (const [src, cart] of Object.entries(carts)) for (const [name, t] of Object.entries(cart?.['@l'] || {})) if (Array.isArray(t) && t[0] === id && P.B.includes(t[1])) { const b = t[1], at = [src, name]; from[b] ||= at; sota.sub(`${g}.${src}.${name}`, () => { from[b] = at; }); }
  const read = (x, name) => { const i = inst(x); return !i ? undefined : i.state[name] !== undefined ? i.state[name] : ({ ...i.vars, ...i.args })[name]; };
   let took = 0, tell = null;
   let seen = null, queue = Promise.resolve(), down = false;
  const native = (ev, payload) => {
    const link = inst(id)?.links?.[ev];
    sota.pub(`${g}.${id}.${ev}`, payload);
    if (link) for (const l of Array.isArray(link[0]) ? link : [link]) sota.pub(`${g}.${l[0]}.${l[1]}`, { ...(l[2] || {}) });
  };
  const alive = () => { if (down) { down = false; native('online', {}); } };
  const call = (k, payload) => (queue = queue.then(async () => {
    const recs = [{ op: 'main', address: null, group: '', platform: 0 }];
    if (k != null) {
      const pairs = [];
      P.B.forEach((name, i) => { const v = from[name] ? read(...from[name]) : undefined; if (v !== undefined && v !== null && (typeof v !== 'object' || v instanceof Uint8Array)) pairs.push([1 + i, v]); });
      const data = payload?.value;
      if (data !== undefined && data !== null && (typeof data !== 'object' || data instanceof Uint8Array)) pairs.unshift([0, data]);
      recs.push({ op: 'INVOKE', ref: 0, point: k, pairs });
    }
    const parts = recs.map(encode), body = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) { body.set(p, o); o += p.length; }
    const r = await __plc.wire(url, body);
    if (!r.ok) {
       if (r.status === 403 && seen && id === 'main' && g !== 'login') return void top.location.replace('/login/');
       down = true;
      native('offline', { status: r.status });
      return;
    }
    alive();
     took++;
    if (k != null) tell?.(r.bytes);
     take(r.bytes, k);
  }).catch((e) => console.warn('[контур]', g, e)));
  const take = (b, k) => {
    const main = inst(id), fired = [], changed = [];
    if (!main) return;
    for (let i = 0; i < b.length;) {
      const d = decode(b, i);
      if (!d) break;
      i += d.used;
      if (d.rec.op === 'FAIL') console.warn('[контур]', g, 'пристрій відмовив:', d.rec.reason);
      if (d.rec.op === 'INVOKE' && !d.rec.ref && d.rec.point > 7) __plcStream().then((m) => m.call(d.rec, P.L, go));
      if (d.rec.op !== 'CHANGE') continue;
      const slots = Object.fromEntries(d.rec.pairs), ev = P.L.map((_, j) => slots[17 + j] || 0);
      const put = (name, v) => { if (main.state[name] !== v) { main.state[name] = v; changed.push(name); } };
      P.T.forEach((name, j) => put(name, slots[9 + j] ?? null));
      for (const name of P.who) put(name, slots[WHO[name]] ?? null);
      if (k != null) P.L.forEach((name, j) => { if (((slots[27] || 0) >> j & 1) || (seen && ev[j] > seen[j])) fired.push([name, slots[28 + j]]); });
      else if (seen) P.L.forEach((name, j) => { if (ev[j] > seen[j]) fired.push([name, slots[28 + j]]); });
      else P.L.forEach((name, j) => { const d = slots[28 + j]; if (d !== undefined && d !== null) fired.push([name, d, true]); });
      seen = ev;
    }
    const go = (name, payload) => {
      const link = main.links?.[name];
      sota.pub(`${g}.${id}.${name}`, payload);
      if (link) for (const l of Array.isArray(link[0]) ? link : [link]) sota.pub(`${g}.${l[0]}.${l[1]}`, { ...(l[2] || {}), ...payload });
    };
    for (const name of changed) go(name, { value: main.state[name] });
    for (const [name, d, old] of fired) go(name, d === undefined || d === null ? {} : old ? { value: d, old: true } : { value: d });
  };
  P.R.forEach((name, k) => sota.sub(`${g}.${id}.${name}`, (payload) => call(k, payload)));
  if (P.R.length < 8) for (const i of sota.list(g)) {
    const to = i.type === 'slider' ? Object.values(i.links || {}).flatMap((t) => (Array.isArray(t?.[0]) ? t : [t])).filter((t) => t?.[0] === id).map((t) => t[1]) : [];
    if (to.some((n) => P.B.includes(n)) && !to.some((n) => P.R.includes(n))) sota.sub(`${g}.${i.id}.change`, () => call(P.R.length));
  }
   await call(null);
  const hub = __plc.live(), off = hub.sub(url,  tell =  (b) => {  const was = took;  queue = queue.then(() => {  if (was !== took) return;  alive(); take(b, null); }).catch((e) => console.warn('[контур]', g, e)); });
   tell = kin(url, tell);
   addEventListener('pagehide', off);
  const poll = +carts[id]?.poll;
  if (poll >= 200) setInterval(() => { if (!document.hidden && !hub.up) call(null); }, poll);
}

root.teleport = { insert() {}, update() {} };
const hubN = (v, d) => Math.max(1, Math.min(8, Math.round(+v) || d));
__plc.hubPoints = sota.hubPoints = (set) => ({ L: Array.from({ length: hubN(set?.ins, 1) }, (_, i) => ({ name: 'in' + (i + 1), type: 'fn', visible: true })),
  R: Array.from({ length: hubN(set?.outs, 2) }, (_, i) => ({ name: 'out' + (i + 1), type: 'rlink', visible: true })), T: [], B: [] });
root.hub = { insert() {}, update() {} };
for (let i = 1; i <= 8; i++) root.hub['in' + i] = (ctx, payload) => {
  const set = { ...ctx.vars, ...ctx.args };
  if (i <= hubN(set.ins, 1)) for (let k = 1; k <= hubN(set.outs, 2); k++) ctx.fire('out' + k, payload);
};
sota.confs.hub = { type: 'hub', category: 'Logic', flat: true, option: { main_id: null, ins: 1, outs: 2 }, points: sota.hubPoints({}) };
sota.confs.teleport = { type: 'teleport', category: 'System', option: { name: '', poll: 0 }, points: { L: [], R: [], T: [], B: [] } };
root.pair = {
  insert(ctx) {
    const to = new URLSearchParams(location.search).get('pair');
    if (to && /^http:\/\/[a-z0-9.:-]+$/i.test(to) && window.opener) setTimeout(() => {
      if (!confirm(`Видати пристрою ${to.slice(7)} ключ до цього пристрою?`)) return;
      ctx.state.to = to;
      ctx.fire('kname', { value: ('h' + to.slice(7).toLowerCase().replace(/[^a-z0-9]/g, '-')).slice(0, 16) });
      setTimeout(() => ctx.fire('ask', {}), 200);
    }, 1800);
    addEventListener('message', (e) => {
      if (!ctx.state.url || e.origin !== 'http://' + ctx.state.url || e.data?.sota !== 'key' || !/^[0-9a-f]{32}$/.test(e.data.key)) return;
      ctx.fire('got', { value: e.data.key });
      setTimeout(() => ctx.fire('add', {}), 300);
    });
  },
  update() {},
  open(ctx) {
    const src = sota.list(ctx.group).find((i) => i.id === ({ ...ctx.vars, ...ctx.args }).from);
    ctx.state.url = String(src?.state.value || '').replace(/^http:\/\/|\/+$/g, '');
    if (ctx.state.url) window.open(`http://${ctx.state.url}/devices/?pair=${encodeURIComponent(location.origin)}`, 'sotapair', 'width=940,height=700');
  },
  key(ctx, p) {
    const k = String(p?.value || '');
    if (!ctx.state.to || !/^[0-9a-f]{32}$/.test(k)) return;
    window.opener?.postMessage({ sota: 'key', key: k }, ctx.state.to);
    ctx.state.to = null;
    setTimeout(() => window.close(), 600);
  },
};
sota.confs.pair = { type: 'pair', category: 'System', option: { main_id: null, from: '' },
  points: { L: [{ name: 'open', type: 'fn' }, { name: 'key', type: 'fn' }], R: ['kname', 'ask', 'got', 'add'].map((name) => ({ name, type: 'rlink' })), T: [], B: [] } };

const SYSTEM = new Set(['sotaos', 'login', 'options', 'devices', 'market', 'users', 'update', 'filemanager', 'system', 'panel']), english = (() => { try { return localStorage.getItem('lang') === 'en'; } catch (e) { return false; } })();
document.documentElement.lang = english ? 'en' : 'uk';
 __plc.def(34, 'page', ['in', 'group'], [], [], {
  async make(n) {
    const g = n.v.group || decodeURIComponent(location.pathname.split('/')[1] || '') || 'sotaos';
     const words = SYSTEM.has(g) && english ? import('/page/words.js' + __V).catch(() => null) : null;
     const r = await __plc.api('/~/web/' + encodeURIComponent(g)).catch(() => null);
     const inEn = (await words)?.words();
     if (!r || !r.ok) return void (__plc.ready(), document.body.appendChild(__plc.el('div', 'err', r && r.status === 403 ? __plc.t('@denied') : `${g}: ${r ? r.status : '—'}`)));
    let J = __plc.journal.open(new Uint8Array(await r.arrayBuffer()));
    const carts = J.carts;
    delete carts.editor;
     if (inEn && carts.main) for (const k of ['title', 'label']) if (carts.main[k]) carts.main[k] = inEn(carts.main[k]);
    if (carts.main?.title === 'SotaOS' && document.querySelector('meta[name="sota:brand"]')) carts.main.title = __plc.t('@brand');
     if (carts.main?.title) document.title = carts.main.title;
    if (carts.main?.label) { __plc.barTitle?.(carts.main.label); if (!carts.main.title) document.title = carts.main.label; }
    if (carts.main?.icon) __plc.barIcon?.(carts.main.icon);
    await Promise.all([...new Set(Object.values(carts).map((c) => c && c['@k']).filter((k) => k && !__plc.journal.alien(k)))].map((k) => sota.resolve(k).catch(() => null)));
    try { await sota.dna({ [g]: __plc.journal.runnable(carts) }); } finally { __plc.ready(); }
    await contour(g, carts);
    for (const [id, c] of Object.entries(carts)) if (c && c['@k'] === 'teleport') await contour(g, carts, id, '/~/tp/' + encodeURIComponent(c.name || id));
    {
      const bus = '/~/bus/' + encodeURIComponent(g), hub = __plc.live(), pre = g + '.';
      let until = 0, sec = 0, cnt = 0;
      hub.hear?.(bus, (b) => {
        if (b[0] !== 4) return;
        const quiet = !until || Date.now() > until;
        until = Date.now() + 15000;
        if (quiet) for (const i of sota.list(g)) for (const name of sota.confs[i.type]?.plc?.B || []) if (i.state?.[name] !== undefined) globalThis.__plcTap(`${pre}${i.id}.${name}`, { value: i.state[name] });
      });
      const prev = globalThis.__plcTap;
      globalThis.__plcTap = (topic, msg) => {
        if (prev) prev(topic, msg);
        if (!until || !topic.startsWith(pre)) return;
        const now = Date.now();
        if (now > until) { until = 0; return; }
        const at = topic.lastIndexOf('.'), id = topic.slice(pre.length, at), name = topic.slice(at + 1);
        if (at <= pre.length || id[0] === '@' || name[0] === '@' || name === 'read' || name === 'delete') return;
        const v = msg && typeof msg === 'object' ? msg.value : undefined, pairs = [[2, id], [3, name]];
        if (v instanceof Uint8Array) {
          if (!__plc.thin) return void __plcStream();
          if (__plc.thin(topic, v, pairs, now)) return;
        }
        if (now - sec > 1000) { sec = now; cnt = 0; }
        if (++cnt > 30) return;
        if (typeof v === 'boolean' || (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 2147483648)) pairs.push([0, v]);
        else if (typeof v === 'number' || typeof v === 'string') pairs.push([0, String(typeof v === 'number' ? Math.round(v * 100) / 100 : v).slice(0, 24)]);
        try { hub.say(bus, encode({ op: 'INVOKE', ref: 0, point: 0, pairs })); } catch (e) {   }
      };
    }
    let shown = carts, turn = Promise.resolve();
    const show = async (now) => {
      delete now.editor;
      const was = shown, p = __plc.journal.diff(shown, now), send = (id) => (__plc.journal.alien((now[id] || was[id])?.['@k']) ? null : sota.dna({ [g]: { [id]: p[id] } }));
      shown = now;
      if (p.main) { await send('main'); if (p.main.title) document.title = p.main.title; }
      for (const c of ['c', 'u', 'd']) for (const id of Object.keys(p)) if (id !== 'main' && p[id]['@c'] === c) await send(id);
    };
    addEventListener('pagehide', __plc.live().sub('/~/web/' + encodeURIComponent(g), (b) => { turn = turn.then(async () => {
      let now = J.apply(b);
      if (now === 'reload') {
        const again = await __plc.api('/~/web/' + encodeURIComponent(g)).catch(() => null);
        if (!again || !again.ok) return;
        J = __plc.journal.open(new Uint8Array(await again.arrayBuffer())); now = J.carts;
      }
      if (now) await show(now);
      for (const c of J.calls?.() || []) sota.pub(`${g}.${c.node}.${c.point}`, c.data ? { value: c.data[1] } : {});
    }).catch((e) => console.warn('[жива правка]', g, e)); }));
  } });
