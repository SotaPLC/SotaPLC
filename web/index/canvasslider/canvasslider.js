{
  const RATE = 100, BAD = 1200;
  const DATA = new WeakMap();
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const num = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? v : null) : typeof v === 'string' && v.trim() !== '' && Number.isFinite(+v) ? +v : null);
  const limits = (a) => {
    let lo = num(a.min), hi = num(a.max), st = num(a.step);
    if (lo === null || hi === null || lo >= hi) { lo = 0; hi = 100; }
    if (st === null || st <= 0) st = 1;
    return [lo, hi, st];
  };
  const show = (ctx) => { const e = ctx.dom, v = +e.querySelector('input').value; e.querySelector('b').textContent = String(v); ctx.state.value = v; return v; };
  const send = (ctx) => {
    const e = ctx.dom, st = DATA.get(e), v = show(ctx);
    clearTimeout(st.timer); st.timer = 0;
    if (v === st.sent) return;
    st.sent = v; st.at = Date.now();
    ctx.fire('change', { value: v });
  };
  const moved = (ctx) => {
    const st = DATA.get(ctx.dom);
    show(ctx);
    if (st.timer) return;
    const wait = RATE - (Date.now() - st.at);
    if (wait <= 0) send(ctx); else st.timer = setTimeout(() => send(ctx), wait);
  };
  const place = (ctx, raw) => {
    const e = ctx.dom, v = num(raw);
    if (!e || v === null) return;
    e.querySelector('input').value = String(v);
    const st = DATA.get(e);
    clearTimeout(st.timer); st.timer = 0;
    st.sent = null;
    show(ctx);
  };
  root.canvasslider = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom;
      if (!e) {
        e = ctx.dom = document.createElement('div');
        e.className = 'sota-dbg sota-dbg-slider';
        const r = document.createElement('input');
        r.type = 'range';
        e.append(r, document.createElement('b'));
        for (const ev of ['mousedown', 'pointerdown', 'dblclick', 'click', 'keydown', 'keyup']) e.addEventListener(ev, (x) => x.stopPropagation());
        r.addEventListener('input', () => moved(ctx));
        r.addEventListener('change', () => send(ctx));
        DATA.set(e, { sent: null, at: 0, timer: 0, opt: undefined, fresh: true });
      }
      const st = DATA.get(e), r = e.querySelector('input'), [lo, hi, step] = limits(a);
      r.min = String(lo); r.max = String(hi); r.step = String(step);
      if (st.fresh || a.value !== st.opt) {
        const v = num(a.value);
        r.value = String(v === null ? lo : v);
        st.opt = a.value; st.fresh = false;
      }
      show(ctx);
      const p = holder(a.main_id);
      if (p && e.parentNode !== p) p.appendChild(e);
    },
    update(ctx) { root.canvasslider.insert(ctx); },
    set(ctx, data) { if (data && data !== ctx.args) place(ctx, data.value); },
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
