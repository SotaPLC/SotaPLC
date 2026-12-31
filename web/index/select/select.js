const { def, el, t, host, emit } = window.sota;

def(28, 'select', ['in', 'options', 'store', 'cls', 'value'], ['change'], [], {
  make(n) {
    n.el = host(n).appendChild(el('select', n.v.cls));
    this.set(n, 'options');
    if (n.v.store) { try { n.el.value = localStorage.getItem(n.v.store) || n.el.value; } catch (e) {   } }
    n.el.onchange = () => {
      if (n.v.store) { try { localStorage.setItem(n.v.store, n.el.value); } catch (e) {   } if (n.v.store === 'lang') location.reload(); }
      emit(n, 0);
    };
  },
  set(n, s) {
    if (s === 'value') return void (n.el.value = n.v.value ?? '');
    if (s !== 'options') return;
    const was = n.el.options.length ? n.el.value : '', first = !n.built;
    n.built = 1;
    n.el.textContent = '';
    const src = String(n.v.options || ''), rows = /[\n\t]/.test(src);
    for (const o of src.split(rows ? '\n' : ';')) if (o) { const [k, ...r] = o.split(rows ? '\t' : '='); n.el.appendChild(el('option', '', t((rows ? r[0] : r.join('=')) || k))).value = k; }
    const keep = [was, String(n.v.value ?? '')].find((v) => v && [...n.el.options].some((x) => x.value === v));
    if (keep) n.el.value = keep;
    else if (!first) n.el.selectedIndex = -1;
  } });
window.sota.kit('select');
