const { def, el, t, host, emit, LANG, rows } = window.sota;

Object.assign(LANG.uk, { po_all: 'Усі', po_out: 'Вихід · ШІМ', po_in: 'Вхід', po_line: 'Лінія датчика', po_ain: 'Аналоговий вхід', po_touch: 'Дотик', po_dac: 'ЦАП', po_i2c: 'I²C', po_spi: 'SPI', po_uart: 'UART',
  po_boot: 'При старті', po_power: 'Живлення',
  po_out_s: 'Вмикає реле чи світлодіод або плавно керує ним (ШІМ).', po_in_s: 'Читає кнопку чи контакт: є сигнал чи немає.', po_line_s: 'Цифровий датчик на одному проводі, наприклад DS18B20.',
  po_ain_s: 'Міряє напругу від 0 до 3,3 В, зокрема й коли працює Wi-Fi.', po_chip_s: 'Це вміє сам чип; компонента для цього в редакторі ще немає.', po_uart_s: 'Послідовний порт чипа; TX і RX зайняті прошивкою по USB.',
  po_boot_s: 'Ці виводи чип читає, коли вмикається: під\'єднане до них може не дати йому стартувати.', po_power_s: 'Живлення, спільний провід і скидання.',
  po_hint: 'Наведіть на вивід — тут буде, що він може. Клацніть — і посилання на нього можна надіслати.', po_link: 'Скопіювати посилання', po_done: 'Скопійовано', po_no: 'Такого виводу на цій платі немає: ', po_none: 'Опису цієї плати немає',
  po_c1: 'вихід', po_c2: 'вхід', po_c4: 'ШІМ', po_c8: 'лінія датчика', po_c32: 'аналоговий вхід', po_pin: 'Вивід', po_can: 'Чим може бути', po_func: 'Функції чипа', po_note: 'На що зважати', po_start: 'при старті', po_mark: 'на платі: ', po_led: 'світлодіод' });
Object.assign(LANG.en, { po_all: 'All', po_out: 'Output · PWM', po_in: 'Input', po_line: 'Sensor line', po_ain: 'Analog input', po_touch: 'Touch', po_dac: 'DAC', po_i2c: 'I²C', po_spi: 'SPI', po_uart: 'UART',
  po_boot: 'At start', po_power: 'Power',
  po_out_s: 'Switches a relay or an LED, or dims it with PWM.', po_in_s: 'Reads a button or a contact: signal or no signal.', po_line_s: 'A digital sensor on one wire, for example DS18B20.',
  po_ain_s: 'Measures a voltage from 0 to 3.3 V, with Wi-Fi on too.', po_chip_s: 'The chip itself can do this; the editor has no component for it yet.', po_uart_s: 'The serial port of the chip; TX and RX are busy with installation over USB.',
  po_boot_s: 'The chip reads these pins when it starts: what is connected to them can keep it from starting.', po_power_s: 'Power, ground and reset.',
  po_hint: 'Point at a pin to see what it can do. Click it to get a link you can send.', po_link: 'Copy link', po_done: 'Copied', po_no: 'This board has no such pin: ', po_none: 'There is no description of this board',
  po_c1: 'output', po_c2: 'input', po_c4: 'PWM', po_c8: 'sensor line', po_c32: 'analog input', po_pin: 'Pin', po_can: 'What it can be', po_func: 'Chip functions', po_note: 'Good to know', po_start: 'at start', po_mark: 'on the board: ', po_led: 'LED' });

const NS = 'http://www.w3.org/2000/svg', NARROW = 640, CH = 6.7;
const CAPS = [1, 2, 4, 8, 32];
const has = (re) => (p) => p.func.some((f) => re.test(f)), can = (bit) => (p) => !!(p.can & bit);
const GROUPS = [['out', can(5)], ['in', can(2)], ['line', can(8)], ['ain', can(32)], ['touch', has(/^TOUCH/), 1], ['dac', has(/^DAC/), 1], ['i2c', has(/^(SDA|SCL)$/), 1], ['spi', has(/^(MOSI|MISO|SCK|SS)$/), 1],
  ['uart', has(/^[RT]X/)], ['boot', has(/^STRAP$/)], ['power', (p) => p.pin === undefined && p.name !== 'NC']];
