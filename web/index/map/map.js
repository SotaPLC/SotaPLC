const { def, t, emit } = window.sota;

def(39, 'map', ['value', 'map'], ['change'], [], {
  make() {},
  set(n, s) {
    if (s !== 'value') return;
    const m = Object.fromEntries(String(n.v.map || '').split(';').filter(Boolean).map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));
    const key = String(n.v.value ?? ''), to = key in m ? m[key] : m['*'] ?? '';
    n.say?.('text', to === '$' ? key : t(to));
    emit(n, 0);
  } });
window.sota.kit('map');
