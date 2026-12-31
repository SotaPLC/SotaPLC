{
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const text = (v) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'boolean' ? (v ? 'так' : 'ні')
    : typeof v === 'number' ? String(Math.round(v * 100) / 100 || 0) : String(v));
  const show = (ctx, v) => {
    const e = ctx.dom;
    ctx.state.value = v;
    if (!e) return;
    const t = text(v);
    e.querySelector('b').textContent = t;
    delete e.dataset.state;
    e.title = typeof v === 'string' ? t : '';
  };
  root.monitor = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom;
      if (!e) {
        e = ctx.dom = document.createElement('div');
        e.className = 'sota-dbg sota-dbg-monitor';
        e.append(document.createElement('b'), document.createElement('i'));
        e.querySelector('b').textContent = text(ctx.state.value);
      }
      e.querySelector('i').textContent = String(a.unit ?? '');
      const p = holder(a.main_id);
      if (p) { p.style.pointerEvents = 'none'; if (e.parentNode !== p) p.appendChild(e); }
    },
    update(ctx) { root.monitor.insert(ctx); },
    set(ctx, data) { show(ctx, data?.value); },
    value(ctx, data) { show(ctx, data?.value); },
    stale(ctx, data) { const e = ctx.dom; if (!e) return; e.dataset.state = 'old'; e.title = String(data?.why ?? ''); },
  };
}
