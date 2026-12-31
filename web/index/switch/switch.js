const { def, el, host, emit, yes, t } = window.sota;

const wrap = (n) => el('label', 'swl' + (/(^| )hide( |$)/.test(n.v.cls || '') ? ' hide' : ''));
def(43, 'switch', ['in', 'value', 'cls', 'text'], ['change'], [], {
  make(n) {
    n.box = el('input', 'switch ' + (n.v.cls || '')); n.box.type = 'checkbox'; n.box.checked = yes(n.v.value); n.box.onchange = () => emit(n, 0);
    if (n.v.text) { n.el = wrap(n); n.el.append(n.box, el('span', '', t(n.v.text))); n.val = n.box; } else n.el = n.box;
    host(n).appendChild(n.el);
  },
  set(n, s) {
    if (s === 'value') n.box.checked = yes(n.v.value);
    if (s !== 'text') return;
    if (n.v.text && n.el !== n.box) { n.el.lastChild.textContent = t(n.v.text); return; }
    const old = n.el;
    if (n.v.text) { n.el = wrap(n); old.replaceWith(n.el); n.el.append(n.box, el('span', '', t(n.v.text))); n.val = n.box; }
    else { n.el = n.box; old.replaceWith(n.box); delete n.val; }
    if (old !== n.box) { n.el.id = old.id; n.el.dataset.plc = old.dataset.plc; }
    else { n.el.id = old.id; n.el.dataset.plc = old.dataset.plc; old.removeAttribute('id'); delete old.dataset.plc; }
  } });
window.sota.kit('switch');
