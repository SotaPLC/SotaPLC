{
  const SENT = 150, BAD = 1200;
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const mark = (b, state, ms) => { b.dataset.state = state; clearTimeout(b.__t); b.__t = setTimeout(() => { if (b.dataset.state === state) delete b.dataset.state; }, ms); };
  const press = (ctx) => { const b = ctx.dom; if (b) { b.title = ''; mark(b, 'sent', SENT); } ctx.fire('click'); };
  root.canvasbutton = {
    insert(ctx) {
      const a = ctx.args || {};
      let b = ctx.dom;
      if (!b) {
        b = ctx.dom = document.createElement('button');
        b.type = 'button';
        b.className = 'sota-dbg sota-dbg-button';
        for (const ev of ['mousedown', 'pointerdown', 'dblclick']) b.addEventListener(ev, (e) => e.stopPropagation());
        b.addEventListener('click', (e) => { e.stopPropagation(); press(ctx); });
      }
      b.textContent = String(a.label ?? '') || 'Пуск';
      const p = holder(a.main_id);
      if (p && b.parentNode !== p) p.appendChild(b);
    },
    update(ctx) { root.canvasbutton.insert(ctx); },
    fire(ctx) { press(ctx); },
    fail(ctx, data) { const b = ctx.dom; if (!b) return; b.title = String(data?.why ?? ''); mark(b, 'bad', BAD); },
  };
}
