const rewrite = (text, from, to) => String(text || '').split('\n').map((line) => {
  const m = line.match(/^(\s*)(\S+)(.*)$/);
  if (!m) return line;
  const p = m[2];
  return p === from || p === from + '/' || p.startsWith(from + '/') ? m[1] + to + p.slice(from.length) + m[3] : line;
}).join('\n');
export function bindName(n, inp, { draw, up, join, leafName, emit }) {
  let done = false;
  const commit = (ok) => {
    if (done) return;
    done = true;
    const v = inp.value.trim().replace(/\s+/g, '_').replace(/\//g, '-');
    if (inp.dataset.edit === 'add') {
      const a = n.adding;
      n.adding = null;
      if (ok && v) {
        const p = join(a.dir, v), line = p + (a.folder ? '/' : '');
        if (!n.nodes.has(p)) { n.v.items = (String(n.v.items || '').replace(/\n+$/, '') + '\n' + line).replace(/^\n/, ''); n.el.value = p; emit(n, 3, line); }
      }
    } else {
      const from = n.renaming;
      n.renaming = null;
      if (ok && v && v !== leafName(from)) {
        const to = join(up(from), v);
        if (!n.nodes.has(to)) { n.v.items = rewrite(n.v.items, from, to); if (n.el.value === from) n.el.value = to; emit(n, 1, from + ' ' + to); }
      }
    }
    draw(n);
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(true); } else if (e.key === 'Escape') { e.preventDefault(); commit(false); } e.stopPropagation(); });
  inp.addEventListener('blur', () => setTimeout(() => inp.isConnected && commit(true)));
  inp.addEventListener('click', (e) => e.stopPropagation());
}
export function drag(n, e, { draw, up, join, leafName, emit, el }, done) {
    const T = n.el;
    if (e.target.closest('.dl-tree__act') || e.target.closest('.dl-tree__rename')) return;
    const r = e.target.closest('.dl-tree__row');
    if (!r || r.dataset.p === undefined || r.dataset.p === '/') return;
    const id = r.dataset.p, sx = e.clientX, sy = e.clientY;
    let started = false, ghost = null;
    const inside = (a, b) => b === a || b.startsWith(a === '/' ? '/' : a + '/');
    const clearDrop = () => T.querySelectorAll('.dl-tree__row.is-drop').forEach((x) => x.classList.remove('is-drop'));
    const target = (ev) => { const u = document.elementFromPoint(ev.clientX, ev.clientY); return u && u.closest ? u.closest('.dl-tree__row') : null; };
    const mv = (ev) => {
      if (!started) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        started = true;
        try { T.setPointerCapture(ev.pointerId); } catch (x) {   }
        ghost = document.body.appendChild(el('div', 'dl-tree__ghost', leafName(id)));
      }
      ghost.style.left = ev.clientX + 10 + 'px';
      ghost.style.top = ev.clientY + 8 + 'px';
      clearDrop();
      const tr = target(ev);
      if (tr && tr.dataset.p !== undefined && !inside(id, tr.dataset.p)) tr.classList.add('is-drop');
    };
    const end = (ev) => {
      document.removeEventListener('pointermove', mv);
      document.removeEventListener('pointerup', end);
      document.removeEventListener('pointercancel', end);
      ghost?.remove();
      clearDrop();
      if (!started || ev.type !== 'pointerup') return;
      done();
      const tr = target(ev), tp = tr && T.contains(tr) ? tr.dataset.p : null, tx = tp !== null && tp !== undefined ? n.nodes.get(tp) : null;
      if (tp && inside(id, tp)) return;
      const dir = tx ? tx.dir ? tx.p : up(tx.p) : null, to = join(dir, leafName(id));
      if (to === id || n.nodes.has(to)) return;
      n.v.items = rewrite(n.v.items, id, to);
      if (dir !== null) n.shut.delete(dir);
      if (T.value === id || T.value.startsWith(id + '/')) T.value = to + T.value.slice(id.length);
      draw(n);
      emit(n, 2, id + ' ' + to);
    };
    document.addEventListener('pointermove', mv);
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  }
