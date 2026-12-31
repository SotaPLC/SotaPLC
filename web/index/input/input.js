const { def, el, t, host, emit } = window.sota;
const RULE = { name: /^[a-z0-9_][a-z0-9_-]{0,15}$/, pass: /^.{6,}$/, url: /^https?:\/\/\S+$/ };
const fit = (n) => { if (!n.v.form || !n.el) return; n.el.dataset.form = n.v.form; n.el.dataset.fit = !RULE[n.v.rule] || RULE[n.v.rule].test(n.el.value) ? 1 : 0; dispatchEvent(new Event('sota:form')); };

def(26, 'input', ['in', 'hint', 'type', 'value', 'cls' , 'rule', 'form' ], ['enter'], ['focus'], {
  make(n) {
    n.el = host(n).appendChild(el(n.v.type === 3 ? 'textarea' : 'input', 'inp ' + (n.v.cls || '')));
    const pass = n.v.type === 1 && !window.sota.design;
    n.el.placeholder = t(n.v.hint); if (n.v.type !== 3) n.el.type = pass ? 'password' : n.v.type === 2 ? 'number' : 'text'; else n.el.rows = 7;
    if (n.v.type === 1 && !pass) { n.el.autocomplete = 'off'; n.el.style.webkitTextSecurity = 'disc'; }
     if (n.v.rule === 'name') { n.el.autocapitalize = 'none'; n.el.spellcheck = false; }
     n.el.value = n.v.value ?? '';
    n.el.oninput = () => {  if (n.v.rule === 'name' || n.v.rule === 'url') {
        const q = n.el.value.trim(), w = n.v.rule === 'name' ? q.toLowerCase() : q, at = n.el.selectionStart;
        if (w !== n.el.value) { n.el.value = w; n.el.setSelectionRange(at, at); }
      }
       n.v.value = n.el.value;  fit(n);  };
    fit(n);
    n.el.onkeydown = (e) => { if (e.key === 'Enter' && n.v.type !== 3) emit(n, 0); };
  },
  set(n, s) {
    if (s !== 'value') return;
    const v = n.v.value ?? '', e = n.el, num = e.type === 'number';
    if (num ? (e.value === '' ? v === 0 && document.activeElement === e : +e.value === +v && v !== '') : e.value === String(v)) return;
    e.value = v;
    fit(n);
  },
  call(n) { n.el.focus(); } });
window.sota.kit('input');
