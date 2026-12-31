(() => {
  const S = window.sota;
  if (S.group) return;

  const lives = new Map();
  const fix = (carts) => { delete carts.editor; if (carts.main) carts.main = { ...carts.main, main_id: null }; return carts; };
  const known = (carts) => Promise.all([...new Set(Object.values(carts).map((c) => c && c['@k']).filter(Boolean))].map((k) => S.resolve(k).catch(() => null)));
  const load = (g, prep) => {
    let L = lives.get(g);
    if (L) return L.ready;
    L = { J: null, shown: null, n: 0, off: null, turn: Promise.resolve() };
    lives.set(g, L);
    L.ready = (async () => {
      if (prep) await prep();
      if (S.list(g).length) return L;
      const r = await S.api('/~/web/' + encodeURIComponent(g));
      if (!r.ok) throw new Error(`групи «${g}» на пристрої немає (${r.status})`);
      L.J = S.journal.open(new Uint8Array(await r.arrayBuffer()));
      L.shown = fix(L.J.carts);
      await known(L.shown);
      await S.dna({ [g]: L.shown });
      return L;
    })();
    L.ready.catch(() => { if (lives.get(g) === L) lives.delete(g); });
    return L.ready;
  };
  const live = (g) => {
    const offTap = tap(g), L = lives.get(g), path = '/~/web/' + encodeURIComponent(g);
    let done = false;
    if (L && L.J && S.live && !L.n++) L.off = S.live().sub(path, (b) => { L.turn = L.turn.then(async () => {
      let now = L.J.apply(b);
      if (now === 'reload') {
        const again = await S.api(path).catch(() => null);
        if (!again || !again.ok) return;
        L.J = S.journal.open(new Uint8Array(await again.arrayBuffer())); now = L.J.carts;
      }
      const calls = L.J.calls?.() || [];
      if (now) {
        now = fix(now);
        const p = S.journal.diff(L.shown, now), send = (id) => S.dna({ [g]: { [id]: p[id] } });
        L.shown = now;
        await known(p);
        if (p.main) await send('main');
        for (const c of ['c', 'u', 'd']) for (const id of Object.keys(p)) if (id !== 'main' && p[id]['@c'] === c) await send(id);
      }
      for (const c of calls) if (S.list(g).some((i) => i.id === c.node)) S.pub(`${g}.${c.node}.${c.point}`, c.data ? { value: c.data[1] } : {});
    }).catch((e) => console.warn('[група]', g, 'жива правка', e.message || e)); });
    return () => { if (done) return; done = true; offTap(); if (L && L.J && !--L.n) { L.off?.(); L.off = null; } };
  };

  const taps = new Map();
  const rec = (id, name, v) => {
    const pairs = [[2, id], [3, name]];
    if (typeof v === 'number' && !Number.isInteger(v)) v = Math.round(v * 10) / 10;
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 2147483648)) pairs.push([0, v]);
    else if (typeof v === 'number' || typeof v === 'string') pairs.push([0, String(v).slice(0, 24)]);
    return S.encode({ op: 'INVOKE', ref: 0, point: 0, pairs });
  };
  const snap = (g) => {
    const out = [];
    for (const i of S.list(g)) {
      const n = i.state?.n;
      if (!n) continue;
      for (const name of S.confs?.[i.type]?.plc?.B || []) {
        if (typeof n.c?.mute === 'function' && n.c.mute(n, name)) continue;
        let v = i.state[name] !== undefined ? i.state[name] : n.v?.[name];
        if (v === 'true') v = true; else if (v === 'false') v = false;
        if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v !== '')) out.push([i.id, name, v]);
      }
    }
    return out;
  };
  const tap = (g) => {
    let t = taps.get(g);
    const leave = () => { let done = false; return () => { if (done) return; done = true; if (--t.n > 0) return; t.stop(); taps.delete(g); }; };
    if (t) { t.n++; return leave(); }
    const hub = S.live?.();
    if (!hub?.hear || !S.encode) return () => {};
    const bus = '/~/bus/' + encodeURIComponent(g), state = String(S.encode({ op: 'QUERY', sel: 2, values: [] }));
    t = { n: 1, until: 0, sec: 0, cnt: 0, last: new Map(), wait: new Map() };
    const put = (id, name, v) => { try { hub.say(bus, rec(id, name, v)); } catch (e) {   } };
    const unhear = hub.hear(bus, (b) => {
      if (b[0] !== 4) return;
      t.until = Date.now() + 15000;
      if (!window.__plcIde && String(b) === state) for (const [id, name, v] of snap(g)) put(id, name, v);
    });
    t.tell = (topic, msg) => {
      const now = Date.now(), pre = g.length + 1;
      if (now > t.until) { t.until = 0; return; }
      const at = topic.lastIndexOf('.'), id = topic.slice(pre, at), name = topic.slice(at + 1);
      if (at <= pre || id[0] === '@' || name[0] === '@' || name === 'read' || name === 'delete') return;
      { const o = S.list(g).find((i) => i.id === id)?.state?.n; if (typeof o?.c?.mute === 'function' && o.c.mute(o, name)) return; }
      const v = msg && typeof msg === 'object' ? msg.value : undefined, key = id + '.' + name;
      if (v !== undefined && now - (t.last.get(key) || 0) < 150) return void defer(key, id, name, v, 150);
      send(key, id, name, v);
    };
    const defer = (key, id, name, v, ms) => {
      const w = t.wait.get(key);
      if (w) { w.v = v; return; }
      const slot = { v, timer: setTimeout(() => { t.wait.delete(key); if (Date.now() <= t.until) send(key, id, name, slot.v); }, ms) };
      t.wait.set(key, slot);
    };
    const send = (key, id, name, v) => {
      const now = Date.now();
      if (now - t.sec > 1000) { t.sec = now; t.cnt = 0; }
      if (++t.cnt > 30) { if (v !== undefined) defer(key, id, name, v, Math.max(20, 1020 - (now - t.sec))); return; }
      if (v !== undefined) t.last.set(key, now);
      put(id, name, v);
    };
    t.stop = () => { unhear?.(); for (const w of t.wait.values()) clearTimeout(w.timer); t.wait.clear(); };
    taps.set(g, t);
    return leave();
  };
  {
    const prev = globalThis.__plcTap;
    globalThis.__plcTap = (topic, msg) => {
      if (prev) prev(topic, msg);
      for (const [g, t] of taps) if (t.until && topic.startsWith(g + '.')) t.tell(topic, msg);
    };
  }
  const press = (g, id, again) => {
    const o = id && S.list(g).find((i) => i.id === id)?.state?.n, ev = o?.c?.events?.indexOf('press');
    if (!o?.c) return false;
    const r = typeof o.c.tap === 'function' ? o.c.tap(o) : undefined;
    if (r === undefined && again) return false;
    if (ev >= 0) S.emit(o, ev, r);
    return r !== undefined;
  };
  const act = (g, id) => {
    const o = S.list(g).find((i) => i.id === id)?.state?.n;
    if (!o?.c) return undefined;
    const r = typeof o.c.act === 'function' ? o.c.act(o) : undefined, ev = o.c.events?.indexOf('double');
    if (ev >= 0) S.emit(o, ev, r === undefined ? undefined : r ? 1 : 0);
    return r;
  };
  const mirror = (n, g) => {
    let wired = '', ties = [];
    const untie = () => { for (const [t, f] of ties) S.unsub(t, f); ties = []; };
    const tie = () => {
      const inst = (grp, id) => S.list(grp).find((i) => i.id === id), main = inst(g, 'main'), P = S.contourPoints ? S.contourPoints(({ ...main?.vars, ...main?.args }).points) : { L: [], R: [] };
      const key = JSON.stringify([P.L, P.R]);
      if (key === wired || !n.grp) return;
      wired = key; untie();
      const on = (t, f) => { S.sub(t, f); ties.push([t, f]); }, go = (grp, l, msg) => { if (Array.isArray(l)) S.pub(`${grp}.${l[0]}.${l[1]}`, { ...(l[2] || {}), ...(msg || {}) }); };
      for (const name of P.L) on(`${n.grp}.${n.i}.${name}`, (msg) => go(g, inst(g, 'main')?.links?.[name], msg));
      for (const name of P.R) if (!P.L.includes(name)) on(`${g}.main.${name}`, (msg) => go(n.grp, inst(n.grp, n.i)?.links?.[name], msg));
    };
    return { tie, untie };
  };
  const classes = async (k, ver = '') => {
    S.journal?.learn?.(k.classes);
    await Promise.all(k.classes.map(async (c) => {
      if (S.root?.[c.name] || !k.conf?.[c.name]) return;
      if (S.confs && !S.confs[c.name]) S.confs[c.name] = k.conf[c.name];
      const files = (k.conf[c.name].files || []).filter((f) => f.endsWith('.js'));
      await Promise.all((files.length ? files : [c.name + '.js']).map((f) => import(`/index/${c.name}/${f}${ver}`)));
    }));
  };
  const watch = (g, fn, own) => {
    let t = 0, subs = [], dead = false;
    const later = () => { if (!t && !dead) t = setTimeout(() => { t = 0; if (!dead) fn(); }, 0); };
    const wire = () => {
      for (const [topic] of subs) S.unsub(topic, later);
      subs = [];
      for (const i of S.list(g)) {
        const c = i.state?.n?.c;
        if (!c || !own(c)) continue;
        for (const name of new Set([...c.points, 'update', ...(S.confs?.[c.name]?.plc?.T || []), ...(S.confs?.[c.name]?.plc?.B || [])])) { const topic = `${g}.${i.id}.${name}`; S.sub(topic, later); subs.push([topic]); }
      }
    };
    const onC = () => { wire(); later(); };
    S.sub(g + '.@c', onC);
    wire();
    return () => { dead = true; clearTimeout(t); S.unsub(g + '.@c', onC); for (const [topic] of subs) S.unsub(topic, later); subs = []; };
  };
  const fresh = (g, type) => { const base = String(type).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20) || 'obj', ids = new Set(S.list(g).map((i) => i.id)); let n = 1; while (ids.has(base + n)) n++; return [base + n, n]; };
  const place = (g, born) => {
    const K = `scope_${g}_ide-le-kontur`, fr = S.getEditor?.(g, K);
    if (!S.setEditor || !Array.isArray(fr?.size)) return;
    const [fx, fy] = Array.isArray(fr.pos) ? fr.pos : [2, 2], [fw, fh] = fr.size, taken = [], fresh = [];
    for (const i of S.list(g)) if (i.id !== 'main') { const p = S.getEditor(g, i.id)?.pos; if (i.id !== born && Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) taken.push(p); else fresh.push(i.id); }
    const free = (x, y) => taken.every(([bx, by]) => Math.abs(bx - x) >= 14 || Math.abs(by - y) >= 13);
    let low = fy + fh;
    const spots = fresh.map((id) => {
      let x, y = fy + 4, ok;
      for (;; y += 14) { for (x = fx + 4; !(ok = free(x, y)) && x + 24 <= fx + fw; x += 15); if (ok) break; }
      low = Math.max(low, y + 13);
      taken.push([x, y]);
      return [id, [x, y]];
    });
    if (low > fy + fh) S.setEditor(g, K, { size: [fw, low - fy] });
    for (const [id, pos] of spots) S.setEditor(g, id, { pos });
  };
  S.group = { load, live, tap, snap, press, act, mirror, classes, watch, fresh, place };
  S.busTap = tap; S.busSnap = snap; S.busLive = (g) => taps.has(g);
})();
