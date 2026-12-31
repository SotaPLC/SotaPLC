const { def, el, t, host, emit } = window.sota;
const itemsOf = (s) => String(s || '').split(';').filter(Boolean).map((o) => { const [k, ...rest] = o.split('='); return { k: k.trim(), label: rest.join('=') || k }; });
const tabs = (n) => / tabs /.test(` ${n.v.cls || ''} `), grid = (n) => n.el.closest('.sota-grid-host');
const own = (n) => itemsOf(n.v.items).map((x) => ({ k: x.k.replace(/^!/, ''), label: x.label.replace(/^!/, ''), adm: x.k[0] === '!' }))
  .filter((x) => (!x.adm || ['', 'admin', 'anon'].includes(String(n.v.role ?? ''))) && (!tabs(n) || !grid(n)?.__plcTabs || grid(n).__plcTabs.has(x.k)));
const keyOf = (k) => (/^-?\d+$/.test(k) ? +k : k);
const TICK = '<svg class="choice-tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8.5l3.6 3.6 7.4-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const kept = (n) => { let v = ''; try { v = (n.v.store && localStorage.getItem(n.v.store)) || ''; } catch (e) {   } return own(n).some((x) => x.k === v) ? v : ''; };

def(66, 'choice', ['in', 'items', 'cls', 'value', 'store', 'role'], ['change'], ['set'], {
  make(n) {
    n.el = host(n).appendChild(el('div', 'choice ' + (n.v.cls || '')));
    n.el.setAttribute('role', 'radiogroup');
    n.el.addEventListener('click', (e) => {
      const b = e.target.closest('.choice-btn');
      if (!b || b.classList.contains('on')) return;
      this.pick(n, b.dataset.k);
      if (n.v.store) {
        try { localStorage.setItem(n.v.store, b.dataset.k); } catch (x) {   }
        dispatchEvent(new StorageEvent('storage', { key: n.v.store, newValue: b.dataset.k }));
      }
      n.el.dispatchEvent(new Event('input'));
      emit(n, 0, keyOf(b.dataset.k));
    });
    const was = kept(n);
    if (was) n.v.value = keyOf(was);
    if (tabs(n)) n.want = decodeURIComponent(location.hash.slice(1));
    this.draw(n);
    if (n.v.store) {
      queueMicrotask(() => n.el.value && n.el.dispatchEvent(new Event('input')));
      const on = (e) => {
        if (!n.el.isConnected) return removeEventListener('storage', on);
        const k = e.key === n.v.store ? kept(n) : '';
        if (k && k !== n.el.value) { this.pick(n, k); n.el.dispatchEvent(new Event('input')); }
      };
      addEventListener('storage', on);
    }
  },
  draw(n) {
    n.el.textContent = '';
    const its = own(n);
    if (n.want && its.some((x) => x.k === n.want)) { n.v.value = n.want; n.want = ''; }
    if (tabs(n) && !its.some((x) => x.k === String(n.v.value))) n.v.value = its[0]?.k;
    for (const it of its) { const b = n.el.appendChild(el('button', 'choice-btn')), [name, note] = / cards /.test(` ${n.v.cls || ''} `) ? it.label.split('|') : [it.label];
      if (note === undefined) b.textContent = t(name); else { b.appendChild(el('b', '', t(name))); b.appendChild(el('span', '', t(note))); b.insertAdjacentHTML('beforeend', TICK); }
      b.type = 'button'; b.dataset.k = it.k; b.setAttribute('role', 'radio'); }
    this.pick(n, n.v.value);
    if (/ cards /.test(` ${n.v.cls || ''} `)) { n.el.dataset.grow = ''; requestAnimationFrame(() => n.el.dispatchEvent(new Event('sota:size', { bubbles: true }))); }
  },
  pick(n, k) {
    const key = String(k ?? '');
    n.v.value = keyOf(key);
    n.el.value = key;
    for (const b of n.el.querySelectorAll('.choice-btn')) { const on = b.dataset.k === key; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }
    const g = tabs(n) && grid(n);
    if (g && g.__plcTab !== key) { g.__plcTab = key; g.__plcRelayout?.(); }
    const on = tabs(n) && n.el.querySelector('.on');
    if (on) n.el.scrollLeft = on.offsetLeft - n.el.offsetLeft - 40;
  },
  set(n, s) {
    if (s === 'items' || s === 'role') this.draw(n);
    else if (s === 'value') this.pick(n, n.v.value);
    else if (s === 'cls') n.el.className = 'choice ' + (n.v.cls || '');
  },
  call(n, p, data) { if (p === 0) this.pick(n, data); } });
window.sota.kit('choice');
