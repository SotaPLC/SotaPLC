{
  const MAX = 600;
  const NS = 'http://www.w3.org/2000/svg';
  const DATA = new WeakMap();
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const text = (v) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'boolean' ? (v ? 'так' : 'ні')
    : typeof v === 'number' ? String(Math.round(v * 100) / 100 || 0) : String(v));
  const num = (v) => (typeof v === 'boolean' ? +v : typeof v === 'number' ? (Number.isFinite(v) ? v : null)
    : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : null);
  const given = (x) => x !== '' && x !== null && x !== undefined && Number.isFinite(+x);
  const niceTop = (m) => { const p = 10 ** Math.floor(Math.log10(m)), f = m / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
  const spanOf = (a) => { const s = +a?.span; return Number.isFinite(s) && s >= 5 && s <= 3600 ? s * 1000 : 60000; };
  const r2 = (x) => +x.toFixed(2);

  const draw = (ctx) => {
    const e = ctx.dom, st = e && DATA.get(e);
    if (!st) return;
    const a = ctx.args || {}, span = spanOf(a), now = Date.now(), from = now - span, pts = st.pts;
    while (pts.length > 1 && pts[1].t <= from) pts.shift();
    if (pts.length && pts[0].end) pts.shift();
    const vals = pts.filter((p) => !p.end).map((p) => p.v);
    let top = null, bot = null;
    if (vals.length) {
      const fixed = given(a.max) && given(a.min) && +a.max <= +a.min ? {} : a;
      const hi = Math.max(...vals), lo = Math.min(...vals);
      bot = given(fixed.min) ? +fixed.min : lo < 0 ? -niceTop(-lo) : 0;
      top = given(fixed.max) ? +fixed.max : hi > 0 ? niceTop(hi) : 0;
      if (top <= bot) top = bot + 1;
    }
    const y = (v) => r2(100 - 100 * Math.max(0, Math.min(1, (v - bot) / (top - bot))));
    const x = (t) => r2(100 * (Math.max(t, from) - from) / span);
    let d = '', open = false;
    for (const p of pts) {
      if (p.end) { if (open) d += `H${x(p.t)}`; open = false; continue; }
      d += open ? `H${x(p.t)}V${y(p.v)}` : `M${x(p.t)} ${y(p.v)}`;
      open = true;
    }
    if (open) d += 'H100';
    e.querySelector('path').setAttribute('d', d);
    e.querySelector('b').textContent = text(st.last);
    e.querySelector('.hi').textContent = top === null ? '' : text(top);
    e.querySelector('.lo').textContent = bot === null ? '' : text(bot);
  };
  const tick = (ctx) => {
    const e = ctx.dom, st = e && DATA.get(e);
    if (!st) return;
    if (!e.isConnected) { if (++st.idle > 5) { clearInterval(st.timer); st.timer = 0; } return; }
    st.idle = 0;
    draw(ctx);
  };
  const run = (ctx, st) => { if (!st.timer) { st.idle = 0; st.timer = setInterval(() => tick(ctx), 1000); } };
  const put = (ctx, raw) => {
    const e = ctx.dom, st = e && DATA.get(e), v = num(raw);
    if (!st || v === null) return;
    st.pts.push({ t: Date.now(), v });
    if (st.pts.length > MAX) st.pts.splice(0, st.pts.length - MAX);
    st.last = typeof raw === 'boolean' ? raw : v;
    ctx.state.value = st.last;
    delete e.dataset.state;
    e.title = '';
    run(ctx, st);
    draw(ctx);
  };
  root.canvaschart = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom;
      if (!e) {
        e = ctx.dom = document.createElement('div');
        e.className = 'sota-dbg sota-dbg-chart';
        const svg = document.createElementNS(NS, 'svg'), now = document.createElement('span'), hi = document.createElement('span'), lo = document.createElement('span');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.append(document.createElementNS(NS, 'path'));
        now.className = 'now'; hi.className = 'hi'; lo.className = 'lo';
        now.append(document.createElement('b'), document.createElement('i'));
        e.append(svg, now, hi, lo);
        DATA.set(e, { pts: [], last: undefined, timer: 0, idle: 0 });
      }
      e.querySelector('i').textContent = String(a.unit ?? '');
      const p = holder(a.main_id);
      if (p) { p.style.pointerEvents = 'none'; if (e.parentNode !== p) p.appendChild(e); }
      const st = DATA.get(e);
      if (st.pts.length) run(ctx, st);
      draw(ctx);
    },
    update(ctx) { root.canvaschart.insert(ctx); },
    set(ctx, data) { put(ctx, data?.value); },
    value(ctx, data) { put(ctx, data?.value); },
    clear(ctx) {
      const e = ctx.dom, st = e && DATA.get(e);
      if (!st) return;
      st.pts.length = 0; st.last = undefined; ctx.state.value = undefined;
      draw(ctx);
    },
    stale(ctx, data) {
      const e = ctx.dom, st = e && DATA.get(e);
      if (!st) return;
      e.dataset.state = 'old';
      e.title = String(data?.why ?? '');
      if (st.pts.length && !st.pts.at(-1).end) st.pts.push({ t: Date.now(), end: true });
      draw(ctx);
    },
  };
}
