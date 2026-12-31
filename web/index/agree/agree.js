const { def, el, t, host, emit, yes, LANG } = window.sota;
LANG.uk.agree_need = 'Спершу прийміть умови'; LANG.en.agree_need = 'Accept the terms first';
document.head.append(el('style', '', '.sota-grid-cell:has(>.agree.hide:only-child){pointer-events:none}.sota-grid-cell>.agree{flex:none}'
  + '.agree>input{appearance:none;flex:none;display:grid;place-items:center;width:18px;height:18px;margin:0;border:1px solid var(--border-2);border-radius:4px;cursor:pointer}'
  + `.agree>input::before{content:"";width:12px;height:12px;-webkit-mask:var(--tick);mask:var(--tick);--tick:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 8.5l3.6 3.6 7.4-8'/%3E%3C/svg%3E")}`
  + '.agree>input:checked{border-color:var(--accent)}.agree>input:checked::before{background:var(--accent)}.agree.miss,.agree.miss>input{color:var(--danger);border-color:var(--danger)}.agree>input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}'));
const miss = (n, on) => {
  clearTimeout(n.red); n.el.classList.toggle('miss', on); n.box.ariaInvalid = String(on); n.box.ariaDescription = on ? t('@agree_need') : null;
  if (on) n.red = setTimeout(() => n.el.classList.remove('miss'), 2000);
};
const needs = (n) => n.v.need === undefined || yes(n.v.need);
const see = (n) => {
  const hid = !window.sota.design && !(needs(n) && n.v.text), held = needs(n) && !n.box.checked;
  n.el.classList.toggle('hide', hid);
  if (hid === ('grow' in n.el.dataset)) { n.el.toggleAttribute('data-grow', !hid); requestAnimationFrame(() => n.el.dispatchEvent(new Event('sota:size', { bubbles: true }))); }
  if (held !== n.held) { n.held = held; queueMicrotask(() => emit(n, n.held ? 2 : 3)); }
};
const say = (n) => {
  const s = t(n.v.text || ''), out = [];
  let at = 0;
  for (const m of s.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)) {
    out.push(s.slice(at, m.index), Object.assign(el('a', '', m[1]), { href: m[2], target: '_blank', rel: 'noopener' }));
    at = m.index + m[0].length;
  }
  n.el.lastChild.replaceChildren(...out, s.slice(at));
};

def(210, 'agree', ['in', 'text', 'need', 'value'], ['yes', 'no', 'held', 'free'], ['pass'], {
  make(n) {
    n.box = n.val = el('input'); n.box.type = 'checkbox'; n.box.checked = yes(n.v.value);
    n.box.onchange = () => { n.v.value = n.box.checked; miss(n, false); see(n); };
    n.el = host(n).appendChild(el('label', 'swl agree')); n.el.append(n.box, el('span'));
    say(n); see(n);
  },
  set(n, s) {
    if (s === 'value') n.box.checked = yes(n.v.value);
    if (s === 'text') say(n);
    see(n);
  },
  call(n) {
    if (!needs(n) || n.box.checked) return emit(n, 0);
    miss(n, true); n.box.focus(); emit(n, 1);
  } });
window.sota.kit('agree');
