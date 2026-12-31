{
  const SENT = 150, BAD = 1200;
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const mark = (e, state, ms, why = '') => { e.dataset.state = state; e.title = why; clearTimeout(e.__t); e.__t = setTimeout(() => { if (e.dataset.state === state) delete e.dataset.state; }, ms); };
  const number = (t) => { const s = t.trim().replace(',', '.'); return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : null; };
  const send = (ctx) => {
    const e = ctx.dom, numeric = ctx.args?.numeric === true;
    const v = numeric ? number(e.value) : e.value;
    if (v === null) return mark(e, 'bad', BAD, 'не число');
    ctx.state.value = v;
    mark(e, 'sent', SENT);
    ctx.fire('send', { value: v });
  };
  root.canvasinput = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom;
      if (!e) {
        e = ctx.dom = document.createElement('input');
        e.type = 'text';
        e.className = 'sota-dbg sota-dbg-input';
        e.autocomplete = 'off';
        e.spellcheck = false;
        for (const ev of ['mousedown', 'pointerdown', 'click', 'dblclick', 'keyup', 'keypress']) e.addEventListener(ev, (x) => x.stopPropagation());
        e.addEventListener('keydown', (x) => {
          x.stopPropagation();
          if (x.key === 'Enter') { x.preventDefault(); send(ctx); } else if (x.key === 'Escape') e.blur();
        });
      }
      const numeric = a.numeric === true;
      e.placeholder = String(a.placeholder ?? '') || (numeric ? 'число…' : 'текст…');
      e.inputMode = numeric ? 'decimal' : 'text';
      const p = holder(a.main_id);
      if (p && e.parentNode !== p) p.appendChild(e);
    },
    update(ctx) { root.canvasinput.insert(ctx); },
    fail(ctx, data) { const e = ctx.dom; if (e) mark(e, 'bad', BAD, String(data?.why ?? '')); },
  };
}
