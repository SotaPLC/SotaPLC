// Editor window of the part.
export function attach({ G, DEV, post, failed, note, node, argsOf, typeOf, silent, inspRefresh, sota, shown }) {
if (!document.getElementById('plc-ow-css')) { const st = document.createElement('style'); st.id = 'plc-ow-css'; st.textContent = '.plc-ow { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; height: 100%; box-sizing: border-box; }\n.plc-ow-left { font-weight: 600; }\n.plc-ow-left.err { color: var(--sota-danger, #c0392b); }\n.plc-ow-hint { font-size: 12px; opacity: .7; line-height: 1.4; }\n.plc-ow-list { display: flex; flex-direction: column; gap: 6px; overflow: auto; min-height: 0; }\n.plc-ow-none { opacity: .55; font-size: 13px; padding: 8px 0; }\n.plc-ow-item { display: flex; justify-content: space-between; gap: 12px; padding: 9px 12px; border-radius: 8px; border: 1px solid var(--sota-border, rgba(128, 128, 128, .3)); cursor: pointer; font-variant-numeric: tabular-nums; }\n.plc-ow-item:hover { background: var(--sota-hover, rgba(128, 128, 128, .12)); }\n.plc-ow-item span { opacity: .75; }\n.plc-ow-all { align-self: flex-start; }'; document.head.appendChild(st); }
const OW = { prev: {}, rows: {}, win: null };
const ROM = /^[0-9A-F]{16}$/;
const key = (group, id) => group + '/' + id;
async function owState(group, id) {
  const N = G[group]?.ids?.[id], c = DEV[typeOf(group, id)];
  if (!N || !c) return null;
  const r = (await post(group, [{ op: 'QUERY', sel: 1, values: [{ ref: N }] }]).catch(() => [])).find((x) => x.op === 'CHANGE');
  if (!r) return null;
  const at = (n) => r.pairs.find(([k]) => k === c.slots.indexOf(n))?.[1];
  const rows = String(at('found') || '').split('\n').filter(Boolean).map((l) => { const [rom, t] = l.split('\t'); return { rom, t: t || '' }; }).filter((x) => ROM.test(x.rom));
  return { rows, seek: Number(at('seek')) === 1, state: Number(at('state')) || 0 };
}
const pinOf = (group, id) => { const me = node(group, id); const p = me ? +argsOf(me).pin : -1; return Number.isInteger(p) ? p : -1; };
function taken(group, id) {
  const pin = pinOf(group, id), out = new Set();
  for (const i of sota.list(group) || []) if (i.type === 'ds18b20' && i.id !== id && +argsOf(i).pin === pin && ROM.test(String(argsOf(i).rom || ''))) out.add(String(argsOf(i).rom));
  return out;
}
const label = (r) => `${r.rom} · ${r.t ? r.t + ' °C' : 'не відповів'}`;
async function owEdit(type, group, edit, id) {
  const f = edit?.fields?.rom;
  if (f?.type !== 'owdevice') return edit;
  const me = node(group, id), cur = String((me ? argsOf(me) : {}).rom ?? ''), st = await owState(group, id);
  if (cur !== '+') OW.prev[key(group, id)] = cur;
  const rows = st?.rows || [];
  OW.rows[key(group, id)] = rows;
  const options = [{ value: '', label: '— єдиний на лінії —' }, ...rows.map((r) => ({ value: r.rom, label: label(r) })),
    ...(ROM.test(cur) && !rows.some((r) => r.rom === cur) ? [{ value: cur, label: `${cur} — ${rows.length ? 'не відповідає' : 'ще не шукали'}` }] : []),
    { value: '+', label: 'Шукати датчики…' }];
  return { ...edit, fields: { ...edit.fields, rom: { ...f, type: 'select', options } } };
}
function owClose() {
  const w = OW.win;
  if (!w) return;
  OW.win = null;
  clearInterval(w.timer);
  sota.pub(`${w.scope}.findWin.setContent`, { html: '' });
  sota.pub(`${w.scope}.findWin.close`, {});
}
window.addEventListener?.('pagehide', () => owClose());
const freeId = (group, rom) => { let id = 't' + rom.slice(-6).toLowerCase(), n = 1; while (G[group]?.ids?.[id] || (sota.list(group) || []).some((i) => i.id === id)) id = 't' + rom.slice(-6).toLowerCase() + '_' + ++n; return id; };
async function addAll(w, all) {
  const { group, id } = w, me = node(group, id), a = me ? argsOf(me) : {}, at = sota.getEditor?.(group, id)?.pos || [10, 10], carts = {};
  const own = !ROM.test(String(a.rom || '')) && all.length ? all[0] : null, rows = own ? all.slice(1) : all;
  if (own) { carts[id] = { '@c': 'u', rom: own.rom }; OW.prev[key(group, id)] = own.rom; }
  rows.forEach((r, k) => {
    const nid = freeId(group, r.rom);
    sota.setEditor?.(group, nid, { pos: [at[0], at[1] + 9 * (k + 1)] });
    carts[nid] = { '@c': 'c', '@k': 'ds18b20', pin: a.pin, rom: r.rom, period: a.period, bits: a.bits, ...(me?.main_id ? { main_id: me.main_id } : {}) };
  });
  if (!all.length) return void note('вільних датчиків на лінії немає — усі вже мають свої вузли');
  await sota.dna({ [group]: carts });
  note(own ? `цей вузол узяв датчик ${own.rom}; додано вузлів DS18B20: ${rows.length}` : `додано вузлів DS18B20: ${rows.length}`);
  owClose();
  inspRefresh();
}
async function owDialog(group, id) {
  owClose();
  const type = typeOf(group, id), N = G[group]?.ids?.[id], c = DEV[type];
  if (!N || !c) return void note('вузол ще не створено на пристрої — спробуйте за мить', true);
  if (pinOf(group, id) < 0) return void note('спершу виберіть порт лінії', true);
  const scope = `scope_${shown()?.group || group}_ide`;
  const call = (name) => post(group, [{ op: 'INVOKE', ref: N, point: c.points.indexOf(name), pairs: [] }]).catch(() => [{ op: 'FAIL' }]);
  const w = { group, id, scope, timer: 0, n: 0 };
  OW.win = w;
  sota.pub(`${scope}.findWin.setContent`, { html: '<div class="plc-ow"><div class="plc-ow-left">Шукаю датчики на лінії…</div>'
    + '<div class="plc-ow-hint">Тут — датчики лінії, яких ще не взяли інші вузли цього порту, з температурою зараз. Котрий щуп який — візьміть його в руку: його температура росте. Клац вибирає датчик для цього вузла.</div>'
    + '<div class="plc-ow-list"></div><button class="plc-ow-all sota-btn">Додати всі</button></div>' });
  sota.pub(`${scope}.findWin.open`, {});
  const win = document.getElementById(`${scope}-findWin`), head = win?.querySelector('.sota-window-head');
  if (head) {
    head.querySelector('.sota-window-title').textContent = 'Датчики 1-Wire';
    win.classList.add('plc-narrow');
    if (!head.__plcOw) { head.__plcOw = true; head.querySelector('.sota-window-close')?.addEventListener('click', () => OW.win && owClose()); }
  }
  if (failed(await call('scan'))) { if (OW.win === w) owClose(); return; }
  if (OW.win !== w) return;
  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  let free = [];
  const pick = async (r) => { await sota.dna({ [group]: { [id]: { '@c': 'u', rom: r.rom } } }); OW.prev[key(group, id)] = r.rom; owClose(); inspRefresh(); };
  const draw = async () => {
    const st = await owState(group, id), box = win?.querySelector('.plc-ow');
    if (OW.win !== w || !box) return;
    if (st && !st.seek && ++w.n % 3 === 0) void call('scan');
    const busy = taken(group, id), mine = String(argsOf(node(group, id) || {}).rom || '');
    free = (st?.rows || []).filter((r) => !busy.has(r.rom) && r.rom !== mine);
    const left = box.querySelector('.plc-ow-left');
    left.textContent = !st ? 'пристрій не відповідає' : st.seek && !st.rows.length ? 'Шукаю датчики на лінії…' : `На лінії датчиків: ${st.rows.length}, вільних: ${free.length}`;
    left.classList.toggle('err', !st);
    box.querySelector('.plc-ow-list').replaceChildren(...(free.length ? free.map((r) => {
      const it = el('div', 'plc-ow-item');
      it.dataset.rom = r.rom;
      it.append(el('b', '', r.rom), el('span', '', r.t ? r.t + ' °C' : 'не відповів'));
      it.onclick = () => void pick(r);
      return it;
    }) : [el('div', 'plc-ow-none', st?.seek ? 'Шукаю…' : 'Вільних датчиків немає')]));
  };
  win.querySelector('.plc-ow-all').onclick = () => void addAll(w, free);
  w.timer = setInterval(() => void draw(), 1000);
  void draw();
}
return {
  edit: owEdit,
  cart(group, id, cart) {
    if (cart.rom !== '+') return cart;
    void silent(group, { [id]: { '@c': 'u', rom: OW.prev[key(group, id)] ?? '' } }).then(inspRefresh);
    void owDialog(group, id);
    const { rom, ...rest } = cart; void rom;
    return Object.keys(rest).every((k) => k.startsWith('@')) ? null : rest;
  },
  leave(group) { if (OW.win && group !== OW.win.group) owClose(); },
};
}