const KIND = [[/^ADC1/, 'ain'], [/^ADC2/, 'adc2'], [/^TOUCH/, 'touch'], [/^DAC/, 'dac'], [/^(SDA|SCL)$/, 'i2c'], [/^(MOSI|MISO|SCK|SS)$/, 'spi'], [/^[RT]X/, 'uart']];
const kindOf = (f) => KIND.find(([re]) => re.test(f))?.[1] || 'own';
const tagsOf = (p) => p.func.filter((f) => f !== 'STRAP' && f !== 'FLASH').map((f) => (f === 'LED' ? t('@po_led') : f));
const uk = () => document.documentElement.lang === 'uk';
const s = (tag, at, up) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); up?.appendChild(e); return e; };

const files = new Map(), at = (name) => new URL(name + new URL(import.meta.url).search, import.meta.url);
const load = (board) => {
  if (!/^[a-z][a-z0-9_]{0,30}$/.test(board)) return Promise.resolve(null);
  if (!files.has(board)) files.set(board, Promise.all([fetch(at(board + '.svg')), fetch(at(board + '.sa'))]).then(async ([a, b]) => {
    if (!a.ok || !b.ok) return null;
    const svg = new DOMParser().parseFromString(await a.text(), 'image/svg+xml').documentElement, num = (e, k) => +e.getAttribute(k) || 0;
    const dots = [...svg.querySelectorAll('circle')].map((c) => [num(c, 'cx'), num(c, 'cy')]), W = num(svg, 'width'), H = num(svg, 'height');
    const pins = (rows(new Uint8Array(await b.arrayBuffer())) || []).map((r, i) => ({ name: String(r[0] ?? ''), num: r[1], alias: String(r[2] ?? '').split(' ').filter(Boolean), func: String(r[3] ?? '').split(' ').filter(Boolean), pin: r[4], can: +r[5] || 0, uk: String(r[6] ?? ''), en: String(r[7] ?? ''), x: dots[i]?.[0], y: dots[i]?.[1] }));
    return W > 0 && H > 0 && pins.length && pins.length === dots.length ? { W, H, pins, d: [...svg.querySelectorAll('path')].map((p) => p.getAttribute('d')).join('') } : null;
  }).catch(() => null));
  return files.get(board);
};

const find = (pins, q) => { const x = String(q || '').trim().toUpperCase(), n = /^(?:GPIO|IO|[PDG])?(\d{1,2})$/.exec(x); return x ? pins.find((p) => p.name.toUpperCase() === x) || (n && pins.find((p) => p.pin === +n[1])) || pins.find((p) => p.alias.some((a) => a.toUpperCase() === x)) : null; };
const several = (pins, q) => [...new Set(String(q || '').split(',').map((x) => find(pins, x)?.name).filter(Boolean))];
const asked = () => { const m = /^#pin=(.*)$/.exec(location.hash); try { return m && decodeURIComponent(m[1]); } catch (e) { return m && m[1]; } };
const copy = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {   }
  const a = document.body.appendChild(Object.assign(el('textarea'), { value: text })); a.style.cssText = 'position:fixed;opacity:0'; a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {   } a.remove(); return ok;
};

