const { def, el, host, emit } = window.sota;

def(42, 'slider', ['in', 'value', 'min', 'max', 'cls'], ['change'], [], {
  make(n) {
    n.el = host(n).appendChild(el('input', 'slider ' + (n.v.cls || '')));
    n.el.type = 'range'; n.el.min = n.v.min ?? 0; n.el.max = n.v.max ?? 100; n.el.value = n.v.value ?? 0;
    n.el.onchange = () => emit(n, 0);
  },
  set(n, s) { if (s === 'value') n.el.value = n.v.value ?? 0; } });
window.sota.kit('slider');
