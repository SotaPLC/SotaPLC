const { def, el, host } = window.sota;

def(24, 'box', ['in', 'cls'], [], [], { make(n) { n.el = host(n).appendChild(el('div', n.v.cls)); } });
window.sota.kit('box');
