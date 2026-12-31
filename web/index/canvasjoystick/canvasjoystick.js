{
  const BAD = 1200, KNOB = 16;
  const DATA = new WeakMap();
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const rateOf = (a) => { const r = +a?.rate; return Number.isFinite(r) && r >= 20 && r <= 1000 ? r : 100; };
  const send = (ctx) => {
    const st = DATA.get(ctx.dom);
    clearTimeout(st.timer); st.timer = 0;
    if (st.x === st.sx && st.y === st.sy) return;
    st.at = Date.now();
    if (st.x !== st.sx) { st.sx = st.x; ctx.fire('x', { value: st.x }); }
    if (st.y !== st.sy) { st.sy = st.y; ctx.fire('y', { value: st.y }); }
  };
  const aim = (ctx, ev) => {
    const e = ctx.dom, st = DATA.get(e), r = e.getBoundingClientRect(), k = r.width / (e.offsetWidth || r.width || 1);
    const reach = Math.max(1, (r.width - KNOB * k) / 2);
    let dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
    const far = Math.hypot(dx, dy);
    if (far > reach) { dx *= reach / far; dy *= reach / far; }
    e.querySelector('i').style.transform = `translate(${Math.round(dx / k)}px, ${Math.round(dy / k)}px)`;
    st.x = Math.round(dx / reach * 100) || 0; st.y = Math.round(-dy / reach * 100) || 0;
    ctx.state.x = st.x; ctx.state.y = st.y;
    if (st.timer) return;
    const wait = rateOf(ctx.args) - (Date.now() - st.at);
    if (wait <= 0) send(ctx); else st.timer = setTimeout(() => send(ctx), wait);
  };
  const drop = (ctx) => {
    const e = ctx.dom, st = DATA.get(e);
    if (!st.held) return;
    st.held = false;
    delete e.dataset.held;
    e.querySelector('i').style.transform = '';
    st.x = st.y = 0; ctx.state.x = ctx.state.y = 0;
    send(ctx);
  };
  root.canvasjoystick = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom;
      if (!e) {
        e = ctx.dom = document.createElement('div');
        e.className = 'sota-dbg sota-dbg-joy';
        e.dataset.drag = 'own';
        e.appendChild(document.createElement('i'));
        DATA.set(e, { held: false, x: 0, y: 0, sx: 0, sy: 0, at: 0, timer: 0 });
        for (const ev of ['mousedown', 'dblclick', 'click']) e.addEventListener(ev, (x) => x.stopPropagation());
        e.addEventListener('pointerdown', (x) => {
          x.stopPropagation();
          if (x.button) return;
          x.preventDefault();
          try { e.setPointerCapture(x.pointerId); } catch {   }
          DATA.get(e).held = true;
          e.dataset.held = '';
          e.title = '';
          aim(ctx, x);
        });
        e.addEventListener('pointermove', (x) => { if (DATA.get(e).held) aim(ctx, x); });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(ev, () => drop(ctx));
      }
      const p = holder(a.main_id);
      if (p && e.parentNode !== p) p.appendChild(e);
    },
    update(ctx) { root.canvasjoystick.insert(ctx); },
    fail(ctx, data) {
      const e = ctx.dom;
      if (!e) return;
      e.title = String(data?.why ?? '');
      e.dataset.state = 'bad';
      clearTimeout(e.__t);
      e.__t = setTimeout(() => { delete e.dataset.state; }, BAD);
    },
  };
}
