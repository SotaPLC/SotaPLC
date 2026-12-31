const { def, el, t, host, yes } = window.sota;

def(44, 'lamp', ['in', 'value', 'text', 'cls'], [], ['on', 'off', 'set'], {
  make(n) { n.el = host(n).appendChild(el('div', 'lamp ' + (n.v.cls || ''))); n.el.appendChild(el('i')); n.el.appendChild(el('span', '', t(n.v.text))); this.set(n, 'value'); },
  set(n, s) { if (s === 'value') n.el.classList.toggle('on', yes(n.v.value)); else if (s === 'text') n.el.lastChild.textContent = t(n.v.text); },
  call(n, p, arg) { n.v.value = p === 0 ? true : p === 1 ? false : yes(arg); this.set(n, 'value'); } });
window.sota.kit('lamp');