def(208, 'pinout', ['in', 'board', 'table', 'pin'], ['pick'], [], {
  make(n) {
    n.el = host(n).appendChild(el('div', 'pinout'));
    n.el.dataset.grow = '';
    const on = () => (n.el.isConnected ? this.go(n, true) : removeEventListener('hashchange', on));
    addEventListener('hashchange', on);
    n.el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && n.sel) this.pick(n, ''); });
    let was = 0;
    new ResizeObserver(() => { const w = Math.round(n.el.clientWidth); if (w && w !== was) { was = w; if (n.b) this.draw(n); } }).observe(n.el);
    this.read(n);
  },
  set(n, k) { if (k === 'board') this.read(n); else if (k === 'table') this.draw(n); else if (k === 'pin' && String(n.v.pin || '') !== this.now(n)) this.pick(n, n.v.pin, true); },
  async read(n) {
    const name = String(n.v.board || ''), b = await load(name);
    if (String(n.v.board || '') !== name) return;
    n.b = b; n.sel = n.bad = n.grp = ''; n.hot = null; n.many = [];
    this.draw(n);
    if (b) this.go(n);
  },
  now: (n) => n.sel || (n.many || []).join(','),
  go(n, far) {
    if (!n.b) return;
    const q = window.sota.design ? null : asked(), p = several(n.b.pins, q ?? n.v.pin);
    n.bad = q && !p.length ? q : '';
    n.many = p.length > 1 ? p : []; n.sel = p.length === 1 ? p[0] : ''; n.grp = '';
    this.tell(n); this.light(n);
    if (q && (p.length || far)) requestAnimationFrame(() => requestAnimationFrame(() => n.el.scrollIntoView({ block: 'start' })));
  },
  tell(n) { const v = this.now(n); if (String(n.v.pin ?? '') === v) return; n.v.pin = v; n.say?.('pin', v); emit(n, 0, v); },
  pick(n, name, quiet) {
    const p = n.b ? several(n.b.pins, name) : [];
    if (quiet) n.many = p.length > 1 ? p : [];
    n.sel = p.length === 1 && !(n.sel === p[0] && !quiet) ? p[0] : ''; n.bad = ''; if (n.sel) n.grp = '';
    if (!quiet && !window.sota.design) history.replaceState(history.state, '', location.pathname + location.search + (this.now(n) ? '#pin=' + encodeURIComponent(this.now(n)) : ''));
    this.tell(n); this.light(n);
  },
  lit(n) { const one = n.hot || n.sel, g = !one && GROUPS.find((x) => x[0] === n.grp); return one ? (p) => p.name === one : g ? g[1] : n.many?.length ? (p) => n.many.includes(p.name) : null; },
  light(n) {
    const f = this.lit(n), some = !!f;
    n.el.classList.toggle('po-some', some);
    n.el.dataset.g = !(n.hot || n.sel) && n.grp ? n.grp : '';
    for (const e of n.el.querySelectorAll('[data-pin]')) { const p = n.b.pins[+e.dataset.pin]; e.classList.toggle('on', !!f?.(p)); e.classList.toggle('sel', p.name === n.sel); if (e.hasAttribute('aria-pressed')) e.setAttribute('aria-pressed', String(p.name === n.sel)); }
    for (const c of n.el.querySelectorAll('.po-chip')) { const on = (c.dataset.k || '') === (n.sel || !n.grp && n.many.length ? '-' : n.grp || ''); c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); }
    this.card(n);
  },
  card(n) {
    const box = n.card, name = n.hot || n.sel, p = name && n.b.pins.find((x) => x.name === name);
    const head = (p) => {
      const top = box.appendChild(el('div', 'po-top'));
      top.appendChild(el('b', '', p.name));
      for (const [i, x] of [...CAPS.filter((c) => p.can & c).map((c) => t('@po_c' + c)), ...tagsOf(p)].entries()) top.appendChild(el('span', i < CAPS.filter((c) => p.can & c).length ? 'po-can' : 'po-fn', x));
      if (p.func.includes('STRAP')) top.appendChild(el('span', 'po-fn po-strap', t('@po_start')));
      return top;
    };
    box.replaceChildren();
    if (!p && !n.grp && !n.bad && n.many.length) { for (const x of n.many) head(n.b.pins.find((y) => y.name === x)); return; }
    if (!p) { const g = GROUPS.find((x) => x[0] === n.grp); box.appendChild(el('p', 'po-say', n.bad ? t('@po_no') + n.bad : g ? t(g[2] ? '@po_chip_s' : `@po_${g[0]}_s`) : t('@po_hint'))); return; }
    const top = head(p);
    if (n.sel === p.name && !window.sota.design) {
      const b = top.appendChild(el('button', 'btn po-link', t('@po_link'))); b.type = 'button';
      b.onclick = async () => { if (await copy(location.href)) { b.textContent = t('@po_done'); setTimeout(() => { b.textContent = t('@po_link'); }, 1500); } };
    }
    const note = [p[uk() ? 'uk' : 'en'], p.alias.length ? t('@po_mark') + p.alias.slice(0, 2).join(', ') : ''].filter(Boolean);
    if (note.length) box.appendChild(el('p', 'po-say', note.join(' · ')));
  },
  draw(n) {
    n.el.replaceChildren();
    if (!n.b) { n.el.appendChild(el('p', 'po-say', t('@po_none'))); return this.size(n); }
    const hover = (e, p) => { e.addEventListener('pointerenter', (x) => { if (x.pointerType !== 'touch') { n.hot = p.name; this.light(n); } }); e.addEventListener('pointerleave', () => { if (n.hot) { n.hot = null; this.light(n); } }); };
    const chips = n.el.appendChild(el('div', 'po-chips'));
    for (const [k, f] of [['', () => true], ...GROUPS]) {
      if (!n.b.pins.some(f)) continue;
      const c = chips.appendChild(el('button', 'po-chip', t('@po_' + (k || 'all')))); c.type = 'button'; c.dataset.k = k;
      c.onclick = () => { if (n.sel) this.pick(n, ''); n.grp = n.grp === k ? '' : k; n.bad = ''; this.light(n); };
    }
    const W = Math.max(280, Math.round(n.el.clientWidth || 880));
    n.el.classList.toggle('po-narrow', W < NARROW);
    n.el.appendChild(this.art(n, W, hover));
    n.card = n.el.appendChild(el('div', 'po-card')); n.card.setAttribute('aria-live', 'polite');
    if (n.v.table !== false) n.el.appendChild(this.table(n, hover));
    this.room(n); this.light(n); this.size(n);
  },
  room(n) {
    const was = [n.hot, n.sel, n.grp]; let top = 0;
    n.card.style.minHeight = '';
    if (matchMedia('(hover: none) and (pointer: coarse)').matches) return;
    if (n.many.length) { n.hot = n.sel = n.grp = ''; this.card(n); top = n.card.offsetHeight; }
    for (const p of n.b.pins) { n.hot = n.sel = p.name; this.card(n); top = Math.max(top, n.card.offsetHeight); }
    [n.hot, n.sel, n.grp] = was;
    n.card.style.minHeight = top + 'px';
  },
  size(n) { requestAnimationFrame(() => n.el.dispatchEvent(new Event('sota:size', { bubbles: true }))); },
  art(n, W, hover) {
    const { pins, d, W: bw, H: bh } = n.b, slim = W < NARROW, ROW = +getComputedStyle(n.el).getPropertyValue('--po-row') || (slim ? 22 : 23), wide = (x) => Math.round(x.length * CH + 12);
    const nums = pins.some((p) => p.num), name = Math.max(...pins.map((p) => wide(p.name))), lead = slim ? 22 : 34, numW = nums ? 22 : 0;
    const low = (p) => p.y > bh - 12 && p.x > 12 && p.x < bw - 12, left = (p) => p.x < bw / 2;
    const sides = [true, false].map((l) => ({ l, row: pins.filter((p) => !low(p) && left(p) === l).sort((a, b) => a.y - b.y), under: pins.filter((p) => low(p) && left(p) === l).sort((a, b) => (l ? a.x - b.x : b.x - a.x)) }));
    const step = Math.min(...sides.flatMap((z) => z.row.slice(1).map((p, i) => p.y - z.row[i].y)));
    const k = Math.min(ROW / step, (W - 2 * (name + numW + lead + 2)) / bw), bx = Math.round((W - bw * k) / 2), X = (x) => bx + x * k;
    const span = (z) => Math.max(ROW, step * k) * (z.row.length - 1), mid = (z) => ((z.row[0].y + z.row.at(-1).y) / 2) * k;
    const above = Math.max(8, ...sides.map((z) => span(z) / 2 - mid(z) + ROW / 2 + 2)), Y = (y) => above + y * k;
    let H = Y(bh) + 10;
    const spots = [];
    for (const z of sides) {
      const st = Math.max(ROW, step * k), from = above + mid(z) - span(z) / 2;
      z.row.forEach((p, i) => spots.push([p, z.l, from + i * st, false]));
      let y = Math.max(Y(bh) + 24, from + (z.row.length - 1) * st + ROW + 4);
      for (const p of z.under) { spots.push([p, z.l, y, true]); y += ROW; }
      H = Math.max(H, (z.under.length ? y - ROW : from + (z.row.length - 1) * st) + ROW / 2 + 4);
    }
    H = Math.round(H);
    const svg = s('svg', { class: 'po-art', width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'group' });
    s('path', { class: 'po-board', d, transform: `translate(${bx} ${above}) scale(${k})`, 'stroke-width': 1.1 / k }, svg);
    svg.addEventListener('click', (e) => { if (!e.target.closest('.po-pin') && n.sel) this.pick(n, ''); });
    for (const [p, l, y, down] of spots) {
      const dir = l ? -1 : 1, edge = l ? bx : bx + bw * k, x0 = edge + dir * lead, cx = X(p.x), cy = Y(p.y);
      const g = s('g', { class: 'po-pin' + (p.can ? '' : p.pin === undefined ? ' po-pow' : ' po-busy') + (p.func.includes('STRAP') ? ' po-strap' : ''), 'data-pin': pins.indexOf(p), tabindex: 0, role: 'button', 'aria-pressed': 'false', 'aria-label': p.name }, svg);
      s('path', { class: 'po-wire', d: down ? `M${cx} ${cy}V${y}H${x0}` : `M${cx} ${cy}H${edge + dir * 4}L${x0 - dir * 4} ${y}H${x0}` }, g);
      let x = x0;
      const put = (text, cls, w = wide(text), kind = '') => {
        const a = l ? x - w : x, q = s('g', { class: 'po-tag ' + cls, ...(kind && { 'data-kind': kind }) }, g);
        if (cls !== 'po-num') s('rect', { x: a, y: y - 9, width: w, height: 18, rx: 3 }, q);
        s('text', { x: a + w / 2, y: y + 4 }, q).textContent = text;
        x += dir * (w + 4);
      };
      if (nums) put(String(p.num ?? ''), 'po-num', 18);
      put(p.name, 'po-name', name);
      if (!slim) for (const f of p.func.filter((v) => v !== 'STRAP' && v !== 'FLASH')) put(f === 'LED' ? t('@po_led') : f, 'po-func', undefined, kindOf(f));
      s('circle', { class: 'po-dot', cx, cy, r: Math.max(3, Math.min(5, step * k * 0.27)) }, g);
      s('rect', { class: 'po-hit', x: Math.min(x, cx), y: y - ROW / 2, width: Math.abs(x - cx), height: ROW }, g);
      s('circle', { class: 'po-hit', cx, cy, r: Math.max(8, step * k * 0.5) }, g);
      hover(g, p);
      g.addEventListener('click', () => this.pick(n, p.name));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.pick(n, p.name); } });
    }
    return svg;
  },
  table(n, hover) {
    const tb = el('table', 'po-table'), hd = tb.appendChild(el('thead')).appendChild(el('tr')), body = tb.appendChild(el('tbody')), shown = new Set();
    for (const h of ['po_pin', 'po_can', 'po_func', 'po_note']) hd.appendChild(el('th', '', t('@' + h)));
    for (const p of [...n.b.pins].sort((a, b) => (a.pin ?? 99) - (b.pin ?? 99) || a.name.localeCompare(b.name))) {
      if (shown.has(p.name)) continue;
      shown.add(p.name);
      const r = body.appendChild(el('tr')); r.dataset.pin = n.b.pins.findIndex((x) => x.name === p.name);
      r.appendChild(el('td', '')).appendChild(el('b', '', p.name));
      r.appendChild(el('td', '', CAPS.filter((c) => p.can & c).map((c) => t('@po_c' + c)).join(', ')));
      r.appendChild(el('td', 'po-mono', [...tagsOf(p), ...(p.func.includes('STRAP') ? [t('@po_start')] : [])].join(', ')));
      r.appendChild(el('td', '', p[uk() ? 'uk' : 'en']));
      hover(r, p);
      r.onclick = () => this.pick(n, p.name);
    }
    return tb;
  } });
window.sota.kit('pinout');
