{
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const put = (ctx, on) => {
    ctx.state.on = !!on;
    const e = ctx.dom;
    if (!e) return;
    e.setAttribute('aria-checked', String(!!on));
    delete e.dataset.state; e.title = '';
  };
  root.canvaslamp = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom;
      if (!e) {
        e = ctx.dom = document.createElement('div');
        e.className = 'sota-dbg sota-dbg-lamp';
        e.setAttribute('role', 'img');
        e.appendChild(document.createElement('i'));
        put(ctx, ctx.state.on);
      }
      const p = holder(a.main_id);
      if (p) { p.style.pointerEvents = 'none'; if (e.parentNode !== p) p.appendChild(e); }
    },
    update(ctx) { root.canvaslamp.insert(ctx); },
    on(ctx) { put(ctx, true); },
    off(ctx) { put(ctx, false); },
    toggle(ctx) { put(ctx, !ctx.state.on); },
    set(ctx, data) {
      const v = data && data !== ctx.args ? data.value : undefined;
      if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) put(ctx, v !== false && v !== 0);
    },
    stale(ctx, data) { const e = ctx.dom; if (!e) return; e.dataset.state = 'old'; e.title = String(data?.why ?? ''); },
  };
}
