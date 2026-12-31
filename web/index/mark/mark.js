const { def, el, host, MARK } = window.sota;

def(32, 'mark', ['in', 'cls', 'anim'], [], [], {
  make(n) {
    n.el = host(n).appendChild(el('div', `mark ${n.v.cls || ''}${n.v.anim ? ' anim' : ''}`));
    n.el.innerHTML = MARK;
  } });
window.sota.kit('mark');
