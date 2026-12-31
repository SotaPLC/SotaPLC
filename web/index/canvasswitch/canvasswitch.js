{
  const BAD = 1200;
  const DATA = new WeakMap();
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const isOn = (e) => e.getAttribute('aria-checked') === 'true';
  const put = (ctx, on) => { ctx.dom.setAttribute('aria-checked', String(!!on)); ctx.state.checked = !!on; };
  const flip = (ctx) => {
    const e = ctx.dom, on = !isOn(e);
    e.title = '';
    delete e.dataset.state;
    put(ctx, on);
    ctx.fire('change', { value: on });
    ctx.fire(on ? 'on' : 'off');
  };
  root.canvasswitch = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom;
      if (!e) {
        e = ctx.dom = document.createElement('button');
        e.type = 'button';
        e.className = 'sota-dbg sota-dbg-switch';
        e.setAttribute('role', 'switch');
        e.appendChild(document.createElement('i'));
        for (const ev of ['mousedown', 'pointerdown', 'dblclick', 'keydown', 'keyup']) e.addEventListener(ev, (x) => x.stopPropagation());
        e.addEventListener('click', (x) => { x.stopPropagation(); flip(ctx); });
        DATA.set(e, { sure: false, opt: undefined, fresh: true });
      }
      const st = DATA.get(e);
      if (st.fresh || a.checked !== st.opt) { put(ctx, a.checked === true); st.opt = a.checked; st.fresh = false; st.sure = a.checked === true; }
      const p = holder(a.main_id);
      if (p && e.parentNode !== p) p.appendChild(e);
    },
    update(ctx) { root.canvasswitch.insert(ctx); },
    set(ctx, data) {
      const e = ctx.dom, v = data && data !== ctx.args ? data.value : undefined;
      if (!e || (typeof v !== 'boolean' && !(typeof v === 'number' && Number.isFinite(v)))) return;
      put(ctx, DATA.get(e).sure = typeof v === 'boolean' ? v : v !== 0);
    },
    done(ctx, data) {
      const e = ctx.dom, st = e && DATA.get(e), d = data && data !== ctx.args ? data : {};
      if (!st) return;
      if (d.event === 'on') st.sure = true; else if (d.event === 'off') st.sure = false; else if (d.event === 'change' && typeof d.value === 'boolean') st.sure = d.value;
    },
    fail(ctx, data) {
      const e = ctx.dom, st = e && DATA.get(e);
      if (!st) return;
      if (isOn(e) !== st.sure) put(ctx, st.sure);
      e.title = String(data?.why ?? '');
      e.dataset.state = 'bad';
      clearTimeout(e.__t);
      e.__t = setTimeout(() => { delete e.dataset.state; }, BAD);
    },
  };
}
