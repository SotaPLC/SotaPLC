const { def, el, t, host } = window.sota;
document.head.append(el('style', '', '.sota-grid-cell:has(>.rights){overflow:visible;justify-content:flex-end}.sota-grid-cell>.rights{flex:none;margin-left:16px;padding-bottom:4px;font-size:12px;line-height:14px;white-space:nowrap;color:var(--text-2)}'
  + '.rights a{color:var(--accent-2);text-decoration:none}.rights a:hover{text-decoration:underline}.rights a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}@media(max-width:389px){.sota-grid-cell>.rights{font-size:11px}}'));
const links = (e) => {
  const s = e.textContent, out = [];
  let at = 0;
  for (const m of s.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)) {
    out.push(s.slice(at, m.index), Object.assign(el('a', '', m[1]), { href: m[2], target: '_blank', rel: 'noopener' }));
    at = m.index + m[0].length;
  }
  if (at) e.replaceChildren(...out, s.slice(at));
};
def(25, 'label', ['in', 'text', 'cls'], [], [], {
  make(n) { n.el = host(n).appendChild(el('div', n.v.cls, t(n.v.text)));  links(n.el);  },
  set(n, s) { if (s === 'text')  { n.el.textContent = t(n.v.text);  links(n.el); }  } });
window.sota.kit('label');
