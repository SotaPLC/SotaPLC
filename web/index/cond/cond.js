const { def, emit } = window.sota;

def(36, 'cond', ['value'], ['yes', 'no'], [], { make() {}, set(n, s) { if (s === 'value') emit(n, n.v.value && n.v.value !== 'false' && n.v.value !== '0' ? 0 : 1); } });
window.sota.kit('cond');
