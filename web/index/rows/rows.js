const { def, el, host, emit } = window.sota;
const PAUSE = 600;
const ADD = '<svg width="14" height="14" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const DEL = '<svg width="14" height="14" viewBox="0 0 16 16"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const list = (s) => String(s ?? '').split('|').map((x) => x.trim());
const parse = (text, w) => String(text ?? '').split('\n').map((l) => l.replace(/\r$/, '')).filter((l) => l.trim()).map((l) => { const c = l.split('\t'); while (c.length < w) c.push(''); return c.slice(0, w); });
const tsvOf = (rows) => rows.filter((r) => r.some((c) => c.trim())).map((r) => r.map((c) => c.replace(/[\t\n]/g, ' ').trim()).join('\t')).join('\n');

const picks = (text) => String(text ?? '').split('\n').filter((l) => l.trim()).map((l) => { const [v, label, flag] = l.split('\t'); return { v, label: label || v, off: flag === '-' }; });

def(65, 'rows', ['in', 'data', 'cols', 'hint', 'cls', 'value', 'pick'], ['change'], ['set', 'clear'], {
  make(n) {
    n.el = host(n).appendChild(el('div', 'rows ' + (n.v.cls || '')));
    n.el.value = '';
    n.sel = -1;
    n.el.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'add') this.add(n);
      else if (act === 'del') this.del(n);
    });
    n.el.addEventListener('focusin', (e) => { const r = e.target.closest('.rows-row'); if (r) this.pick(n, +r.dataset.i); });
    n.el.addEventListener('input', (e) => {
      const c = e.target.closest('[data-c]'), r = c?.closest('.rows-row');
      if (!c || !r) return;
      e.stopPropagation();
      n.rows[+r.dataset.i][+c.dataset.c] = c.value;
      this.said(n);
    });
    n.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('input[data-c]')) { e.preventDefault(); this.add(n); } });
    this.load(n, n.v.data);
  },
  width(n) { return Math.max(1, list(n.v.cols || 'Значення').length); },
  load(n, text) {
    clearTimeout(n.wait);
    n.sent = null;
    n.rows = parse(text, this.width(n));
    n.sel = n.rows.length ? Math.min(Math.max(n.sel, 0), n.rows.length - 1) : -1;
    n.el.value = tsvOf(n.rows);
    this.draw(n);
  },
  draw(n) {
    const cols = list(n.v.cols || 'Значення'), hint = list(n.v.hint || ''), w = cols.length, pick = picks(n.v.pick);
    n.el.style.setProperty('--rows-cols', w);
    n.el.textContent = '';
    const bar = n.el.appendChild(el('div', 'rows-bar'));
    for (const [act, ico, title] of [['add', ADD, 'Додати рядок'], ['del', DEL, 'Видалити вибраний рядок']]) { const b = bar.appendChild(el('button', 'rows-btn')); b.type = 'button'; b.dataset.act = act; b.title = title; b.innerHTML = ico + '<span></span>'; b.lastChild.textContent = act === 'add' ? 'Додати' : 'Видалити'; }
    const head = n.el.appendChild(el('div', 'rows-head'));
    for (const c of cols) head.appendChild(el('span', '', c));
    const body = n.el.appendChild(el('div', 'rows-body'));
    n.rows.forEach((r, i) => {
      const row = body.appendChild(el('div', 'rows-row' + (i === n.sel ? ' sel' : '')));
      row.dataset.i = i;
      for (let c = 0; c < w; c++) {
        if (!c && pick.length) {
          const sel = row.appendChild(el('select', 'rows-cell rows-pick')), cur = r[0] ?? '';
          sel.dataset.c = 0;
          for (const o of [{ v: '', label: '— оберіть —' }, ...pick, ...(cur && !pick.some((x) => x.v === cur) ? [{ v: cur, label: cur }] : [])]) {
            const op = sel.appendChild(el('option', '', o.label)); op.value = o.v; op.disabled = !!o.off && o.v !== cur || (o.v !== cur && o.v !== '' && n.rows.some((x) => x[0] === o.v));
          }
          sel.value = cur;
          continue;
        }
        const inp = row.appendChild(el('input', 'rows-cell')); inp.dataset.c = c; inp.value = r[c] ?? ''; inp.placeholder = hint[c] || ''; inp.spellcheck = false;
      }
    });
    if (!n.rows.length) body.appendChild(el('div', 'rows-none', 'Рядків немає — «Додати»'));
  },
  pick(n, i) {
    if (i === n.sel) return;
    n.sel = i;
    for (const r of n.el.querySelectorAll('.rows-row')) r.classList.toggle('sel', +r.dataset.i === i);
  },
  add(n) {
    const at = n.sel >= 0 ? n.sel + 1 : n.rows.length;
    n.rows.splice(at, 0, Array(this.width(n)).fill(''));
    n.sel = at;
    this.draw(n);
    n.el.querySelector(`.rows-row[data-i="${at}"] [data-c]`)?.focus();
  },
  del(n) {
    if (!n.rows.length) return;
    const at = n.sel >= 0 && n.sel < n.rows.length ? n.sel : n.rows.length - 1;
    n.rows.splice(at, 1);
    n.sel = n.rows.length ? Math.min(at, n.rows.length - 1) : -1;
    this.draw(n);
    this.said(n);
  },
  said(n) {
    const v = tsvOf(n.rows);
    if (v === n.el.value) return;
    n.el.value = v;
    n.el.dispatchEvent(new Event('input'));
    clearTimeout(n.wait);
    n.wait = setTimeout(() => emit(n, 0, n.sent = n.el.value), PAUSE);
  },
  set(n, s) {
    const d = String(n.v.data ?? '');
    if (s === 'data' && d !== n.el.value && d !== n.sent) this.load(n, d);
    else if (s === 'cols' || s === 'hint' || s === 'pick') this.load(n, n.el.value);
    else if (s === 'cls') n.el.className = 'rows ' + (n.v.cls || '');
  },
  call(n, p, data) {
    if (p === 0) { n.v.data = data ?? ''; this.load(n, n.v.data); }
    else if (p === 1) { n.v.data = ''; this.load(n, ''); }
  } });
window.sota.kit('rows');
