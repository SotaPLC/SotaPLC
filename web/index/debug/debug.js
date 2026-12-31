{
  const MARK = { call: '◂', event: '▸', var: '·' };
  const DATA = new WeakMap();
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const text = (v) => (typeof v === 'boolean' ? (v ? 'так' : 'ні') : typeof v === 'number' ? String(Math.round(v * 100) / 100 || 0) : String(v));
  const limitOf = (a) => { const n = +a?.limit; return Number.isFinite(n) && n >= 5 && n <= 200 ? Math.floor(n) : 20; };
  const span = (cls, t) => { const s = document.createElement('span'); s.className = cls; s.textContent = t; return s; };
  const rows = (e) => [...e.querySelectorAll('p:not(.none)')];
  const trim = (ctx) => {
    const e = ctx.dom, all = rows(e), over = all.length - limitOf(ctx.args);
    for (let i = 0; i < over; i++) all[i].remove();
    const none = e.querySelector('p.none');
    if (!rows(e).length) { if (!none) { const p = document.createElement('p'); p.className = 'none'; p.textContent = 'обміну ще не було'; e.appendChild(p); } } else none?.remove();
    e.scrollTop = e.scrollHeight;
  };
  root.debug = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom;
      if (!e) {
        e = ctx.dom = document.createElement('div');
        e.className = 'sota-dbg sota-dbg-bus';
        DATA.set(e, { last: '', n: 0 });
      }
      const p = holder(a.main_id);
      if (p) { p.style.pointerEvents = 'none'; if (e.parentNode !== p) p.appendChild(e); }
      trim(ctx);
    },
    update(ctx) { root.debug.insert(ctx); },
    log(ctx, data) {
      const e = ctx.dom, st = e && DATA.get(e);
      if (!st || !data || data === ctx.args) return;
      const who = data.who === undefined || data.who === null ? '' : String(data.who), point = data.point === undefined || data.point === null ? '' : String(data.point);
      if (!who || !point) return;
      const kind = Object.hasOwn(MARK, data.kind) ? data.kind : 'event';
      const has = data.value !== undefined && data.value !== null && data.value !== '', val = has ? text(data.value) : '';
      const key = [kind, who, point, val].join('\u0001');
      delete e.dataset.state;
      e.title = '';
      const lastRow = rows(e).at(-1);
      if (lastRow && key === st.last) {
        st.n++;
        let n = lastRow.querySelector('.n');
        if (!n) lastRow.append(' ', (n = span('n', '')));
        n.textContent = '×' + st.n;
      } else {
        st.last = key; st.n = 1;
        const p = document.createElement('p');
        p.dataset.kind = kind;
        p.append(span('who', who), ' ', span('mark', MARK[kind]), ' ', span('pt', point));
        if (kind === 'var') p.append(' ', span('mark', '='));
        if (has) p.append(' ', span('val', val));
        e.appendChild(p);
      }
      trim(ctx);
    },
    clear(ctx) {
      const e = ctx.dom, st = e && DATA.get(e);
      if (!st) return;
      for (const p of rows(e)) p.remove();
      st.last = ''; st.n = 0;
      trim(ctx);
    },
    stale(ctx, data) { const e = ctx.dom; if (!e) return; e.dataset.state = 'old'; e.title = String(data?.why ?? ''); },
  };
}
