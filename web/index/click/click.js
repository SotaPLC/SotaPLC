const { def, el, t, host, emit , yes  } = window.sota;
const wait = (n) => { const f = n.v.form && document.querySelector(`[data-form~="${n.v.form}"][data-fit="0"]`); n.el.disabled = !!f; };
document.head.append(el('style', '', '.sota-grid-cell>.btn{padding:0 4px}.btn.btn:is([aria-disabled=true],:disabled){background:none;border-color:var(--border);color:var(--text-3);cursor:default}'));

def(27, 'click', ['in', 'text', 'cls' , 'off', 'form' ], ['press'], [], {  live: ['off'],
  make(n) { n.el = host(n).appendChild(el('button', n.v.cls || 'btn', t(n.v.text))); n.el.onclick = () => emit(n, 0);  this.set(n, 'off'); if (n.v.form) { const f = () => (n.el.isConnected ? wait(n) : removeEventListener('sota:form', f)); addEventListener('sota:form', f); queueMicrotask(f); }  },
  set(n, s) { if (s === 'text') n.el.textContent = t(n.v.text);  if (s === 'off') n.el.ariaDisabled = yes(n.v.off) ? 'true' : null;  } });
window.sota.kit('click');
