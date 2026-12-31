const OPS = [null, 'main', 'CHANGE', 'UNMAKE', 'QUERY', 'INVOKE', 'WIRE', 'FAIL', 'CLASS'];
export const EMPTY = Object.freeze({ op: 'main', address: null, group: null, platform: 0 });
export const isEmpty = (r) => !!r && r.op === 'main' && r.address === null && r.group === null;
const enc = new TextEncoder(), strict = new TextDecoder('utf-8', { fatal: true });

export class Raw4 extends Uint8Array {}

export class BlockError extends Error {
  constructor(code) { super('block: ' + code); this.code = code; }
}

function putU(o, n) {
  n >>>= 0;
  while (n >= 0x80) { o.push((n & 0x7f) | 0x80); n >>>= 7; }
  o.push(n);
}

function putVal(o, v) {
  if (v === null) o.push(0);
  else if (v === false) o.push(1);
  else if (v === true) o.push(2);
  else if (typeof v === 'number') {
    if (!Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw new BlockError('field');
    if (v >= 0 && v <= 87) o.push(40 + v);
    else { o.push(3); putU(o, (v << 1) ^ (v >> 31)); }
  } else if (typeof v === 'string' || v instanceof Uint8Array) {
    const b = typeof v === 'string' ? enc.encode(v) : v;
    o.push(typeof v === 'string' || v instanceof Raw4 ? 4 : 7); putU(o, b.length);
    for (const x of b) o.push(x);
  } else if (v && 'ref' in v) {
    if (v.ref <= 31) o.push(8 + v.ref); else { o.push(6); putU(o, v.ref); }
  } else if (v && 'f' in v) {
    o.push(5, ...new Uint8Array(new Float32Array([v.f]).buffer));
  } else throw new BlockError('field');
}

function putPairs(o, pairs) {
  putU(o, pairs.length);
  for (const [slot, v] of pairs) { putU(o, slot); putVal(o, v); }
}

function putVals(o, vals) {
  putU(o, vals.length);
  for (const v of vals) putVal(o, v);
}

export function encode(r) {
  const op = OPS.indexOf(r.op), o = [op];
  if (op < 1) throw new BlockError('head');
  switch (r.op) {
    case 'main':
      if ((r.address !== null && typeof r.address !== 'string') || (r.group !== null && typeof r.group !== 'string')) throw new BlockError('field');
      putVal(o, r.address); putVal(o, r.group); putU(o, r.platform); break;
    case 'CHANGE': putU(o, r.ref); putPairs(o, r.pairs); break;
    case 'UNMAKE': putU(o, r.ref); break;
    case 'QUERY': putU(o, r.sel); putVals(o, r.values); break;
    case 'INVOKE': putU(o, r.ref); putU(o, r.point); putPairs(o, r.pairs); break;
    case 'WIRE':
      if (r.sort > 1) throw new BlockError('sort');
      putU(o, r.sort); putU(o, r.src); putU(o, r.sp); putU(o, r.dst); putU(o, r.dp); break;
    case 'FAIL': putU(o, r.ref); putU(o, r.reason); putVals(o, r.values); break;
    case 'CLASS': putU(o, r.class); putPairs(o, r.pairs); break;
    default: throw new BlockError('head');
  }
  return Uint8Array.from(o);
}

const SHORT = Symbol('short');

function getU(s) {
  let n = 0;
  for (let i = 0; i < 5; i++) {
    if (s.i >= s.b.length) throw SHORT;
    const x = s.b[s.i++];
    if (i === 4 && x > 0x0f) throw new BlockError('varint');
    n += (x & 0x7f) * 2 ** (7 * i);
    if (!(x & 0x80)) return n;
  }
  throw new BlockError('varint');
}

function getVal(s) {
  if (s.i >= s.b.length) throw SHORT;
  const t = s.b[s.i++];
  if (t >= 40) return t - 40;
  if (t >= 8) return { ref: t - 8 };
  switch (t) {
    case 0: return null;
    case 1: return false;
    case 2: return true;
    case 3: { const z = getU(s); return (z >>> 1) ^ -(z & 1); }
    case 4:
    case 7: {
      const n = getU(s);
      if (s.b.length - s.i < n) throw SHORT;
      const raw = s.b.subarray(s.i, s.i + n);
      s.i += n;
      if (t === 7) return raw.slice();
      try { return strict.decode(raw); } catch (e) { return Raw4.from(raw); }
    }
    case 5: {
      if (s.b.length - s.i < 4) throw SHORT;
      const f = new DataView(s.b.buffer, s.b.byteOffset + s.i, 4).getFloat32(0, true);
      s.i += 4;
      return { f };
    }
    case 6: return { ref: getU(s) };
    default: throw new BlockError('tag');
  }
}

function getPairs(s) {
  const n = getU(s), out = [];
  for (let i = 0; i < n; i++) { const slot = getU(s); out.push([slot, getVal(s)]); }
  return out;
}

function getVals(s) {
  const n = getU(s), out = [];
  for (let i = 0; i < n; i++) out.push(getVal(s));
  return out;
}

export function decode(bytes, offset = 0) {
  const s = { b: bytes, i: offset };
  if (s.i >= bytes.length) return null;
  const op = bytes[s.i++];
  let r;
  try {
    switch (op) {
      case 0: r = { ...EMPTY }; break;
      case 1: {
        const address = getVal(s), group = getVal(s), platform = getU(s);
        if ((address !== null && typeof address !== 'string') || (group !== null && typeof group !== 'string')) throw new BlockError('field');
        r = { op: 'main', address, group, platform }; break;
      }
      case 2: r = { op: 'CHANGE', ref: getU(s), pairs: getPairs(s) }; break;
      case 3: r = { op: 'UNMAKE', ref: getU(s) }; break;
      case 4: r = { op: 'QUERY', sel: getU(s), values: getVals(s) }; break;
      case 5: r = { op: 'INVOKE', ref: getU(s), point: getU(s), pairs: getPairs(s) }; break;
      case 6: {
        const sort = getU(s);
        if (sort > 1) throw new BlockError('sort');
        r = { op: 'WIRE', sort, src: getU(s), sp: getU(s), dst: getU(s), dp: getU(s) }; break;
      }
      case 7: r = { op: 'FAIL', ref: getU(s), reason: getU(s), values: getVals(s) }; break;
      case 8: r = { op: 'CLASS', class: getU(s), pairs: getPairs(s) }; break;
      default: throw new BlockError('head');
    }
  } catch (e) {
    if (e === SHORT) return null;
    throw e;
  }
  return { rec: r, used: s.i - offset };
}

function pVal(v) {
  if (v === null || typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (typeof v === 'string') {
    return '"' + v.replace(/["\\]|[\x00-\x1f]/g, (c) => (c === '"' || c === '\\' ? '\\' + c : '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))) + '"';
  }
  if (v instanceof Uint8Array) return 'x:' + Array.from(v, (x) => x.toString(16).padStart(2, '0')).join('');
  if ('ref' in v) return '#' + v.ref;
  return 'f:' + new Uint32Array(new Float32Array([v.f]).buffer)[0].toString(16).padStart(8, '0');
}

const pPairs = (p) => p.map(([s, v]) => ' ' + s + '=' + pVal(v)).join('');
const pVals = (p) => p.map((v) => ' ' + pVal(v)).join('');

export function print(r) {
  switch (r.op) {
    case 'main': return `main ${pVal(r.address)} ${pVal(r.group)} ${r.platform}`;
    case 'CHANGE': return `CHANGE #${r.ref}${pPairs(r.pairs)}`;
    case 'UNMAKE': return `UNMAKE #${r.ref}`;
    case 'QUERY': return `QUERY ${r.sel}${pVals(r.values)}`;
    case 'INVOKE': return `INVOKE #${r.ref} .${r.point}${pPairs(r.pairs)}`;
    case 'WIRE': return `WIRE ${r.sort ? 'v' : 'l'} #${r.src} .${r.sp} #${r.dst} .${r.dp}`;
    case 'FAIL': return `FAIL #${r.ref} ${r.reason}${pVals(r.values)}`;
    case 'CLASS': return `CLASS ${r.class}${pPairs(r.pairs)}`;
  }
  throw new BlockError('head');
}

export const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(' ');
export const unhex = (s) => Uint8Array.from(s.trim().split(/\s+/).filter(Boolean), (x) => parseInt(x, 16));

export const rows = (v) => {
  const b = v instanceof Uint8Array ? v : typeof v === 'string' && v ? enc.encode(v) : null, out = [];
  if (!b || (b.length && !(b[0] >= 1 && b[0] <= 8))) return null;
  for (let i = 0; i < b.length;) {
    let d;
    try { d = decode(b, i); } catch (e) { break; }
    if (!d) break;
    i += d.used;
    if (d.rec.op !== 'CLASS') continue;
    const r = [];
    r.cls = d.rec.class;
    for (const [k, x] of d.rec.pairs) r[k] = x;
    out.push(r);
  }
  return out;
};
export const listText = (v) => {
  const b = typeof v === 'string' || v instanceof Uint8Array ? v : new Uint8Array(v ?? []), q = rows(b);
  if (!q) return typeof b === 'string' ? b : new TextDecoder().decode(b);
  return q.filter((x) => x[0] !== undefined).map((x) => `${x[0]}${x[2] === true ? ' live' : x[2] === false ? ' saved' : x[1] === undefined ? '' : ' ' + x[1]}\n`).join('');
};

export const ENV = Object.freeze({ topic: 251, tag: 252, time: 253, count: 254, sign: 255, boot: 256, ticket: 257, read: 258 });
export function frame(topic, body, tag = 0, way = 'i', head = EMPTY, more = []) {
  const pairs = [[ENV.topic, topic + '/' + way]];
  if (tag) pairs.push([ENV.tag, tag]);
  const h = encode(head), t = encode({ op: 'CHANGE', ref: 0, pairs: [...pairs, ...more] }), n = body ? body.length : 0, f = new Uint8Array(h.length + t.length + n);
  f.set(h); f.set(t, h.length);
  if (n) f.set(body, h.length + t.length);
  return f;
}
export function unframe(bytes) {
  let h, t;
  try { h = decode(bytes, 0); t = h && h.rec.op === 'main' ? decode(bytes, h.used) : null; } catch (e) { return null; }
  if (!t || t.rec.op !== 'CHANGE' || t.rec.ref !== 0) return null;
  const slots = new Map(t.rec.pairs), topic = slots.get(ENV.topic);
  if (typeof topic !== 'string' || topic.length < 3 || !/\/[io]$/.test(topic)) return null;
  for (const k of slots.keys()) if (k < ENV.topic || k > ENV.read) return null;
  return { topic: topic.slice(0, -2), way: topic.slice(-1), tag: slots.get(ENV.tag) || 0, body: bytes.subarray(h.used + t.used), head: h.rec, slots };
}
export function refusal(f) {
  if (!isEmpty(f.head)) return 0;
  try { const d = f.body.length ? decode(f.body, 0) : null; return d && d.used === f.body.length && d.rec.op === 'FAIL' && d.rec.ref === 0 ? d.rec.reason : 0; } catch (e) { return 0; }
}

export class Refuse extends Error {}
export function makeDescRead(classes, { decode }) {
  const NAMES = ['desc', 'file', 'point', 'option', 'field', 'variant', 'item'];
  const CL = Object.fromEntries(NAMES.map((n) => [n, classes.find((c) => c.name === n)]));
  const BY_ID = new Map(NAMES.map((n) => [CL[n].id, n]));
  const SIDES = ['L', 'R', 'T', 'B'];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function unpack(bytes) {
    const out = [];
    for (let i = 0; i < bytes.length;) { const d = decode(bytes, i); if (!d) throw new Refuse('пакет обірваний на байті ' + i); out.push(d.rec); i += d.used; }
    return out;
  }

  function obj(recs, kind) {
    const N = [], P = [], V = [];
    for (const r of recs) {
      if (r.op === 'CLASS') {
        const n = BY_ID.get(r.class);
        if (!n) throw new Refuse(`#${N.length + 1}: клас ${r.class} — не клас-опис`);
        N.push([n, Object.fromEntries(r.pairs.map(([k, v]) => [CL[n].slots[k], v]))]);
      } else if (r.op === 'WIRE') P[r.dst] = r.src;
      else if (r.op !== 'main') throw new Refuse(`запис ${r.op} в описі`);
    }
    if (N[0]?.[0] !== 'desc') throw new Refuse('перший запис — не голова desc');
    const out = V[1] = { ...N[0][1], ...(kind === 'conf' ? { files: [], option: {}, points: { L: [], R: [], T: [], B: [] } } : { fields: {} }) };
    N.forEach(([n, s], i) => {
      if (!i) return;
      const { key, side, ...q } = s, o = V[P[i + 1] ?? 1];
      let v = has(s, 'kind') ? (s.kind === '[' ? [] : {}) : has(s, 'value') ? s.value : null;
      if (n === 'file') (o[s.list ?? 'files'] ||= []).push(s.name);
      else if (n === 'option') (o.option ||= {})[key] = v;
      else if (n === 'point') ((o.points ||= {})[side] ||= []).push(q);
      else if (n === 'field') (o.fields ||= {})[key] = v = q;
      else if (n === 'variant') (o.options ||= []).push(Object.keys(s).length === 1 && has(s, 'value') ? s.value : { ...s });
      else if (Array.isArray(o)) o.push(v); else o[key] = v;
      V[i + 1] = v;
    });
    return out;
  }
  function byClass(recs) {
    const m = new Map();
    let cur = null;
    for (const r of recs) if (r.op === 'main') { cur = null; if (r.group != null) m.set(r.group, cur = []); } else cur?.push(r);
    return m;
  }
  return { unpack, obj, byClass, Refuse, NAMES, SIDES, CL, BY_ID, has };
}

const __DESC = makeDescRead([{"id":86,"name":"desc","slots":["type","portable_id","platform","category","caption","label","visual","resize","bus","doc","free","sub","title","dynamic"]},{"id":87,"name":"file","slots":["name","list"]},{"id":88,"name":"point","slots":["side","name","type","visible"]},{"id":89,"name":"option","slots":["key","value","kind"]},{"id":90,"name":"field","slots":["key","label","type","default","description","min","max","none","by","catalog","ide","when"]},{"id":91,"name":"variant","slots":["value","label"]},{"id":92,"name":"item","slots":["key","value","kind"]}], { decode });

const LANG = { uk: {
  brand: 'Sota SK', signin_sub: 'Увійдіть у свій обліковий запис', remember: 'Запамʼятати мене', first: 'Задайте імʼя й пароль адміністратора', user: 'Імʼя',
  password: 'Пароль', signin: 'Увійти', create: 'Створити', bad: 'Хибне імʼя або пароль', short: 'Імʼя: a–z, 0–9; пароль від 6 символів',
  again: 'Повтор пароля', signup: 'Зареєструватися', join_sent: 'Заявку надіслано — чекайте підтвердження адміністратора', join_taken: 'Імʼя зайняте',
  join_full: 'Забагато заявок — зверніться до адміністратора', join_wait: 'Обліковий запис чекає підтвердження',
  wait: 'Зачекайте секунду й повторіть', footer: 'Sota SK · відкрите ПЗ', logout: 'Вийти', guest: 'гість', enter: 'Увійти',
  open: 'Захист вимкнено: пристрій відкритий усім у мережі.', protect: 'Задати пароль', protect_open: 'Пристрій відкритий усім — задати пароль', net: 'Мережа Wi-Fi', ssid: 'Назва мережі',
  scan: 'Знайти мережі', connect: 'Підключити', joining: 'Підключаюсь до {0}…', net_direct: 'Ви підключені до пристрою напряму — мережа {0}', lost: 'Немає звʼязку з пристроєм', dev_net: 'пристрою', lost_hint: 'Перевірте, що цей телефон чи компʼютер підключений до мережі {0}. Щойно пристрій відповість, сторінка продовжить сама', lost_try: 'Якщо пароль правильний, пристрій уже в мережі {0} — підключіть цей телефон чи компʼютер до {0}. Якщо ні — за хвилину знову зʼявиться мережа {1}: підключіться до неї, і сторінка продовжить сама', failed_to: 'Не вдалося підключитись до {0}: неправильний пароль або слабкий сигнал. Перевірте пароль і спробуйте ще раз — нічого не змінено', why_1: 'Пароль до {0} не підійшов. Перевірте його і спробуйте ще раз — нічого не змінено', why_2: 'Мережу {0} не знайдено: роутер вимкнений чи далеко. Перевірте і спробуйте ще раз — нічого не змінено', why_3: '{0} не відповіла — схоже, слабкий сигнал. Піднесіть пристрій ближче до роутера і спробуйте ще раз — нічого не змінено', show_pass: 'Показати пароль', hide_pass: 'Сховати пароль', net_next: 'Далі', trying: 'Перевіряю підключення… (до 40 с)', joined: 'Підключено й збережено',
  failed: 'Не вдалося підключитись — пароль не збережено, пристрій повернувся до попередньої мережі',
  net_step: 'Підключіть до мережі', net_skip: 'До вікна входу', net_owner: 'Мережу змінює власник пристрою', net_off: 'не підключено', net_unset: 'немає налаштувань', net_ap: 'точка доступу', net_none: 'Мереж не знайдено', net_again: 'Шукати ще раз',
  gone: 'Пристрій не відповідає: якщо він уже в іншій мережі, шукайте його там', online: 'Підключено до', offline: 'Немає мережі',
  ap: 'працює власна точка доступу', pick: 'Виберіть мережу',
  sig0: 'немає сигналу', sig1: 'дуже слабкий сигнал',
  sig2: 'слабкий сигнал', sig3: 'добрий сигнал', sig4: 'відмінний сигнал', noapps: 'Застосунків ще немає', denied: 'Немає прав', missing: 'не встановлено — до маркетплейсу', baduser: 'Не прийнято. Імʼя й роль — малі латинські літери, цифри, _ чи -; пароль — від 6 знаків. Себе видалити не можна.',
  app_wifi: 'Мережа', app_filemanager: 'Файли', app_sotaide: 'Редактор', app_options: 'Налаштування', app_panel: 'Панель керування',
  empty: 'Порожньо', options: 'Налаштування', users: 'Користувачі', rights: 'Права', role: 'Роль', add: 'Додати', del: 'Видалити', save: 'Зберегти', saved: 'Збережено',
  find: 'Шукати мережі', hidden_net: 'Прихована мережа…', address: 'Адреса', panel: 'Панель керування', led: 'Світлодіод', button: 'Кнопка', pressed: 'натиснута', adc: 'Аналоговий вхід', win_tab: 'Відкрити окремою вкладкою', win_left: 'Ліва панель', win_right: 'Права панель', win_max: 'На весь екран / назад', win_close: 'Закрити', nolink: 'Пристрій не відповів — перевірте звʼязок і повторіть', nocookie: 'Сеанс не втримався — увійдіть ще раз. Якщо повторюється, дозвольте куки для цієї адреси', theme: 'Тема', th_light: 'Світла', th_dark: 'Темна', th_auto: 'Авто', home: 'На робочий стіл' },
en: {
  brand: 'Sota SK', signin_sub: 'Sign in to your account', remember: 'Remember me', first: 'Set the administrator name and password', user: 'Name',
  password: 'Password', signin: 'Sign in', create: 'Create', bad: 'Wrong name or password', short: 'Name: a–z, 0–9; password from 6 characters',
  again: 'Repeat password', signup: 'Sign up', join_sent: 'Request sent', join_taken: 'Name taken',
  join_full: 'Too many requests', join_wait: 'Awaiting approval',
  wait: 'Wait a second and try again', footer: 'Sota SK · open source', logout: 'Sign out', guest: 'guest', enter: 'Sign in',
  open: 'Protection is off: the device is open to everyone on the network.', protect: 'Set a password', protect_open: 'Device is open to everyone — set a password', net: 'Wi-Fi network', ssid: 'Network name',
  scan: 'Find networks', connect: 'Connect', joining: 'Connecting to {0}…', net_direct: 'You are connected to the device directly — network {0}', lost: 'No connection to the device', dev_net: 'device', lost_hint: 'Check that this phone or computer is connected to the {0} network. As soon as the device answers, the page will continue by itself', lost_try: 'If the password was right, the device is already on {0} — connect this phone or computer to {0}. If not, the {1} network will appear again in a minute: connect to it and the page will continue by itself', failed_to: 'Could not connect to {0}: wrong password or weak signal. Check the password and try again — nothing was changed', why_1: 'The password for {0} did not work. Check it and try again — nothing was changed', why_2: 'Network {0} was not found: the router is off or too far. Check it and try again — nothing was changed', why_3: '{0} did not answer — the signal seems weak. Move the device closer to the router and try again — nothing was changed', show_pass: 'Show password', hide_pass: 'Hide password', net_next: 'Next', trying: 'Checking the connection… (up to 40 s)', joined: 'Connected and saved',
  failed: 'Could not connect — nothing saved, the device went back to its previous network',
  net_step: 'Connect to a network', net_skip: 'Back to sign-in', net_owner: 'The device owner changes the network', net_off: 'not connected', net_unset: 'not set up', net_ap: 'access point', net_none: 'No networks found', net_again: 'Search again',
  gone: 'The device does not answer: if it already joined another network, look for it there', online: 'Connected to', offline: 'No network',
  ap: 'own access point is on', pick: 'Choose a network',
  sig0: 'no signal', sig1: 'very weak signal',
  sig2: 'weak signal', sig3: 'good signal', sig4: 'excellent signal', noapps: 'No applications yet', denied: 'No rights', missing: 'not installed — to the marketplace', baduser: 'Rejected. Name and role: lowercase latin letters, digits, _ or -; password: 6+ characters. You cannot delete yourself.',
  app_wifi: 'Network', app_filemanager: 'Files', app_sotaide: 'Editor', app_options: 'Settings', app_panel: 'Control panel',
  empty: 'Empty', options: 'Settings', users: 'Users', rights: 'Rights', role: 'Role', add: 'Add', del: 'Delete', save: 'Save', saved: 'Saved',
  find: 'Find networks', hidden_net: 'Hidden network…', address: 'Address', panel: 'Control panel', led: 'LED', button: 'Button', pressed: 'pressed', adc: 'Analog input', win_tab: 'Open in a new tab', win_left: 'Left panel', win_right: 'Right panel', win_max: 'Maximize / restore', win_close: 'Close', nolink: 'The device did not answer — check the connection and try again', nocookie: 'The session was not kept — sign in again. If it repeats, allow cookies for this address', theme: 'Theme', th_light: 'Light', th_dark: 'Dark', th_auto: 'Auto', home: 'To the desktop' } };
let lang = 'uk';
try { lang = localStorage.getItem('lang') || 'uk'; } catch (e) {   }
const t = (s) => (typeof s === 'string' && s[0] === '@' ? (LANG[lang] || LANG.uk)[s.slice(1)] ?? s : s ?? '');
const BRAND = document.querySelector('meta[name="sota:brand"]')?.content || '', NAME = BRAND || LANG.uk.brand;
for (const l of Object.values(LANG)) { l.footer = l.footer.replace(l.brand, NAME); l.brand = NAME; }
{
  const own = () => { const v = document.title.replace(/(^|— )Sota (?!OS$)[A-Z]{2,3}$/, (x, a) => a + NAME); if (v !== document.title) document.title = v; };
  own();
  const el0 = document.querySelector('title');
  if (el0) new MutationObserver(own).observe(el0, { childList: true, characterData: true, subtree: true });
}
const BOARD = document.querySelector('meta[name="sota:board"]')?.content || '';
for (const l of Object.values(LANG)) l.board = BOARD;

const CSS = `*{box-sizing:border-box}html,body{height:100%;margin:0}body{font:14px/1.45 system-ui,sans-serif;color:var(--text);background:var(--bg)}
html:root{--bg:#0a0c10;--bg-2:#0a0c10;--surface:#0a0c10;--surface-2:#12151b;--border:#1a1e26;--border-2:#2a303b;--text:#c8cdd8;--text-2:#7d8696;--text-3:#555d6e;--accent:#4f8ef7;--accent-2:#7fb0ff;--accent-weak:rgba(79,142,247,.14);--accent-ink:#fff;--ok:#3ecf8e;--warn:#f5a623;--warn-weak:rgba(245,166,35,.1);--danger:#f25757;--danger-weak:rgba(242,87,87,.1);--shadow:rgba(0,0,0,.45);--hover:rgba(255,255,255,.06);--grid:#12161d;--paper:#0a0c10;color-scheme:dark;background:var(--bg)}
html[data-theme=light]{--bg:#eef1f0;--bg-2:#e6eae9;--surface:#eef1f0;--surface-2:#fff;--border:#d7dcdd;--border-2:#c4cbcc;--text:#181d21;--text-2:#5a646a;--text-3:#8a939a;--accent:#2f6b5a;--accent-2:#2f6b5a;--accent-weak:rgba(47,107,90,.12);--ok:#2f9e6b;--warn:#b06321;--warn-weak:rgba(176,99,33,.12);--danger:#a23a31;--danger-weak:rgba(162,58,49,.1);--shadow:rgba(20,30,28,.14);--hover:rgba(0,0,0,.05);--grid:#dde2e3;--paper:#fff;color-scheme:light}
body{-webkit-user-select:none;user-select:none}input,textarea,select,[contenteditable]:not([contenteditable=false]),[contenteditable]:not([contenteditable=false]) *{-webkit-user-select:text;user-select:text}
html .sota-wrap.sota-grid-host{overflow:hidden auto;scrollbar-width:thin;scrollbar-color:var(--border-2) transparent}.hasbar body{position:relative;margin-top:40px;height:calc(100% - 40px)}.hasbar .sota-wrap.sota-grid-host{height:calc(100vh - 40px)}.hasbar .wins{top:40px}.sysbar,.sysbar *{box-sizing:border-box}.sysbar{position:fixed;z-index:30;left:0;right:0;top:0;height:40px;display:flex;align-items:center;padding:0 8px;background:var(--bg);border-bottom:1px solid var(--border);font:13px/1 system-ui,sans-serif;color:var(--text-2)}.sb-tray{display:flex;align-items:center;height:100%}.sb-tray:empty{display:none}#sbtray>.sota-wrap.sota-grid-host{width:82px;height:40px;overflow:visible}.sb-tray:not(:empty)+.sb-user{margin-left:0}.sysbar button{display:flex;align-items:center;gap:8px;height:28px;padding:0 8px;border:0;border-radius:4px;background:none;color:inherit;font:inherit;cursor:pointer}.sysbar button:hover{background:var(--hover);color:var(--text)}.sb-home b{font-weight:600;color:var(--text)}.sb-app{display:flex;align-items:center;justify-content:center;width:20px;height:20px;border:1px solid var(--border-2);border-radius:5px;color:var(--text);font-style:normal;font-weight:500;font-size:11px}.sb-home>svg{display:none;width:20px;height:20px;padding:2px}.sb-home:hover>svg{display:block}.sb-home:hover .sb-app{display:none}.sota-px{display:block;flex:none;color:color-mix(in srgb,var(--accent) 45%,var(--text-2))}.sota-px path{animation:sota-px-i 1.5s ease-in-out infinite both}.sota-px path.o{animation-name:sota-px-o}@keyframes sota-px-i{0%,100%{opacity:.4}50%{opacity:1}}@keyframes sota-px-o{0%,100%{opacity:.15}50%{opacity:.45}}@media (prefers-reduced-motion:reduce){.sota-px path{animation:none}}.sb-app svg{width:14px;height:14px}.icon span svg{width:24px;height:24px}.wico{display:inline-flex;vertical-align:-2px;margin-right:6px}.wico:empty{display:none}.wico svg{width:13px;height:13px}.sb-logo{width:22px;height:22px;color:var(--text)}.sb-user{margin-left:auto}.sb-ava{overflow:hidden;display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:var(--accent-weak);color:var(--accent-2);font-style:normal;font-weight:600;font-size:11px}.sb-ava img{width:100%}.sb-menu{position:absolute;right:8px;top:38px;width:200px;padding:4px;background:var(--surface-2);border:1px solid var(--border-2);border-radius:6px;box-shadow:0 10px 30px var(--shadow)}.sb-who{display:flex;align-items:center;gap:6px;padding:8px;border-bottom:1px solid var(--border);color:var(--text-3);font-size:12px;white-space:nowrap}.sb-who>span{min-width:0;overflow:hidden;text-overflow:ellipsis}.sb-menu .sb-gear{margin-left:auto;display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:4px;background:none;color:var(--text-2);cursor:pointer;flex:0 0 auto}.sb-menu .sb-gear svg{width:18px;height:18px;stroke-width:2}.sb-menu .sb-gear:hover{background:var(--hover);color:var(--text)}.sb-cap{padding:10px 8px 6px;font-size:10px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3)}.sb-themes{display:flex;gap:2px;padding:0 4px 6px;border-bottom:1px solid var(--border)}.sysbar .sb-themes button{flex:1;flex-direction:column;gap:5px;height:auto;padding:7px 2px;font-size:11px}.sysbar .sb-themes .on{background:var(--accent-weak);color:var(--accent-2)}.sysbar .sb-out{width:100%;margin-top:4px}
.split{display:flex;height:100%}.fill{width:100%;height:100%}.grow{flex:1}.col{display:flex;flex-direction:column}.center{align-items:center;justify-content:center;text-align:center}
#desk::after{content:'';position:absolute;inset:0;pointer-events:none;opacity:.45;background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:24px 24px}
.clock{position:absolute;left:32px;bottom:32px;color:var(--text-2)}.clock b{display:block;font:300 32px ui-monospace,monospace;font-variant-numeric:tabular-nums}.clock i{font-style:normal;font-size:13px;color:var(--text-3)}
.pane{background:var(--bg);border-left:1px solid var(--border)}.barbg{background:var(--bg);border-bottom:1px solid var(--border)}.sota-grid-cell>.inp,.sota-grid-cell>.btn,.sota-grid-cell>.list,.sota-grid-cell>.chart,.sota-grid-cell>.lamp,.sota-grid-cell>.swl{margin:4px;width:auto}.sota-grid-host>.sota-grid-cell>.slider{flex:0 0 auto;width:auto;margin:auto 4px}.sota-grid-host>.sota-grid-cell>.switch{flex:0 0 auto;align-self:flex-start;margin:auto 4px}.sota-cg-widget-content>.switch{flex:0 0 auto;align-self:center;width:34px!important;height:18px!important;margin:0 4px!important}.sota-grid-host>.sota-grid-cell>input.inp,.sota-grid-host>.sota-grid-cell>select{flex:0 0 auto;width:auto;margin:auto 4px}.sota-cg-widget-content>input.inp,.sota-cg-widget-content>select{flex:1 1 0;align-self:center;min-width:0;width:auto!important;height:auto!important;margin:0 4px!important}.sota-grid-host>.sota-grid-cell>.icon96{flex:0 0 96px}.mid{display:flex;align-items:center}.small{font-size:12px;line-height:1.25}.right{justify-content:flex-end;text-align:right}.tc{justify-content:center;text-align:center}.warnbtn{background:var(--warn-weak);border-color:transparent;color:var(--warn);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.title-s{font-weight:600}.osn,.osv,.osb{display:flex;justify-content:flex-end;margin-right:16px;white-space:nowrap}.osn{align-items:flex-end;font-size:10px;font-weight:600;letter-spacing:.28em;text-transform:uppercase;color:var(--text-2)}.osv,.osb{align-items:flex-start;font:10px ui-monospace,monospace;letter-spacing:.12em;color:var(--text-3)}

.title{font-size:20px;font-weight:600}.muted{color:var(--text-2);font-size:13px}.form>*{margin-bottom:12px}.err{color:var(--danger);font-size:13px;min-height:20px}.sota-grid-cell>.err{margin:0 4px}.sota-missing{display:none}.sota-missbar{position:fixed;inset:auto 0 0;z-index:99999;padding:4px 8px;background:var(--bg);border-top:1px solid var(--border)}.form>.muted:first-child{text-align:center;margin-bottom:20px}
.dd{position:relative}.ddh{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:1px solid var(--border);border-radius:4px;background:none;font:inherit;text-align:left;cursor:pointer;color:inherit;outline:0}.dd.open .ddh,.ddh:focus{border-color:var(--accent)}.dd ul{position:absolute;z-index:5;left:0;right:0;top:calc(100% + 4px);margin:0;padding:4px;list-style:none;background:var(--surface-2);border:1px solid var(--border-2);border-radius:6px;box-shadow:0 10px 30px var(--shadow);max-height:264px;overflow:auto}.dd li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:4px;cursor:pointer}.dd li:hover{background:var(--hover)}.dd li.on{background:var(--accent-weak)}.nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.caret{color:var(--text-3);font-size:12px}.lock{display:inline-flex;color:var(--text-3)}.bars{display:inline-flex;align-items:flex-end;gap:2px;height:14px;flex:none}.bars i{width:3px;border-radius:1px;background:var(--border-2)}.bars i:nth-child(1){height:5px}.bars i:nth-child(2){height:8px}.bars i:nth-child(3){height:11px}.bars i:nth-child(4){height:14px}.bars i.on{background:var(--accent)}.st{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mark svg{display:block;width:100%;height:100%;overflow:visible}.mark path{stroke:currentColor;stroke-width:1.2;stroke-linejoin:round;fill-opacity:var(--fo,1)}.mark .lt{fill:var(--paper)}.mark .dk{fill:currentColor}.mark text{font:700 21px Arial,Helvetica,sans-serif;text-anchor:middle;fill:currentColor}.mark text.on{fill:var(--paper)}.icon96{width:96px;height:96px;margin:0 auto;flex:0 0 96px;color:var(--text)}.hero path{stroke-width:.4}.hero{position:absolute;left:50%;top:46%;width:min(61%,453px);aspect-ratio:1;transform:translate(-50%,-50%);color:var(--text-2);pointer-events:none;--fo:.65}html[data-theme=light] .hero{color:var(--text)}.anim path{stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;fill-opacity:0;animation:mdraw 2.4s ease-in-out forwards,mfill .9s 2.3s ease forwards}.anim .dk{animation-delay:.4s,2.7s}.anim text{opacity:0;animation:mshow .8s 3.3s ease forwards}@keyframes mdraw{to{stroke-dashoffset:0}}@keyframes mfill{to{fill-opacity:var(--fo,1)}}@keyframes mshow{to{opacity:1}}@media(prefers-reduced-motion:reduce){.anim *{animation:none!important;stroke-dashoffset:0!important;fill-opacity:var(--fo,1)!important;opacity:1!important}}
.inp,select{width:100%;padding:8px 10px;border:1px solid var(--border);border-radius:4px;font:inherit;background:none;color:var(--text);outline:0}.inp:hover,select:hover{border-color:var(--border-2)}.inp:focus,select:focus{border-color:var(--accent)}.inp::placeholder{color:var(--text-3)}select option{background:var(--surface-2)}select.lang{width:auto;align-self:flex-start}
.btn{padding:8px 14px;border:1px solid var(--border-2);border-radius:4px;background:none;color:var(--text);font:inherit;cursor:pointer;outline:0}.btn:hover{background:var(--hover)}.btn:focus-visible{border-color:var(--accent)}.btn:active{transform:scale(.98)}.primary{background:var(--accent-weak);border-color:transparent;color:var(--accent-2)}.primary:hover{background:var(--accent-weak);border-color:var(--accent)}
.btn.ok{background:color-mix(in srgb,var(--ok) 62%,#000);border-color:transparent;color:#fff;font-weight:600}
.btn.ok:hover{background:color-mix(in srgb,var(--ok) 72%,#000)}
.btn.danger{color:var(--danger)}
.btn.danger:hover{background:var(--danger);border-color:var(--danger);color:#fff}
.h.err{color:var(--danger)}
.foot{border-top:1px solid var(--border);padding-top:12px;text-align:center;font-size:12px;color:var(--text-3)}.card{max-width:420px;margin:32px auto;background:var(--bg);border:1px solid var(--border);border-radius:6px;padding:24px}
.desk{height:100%;display:flex;flex-direction:column;position:relative}.bar{display:flex;gap:12px;align-items:center;padding:8px 16px;background:var(--bg);border-bottom:1px solid var(--border)}
.bar b{flex:1}.warn{background:var(--warn-weak);color:var(--warn);padding:8px 16px;font-size:13px}.icons{flex:1;position:relative;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px;padding:20px}
.icon{width:88px;padding:10px 4px 8px;border-radius:6px;text-align:center;cursor:pointer;font-size:12px;color:var(--text-2)}.icon:hover{background:var(--hover);color:var(--text)}.icon span{display:flex;align-items:center;justify-content:center;width:44px;height:44px;margin:0 auto 6px;border:1px solid var(--border-2);border-radius:8px;color:var(--text);font:500 18px/42px system-ui}
.win{position:absolute;left:8%;top:6%;width:84%;height:84%;background:var(--bg);border:1px solid var(--border-2);border-radius:6px;box-shadow:0 10px 40px var(--shadow);display:flex;flex-direction:column}
.win header{position:relative;display:flex;align-items:center;flex:none;height:32px;padding:0 4px;border-bottom:1px solid var(--border);touch-action:none;user-select:none}.win header b{position:absolute;left:96px;right:96px;text-align:center;pointer-events:none;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wb{display:flex;align-items:center;justify-content:center;width:26px;height:24px;padding:0;border:0;border-radius:4px;background:none;color:var(--text-3);cursor:pointer}.wb:hover{background:var(--hover);color:var(--text)}.wb.x:hover{background:var(--danger-weak);color:var(--danger)}.wsides{display:flex;margin-left:auto}.side[hidden]{display:none}.side .f{stroke:none}.side.on .f{fill:currentColor}.sb-sides{display:flex;margin-left:auto}.sb-sides~.sb-user{margin-left:6px}.sb-side{display:flex;align-items:center;justify-content:center;width:28px;height:26px;padding:0;border:0;border-radius:4px;background:none;color:var(--text-3);cursor:pointer}.sb-side:hover{background:var(--hover);color:var(--text)}.win.closing{opacity:.55;pointer-events:none;transition:opacity .2s}.win.low iframe{pointer-events:none}.win iframe{flex:1;min-height:0;border:0;border-radius:0 0 6px 6px;background:var(--bg);color-scheme:normal}
.rh{position:absolute;z-index:1;touch-action:none}.rh.n,.rh.s{left:8px;right:8px;height:6px;cursor:ns-resize}.rh.n{top:-3px}.rh.s{bottom:-3px}.rh.e,.rh.w{top:8px;bottom:8px;width:6px;cursor:ew-resize}.rh.e{right:-3px}.rh.w{left:-3px}.rh.ne,.rh.nw,.rh.se,.rh.sw{width:12px;height:12px}.rh.ne{right:-3px;top:-3px;cursor:nesw-resize}.rh.sw{left:-3px;bottom:-3px;cursor:nesw-resize}.rh.nw{left:-3px;top:-3px;cursor:nwse-resize}.rh.se{right:-3px;bottom:-3px;cursor:nwse-resize}
.wins [data-fit]{top:0!important;height:100%!important;border-radius:0}.wins [data-fit=max]{left:0!important;width:100%!important}.wins [data-fit=l]{left:0!important;width:50%!important}.wins [data-fit=r]{left:50%!important;width:50%!important}[data-fit]>.rh{display:none}.wsnap{position:absolute;z-index:99998;background:var(--accent-weak);border:1px solid var(--accent);pointer-events:none}
.list{border:1px solid var(--border);border-radius:4px;overflow:auto}.list .row{display:flex;align-items:center;gap:10px;padding:7px 10px;cursor:pointer}.list .row:hover{background:var(--hover)}.list .row.on{background:var(--accent-weak);color:var(--accent-2)}.list .lock{color:var(--text-3);display:flex}.level{display:inline-flex;vertical-align:middle}.mid>.level{margin-left:8px}.scroll{overflow:auto}

.circ{position:absolute;inset:0;overflow:hidden;pointer-events:none;--c1:#3f9aa8;--c2:#7477b8;--l1:#4db8c8;--l2:#8a8dda}html[data-theme=light] .circ{--c1:#3a8f9c;--c2:#6b6aae;--l1:#0e9bb5;--l2:#6f5fd6}.circ svg{display:block;width:100%;height:100%}.circ path{fill:none;stroke-linejoin:round;stroke-linecap:round}.cg{stroke:var(--grid)}.circ .cm{stroke:var(--border-2);fill:var(--hover)}.cl{opacity:.32}.cf{filter:drop-shadow(0 0 2px var(--l1));opacity:.7}.cf .c1{stroke:var(--l1);color:var(--l1)}.cf .c2{stroke:var(--l2);color:var(--l2)}.cc{stroke-width:1;opacity:.6}.ct{font:400 6.5px ui-monospace,monospace;letter-spacing:1.2px;fill:currentColor;stroke:none;opacity:.65}.cx{stroke-width:.6;stroke-dasharray:5 2 2 2 9 3 4 2;opacity:.4}.circ .cd{stroke:none;fill:currentColor;opacity:.7}.c1{stroke:var(--c1);color:var(--c1)}.c2{stroke:var(--c2);color:var(--c2)}.cs{stroke-width:1.6;opacity:.6;stroke-dasharray:.07 2;stroke-dashoffset:.07;animation:csig linear infinite}@keyframes csig{0%{stroke-dashoffset:.07}40%,100%{stroke-dashoffset:-1}}@media(prefers-reduced-motion:reduce){.cs{display:none}}.circ.soft .cb{opacity:.4}.circ.soft .cm{opacity:.55}.circ.soft .cc{opacity:.45}.circ.soft .ct{opacity:.5}
.slider{width:100%;height:20px;-webkit-appearance:none;appearance:none;background:none;cursor:pointer;outline:0}.slider::-webkit-slider-runnable-track{height:2px;background:var(--border-2)}.slider::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;margin-top:-5px;border-radius:50%;background:var(--accent)}.slider::-moz-range-track{height:2px;background:var(--border-2)}.slider::-moz-range-thumb{width:12px;height:12px;border:0;border-radius:50%;background:var(--accent)}
.swl{display:inline-flex;align-items:center;gap:8px;cursor:pointer;user-select:none;color:var(--text-2)}.switch{-webkit-appearance:none;appearance:none;position:relative;flex:none;width:34px;height:18px;margin:0;border:1px solid var(--border-2);border-radius:9px;background:none;cursor:pointer;outline:0;transition:.15s}.switch::before{content:'';position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:var(--text-3);transition:.15s}.switch:checked{border-color:var(--accent);background:var(--accent-weak)}.switch:checked::before{left:18px;background:var(--accent)}
.lamp{display:flex;align-items:center;gap:8px;color:var(--text-2)}.lamp i{width:10px;height:10px;border-radius:50%;border:1px solid var(--border-2)}.lamp.on{color:var(--text)}.lamp.on i{background:var(--ok);border-color:var(--ok);box-shadow:0 0 8px var(--ok)}.chart{position:relative;display:flex;min-height:96px;padding:26px 12px 10px 0;border:1px solid var(--border);border-radius:6px;background:var(--surface);color:var(--accent)}.ch-ax{display:flex;flex-direction:column;justify-content:space-between;width:40px;padding-right:7px;text-align:right;font:10px ui-monospace,monospace;color:var(--text-3)}.ch-ax i{font-style:normal;height:0;line-height:0}.ch-plot{position:relative;flex:1;min-width:0}.chart line{stroke:var(--border);vector-effect:non-scaling-stroke}.chart line:nth-child(2n){opacity:.55}.chart path{fill:var(--accent-weak)}.chart polyline{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}.chart polyline.ch-t{stroke:var(--warn);stroke-width:1.4;stroke-dasharray:5 4}.chart b em{margin-left:6px;color:var(--warn);font-style:normal}.chart u{position:absolute;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px var(--accent-weak)}.chart svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.chart b{position:absolute;right:12px;top:6px;color:var(--text);font:500 13px ui-monospace,monospace;font-variant-numeric:tabular-nums}.tag{font-weight:600;justify-content:center;color:var(--text-2)}.wins{position:fixed;inset:0;pointer-events:none;z-index:20}.wins .win{pointer-events:auto}.hide{display:none}textarea.inp{font:12px/1.5 ui-monospace,monospace;resize:vertical}.page{max-width:520px;margin:0 auto;padding:20px 16px}.h{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text-3);display:flex;align-items:flex-end;margin:0 4px;padding:0 0 6px;border-bottom:1px solid var(--border)}.line{display:flex;gap:8px;align-items:center}.line>*{flex:1}.line>.btn{flex:0 0 auto;width:auto}.line>.btn.primary{flex:1}.warn.line{display:flex}.warn .btn{padding:4px 10px}
@media(max-width:639px){.sb-user span{display:none}.pane{border:0}.wins .win{left:0!important;top:0!important;width:100%!important;height:100%!important;border:0;border-radius:0}.rh{display:none}}`;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const txt = async (r) => (await r.text()).trim();
const fetchFile = (path, o) => fetch(path, { credentials: 'same-origin', ...o });
let apiImpl = fetchFile;
const api = (path, o) => apiImpl(path, o);
const REMOTE = (() => {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('broker')) {
      const c = Object.fromEntries(['broker', 'box', 'user', 'pass', 'key'].map((k) => [k, q.get(k) || '']));
      if (c.broker && c.box) localStorage.setItem('plc-remote', JSON.stringify(c)); else localStorage.removeItem('plc-remote');
      for (const k of ['broker', 'box', 'user', 'pass', 'key']) q.delete(k);
      history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
    }
    return JSON.parse(localStorage.getItem('plc-remote') || 'null');
  } catch (e) { return null; }
})();

const VER = new URL(import.meta.url).search;
export const CLASSES = {};
const def = (id, name, slots, events, points, impl) => { CLASSES[id] = { id, name, slots, events, points, ...impl }; };
const host = (n) => { const p = n.v.in; return n.parent || (p && p.ref ? n.g.nodes[p.ref]?.el : null) || document.body; };
let missT, missBar;
const missTell = () => {
  const ks = [...new Set([...document.querySelectorAll('.sota-missing:not(#desk *,[style*="y: none"] *)')].map((e) => e.dataset.cls))];
  missBar?.remove(); missBar = null; missT = ks.length && setTimeout(missTell, 2e3);
  if (!window.onsotamissing?.(ks) && ks.length) {
    const b = missBar = document.body.appendChild(el('div', 'sota-missbar'));
    ks.forEach((k, i) => { b.append(i ? ', ' : ''); b.appendChild(el('a', '', `«${k}»`)).href = '/market#' + k; });
    b.append(' ' + t('@missing'));
  }
};
const missSoon = () => { clearTimeout(missT); missT = setTimeout(missTell, 50); };
const missing = (at, k) => {
  const a = at.appendChild(el('a', 'sota-missing', k)); a.href = '/market#' + k; a.dataset.cls = k;
  missSoon();
  return a;
};
const node = (n, slot) => { const r = n.v[slot]; return r && r.ref !== undefined ? n.g.nodes[r.ref] : null; };

const MARK = '<svg viewBox="0 0 64 64" role="img" aria-label="Sota">'
  + '<path class="lt" pathLength="1" d="M15 4H49L55.25 16.5H37.5L26 44H7L1 32Z"/>'
  + '<path class="dk" pathLength="1" d="M56.75 19.5L63 32L49 60H15L8.25 46.5H27.55L38.85 19.5Z"/>'
  + '<text x="20.6" y="29.4">S</text><text class="on" x="43.8" y="49.6">K</text></svg>';
const level = (r) => (r >= -55 ? 4 : r >= -65 ? 3 : r >= -75 ? 2 : r >= -85 ? 1 : 0);
const bars = (r) => { const b = el('span', 'bars'), l = level(r); for (let i = 1; i <= 4; i++) b.appendChild(el('i', i <= l ? 'on' : '')); b.title = t('@sig' + l); return b; };
const WI = (d) => `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">${d}</svg>`;
const W_MAX = WI('<path d="M3 3h10v10H3z"/>'), W_RST = WI('<path d="M5 5V2h9v9h-3M2 5h9v9H2z"/>'),
  W_CLO = WI('<path d="M3.5 3.5l9 9m0-9l-9 9"/>'), W_TAB = WI('<path d="M7 3H3v10h10V9M9 3h4v4m0-4L7 9"/>');
const W_L = WI('<path d="M2 3h12v10H2zM6 3v10"/><path class="f" d="M2.700 3.700h2.600v8.600H2.700z"/>'), W_R = WI('<path d="M2 3h12v10H2zM10 3v10"/><path class="f" d="M10.700 3.700h2.600v8.600h-2.600z"/>');
function sideButtons(box, win, cls) {
  const made = {};
  const look = () => {
    let P = null;
    try { P = win().__plcPanels; } catch (e) {   }
    const has = P ? P.has() : {};
    for (const [side, icon, label] of [['left', W_L, '@win_left'], ['right', W_R, '@win_right']]) {
      if (!made[side]) {
        const b = made[side] = box.appendChild(el('button', cls + ' side'));
        b.innerHTML = icon; b.title = t(label); b.dataset.side = side; b.hidden = true;
        b.onclick = () => { try { b.classList.toggle('on', win().__plcPanels.toggle(side)); } catch (e) {   } };
      }
      made[side].hidden = !has[side];
      if (P) made[side].classList.toggle('on', P.shown(side));
    }
  };
  look();
  let n = 0;
  const again = setInterval(() => { if (!box.isConnected) return clearInterval(again); if (++n <= 60 || n % 5 === 0) look(); }, 1000);
  setTimeout(look, 300);
  return look;
}
function grab(e, move, up) {
  e.target.setPointerCapture(e.pointerId);
  addEventListener('pointermove', move);
  addEventListener('pointerup', () => { removeEventListener('pointermove', move); if (up) up(); }, { once: true });
  e.preventDefault();
}
const LABELS = {};
const appTitle = (name) => LABELS[name] || (LANG[lang] || LANG.uk)['app_' + name] || name;
const PX_GROUPS = [[12], [7, 17], [6, 13, 16], [8, 11, 18], [1, 19], [3, 22], [14, 15], [5, 23], [2], [9], [10], [21]];
const pxCell = (i) => { const x = (i % 5) * 4, y = Math.floor(i / 5) * 4; return `M${x + 1} ${y}h1a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1a1 1 0 0 1 1-1z`; };
const pixels = () => '<svg class="sota-px" viewBox="0 0 19 19" fill="currentColor" aria-hidden="true">' + PX_GROUPS.map((g, k) =>
  `<path d="${g.map(pxCell).join('')}" class="${k >= 4 ? 'o' : 'i'}" style="animation-delay:${(Math.random() * 1.5).toFixed(2)}s;animation-duration:${(1 + Math.random()).toFixed(2)}s"/>`).join('') + '</svg>';
window.__sotaPixels = pixels;
const ICONS = {}, APP_ICON = { sotaide: 'logic', options: 'settings', devices: 'server', market: 'components', panel: 'monitor', filemanager: 'folder', wifi: 'browser' };
let iconLib = null;
const icons = () => iconLib ||= fetch('/index/main/icons.json' + VER).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
const appIcon = (name) => ICONS[name] || APP_ICON[name] || '';
const iconInto = (box, name, letter = true) => {
  const k = appIcon(name);
  box.textContent = letter ? (appTitle(name)[0] || '?').toUpperCase() : '';
  box.dataset.icon = k;
  if (k) return icons().then((l) => { if (box.dataset.icon === k && l[k]) box.innerHTML = l[k]; return l[k] || ''; });
  return Promise.resolve('');
};
const yes = (v) => !!v && v !== 'false' && v !== '0';

function say(n, text, cls) { if (!n) return; n.v.text = text; n.el.textContent = t(text); n.el.className = cls; }

const groups = {};
function emit(n, ev, arg) {
  for (const w of n.g.wires) if (w && w.sort === 0 && w.src === n.i && w.sp === ev) { const to = n.g.nodes[w.dst]; if (to?.c) CLASSES[to.c.id].call?.(to, w.dp, arg); }
}

export function run(bytes) {
  let g = null;
  for (let o = 0; o < bytes.length;) {
    const d = decode(bytes, o);
    if (!d) break;
    o += d.used;
    const r = d.rec;
    if (r.op === 'main') { g = isEmpty(r) ? null : (groups[r.group] ||= { name: r.group, nodes: [{ el: document.body, v: {} }], wires: [] }); continue; }
    if (!g) continue;
    if (r.op === 'CLASS') {
      const c = CLASSES[r.class], n = { g, i: g.nodes.length, c, v: {}, el: null };
      g.nodes.push(n);
      if (!c) { const at = r.pairs.find(([s]) => s === 0)?.[1]; if (at?.ref !== undefined) n.v.in = at; n.x = missing(host(n), r.class); continue; }
      for (const [s, v] of r.pairs) n.v[c.slots[s]] = v;
      c.make(n);
    } else if (r.op === 'WIRE') { g.wires[g.nodes.length] = r; g.nodes.push(null); }
    else if (r.op === 'CHANGE') { const n = g.nodes[r.ref]; if (n?.c) for (const [s, v] of r.pairs) { n.v[n.c.slots[s]] = v; n.c.set?.(n, n.c.slots[s]); } }
    else if (r.op === 'INVOKE') { const n = g.nodes[r.ref]; if (n?.c) n.c.call?.(n, r.point); }
    else if (r.op === 'UNMAKE') { const m = g.nodes[r.ref]; (m?.el || m?.x)?.remove(); g.nodes[r.ref] = null; g.wires[r.ref] = null; }
  }
  return g;
}

const RealWS = typeof WebSocket !== 'undefined' ? WebSocket : null;
const ASK = new Uint8Array([1, 0, 4, 0, 0]), NONE = new Uint8Array([1, 0, 0, 0]);
const hello = (path) => (path === '/~/dna' ? NONE : ASK);
const WHY = { 1: 400, 6: 403, 8: 507, 9: 404, 10: 401, 11: 401, 12: 409, 13: 502, 14: 409 };
let ownHub = null;
function makeHub() {
  const subs = new Map(), ears = new Map(), asks = new Map(), boots = new Set();
  let ws = null, up = false, tag = 0, wait = 1000, boot = null, pending = [], sess = null;
  const pkt = (t, path, bytes) => frame(path, bytes, t);
  const open = () => {
    if (ws || !RealWS) return;
    try { ws = new RealWS(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/~/ws`); } catch (e) { ws = null; return; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => { up = true; wait = 1000; for (const path of subs.keys()) ws.send(pkt(0, path, hello(path))); for (const r of pending.splice(0)) r(); };
    ws.onmessage = (m) => {
      const f = unframe(new Uint8Array(m.data));
      if (!f || f.way !== 'o') return;
      const path = f.topic, body = f.body, why = refusal(f);
      if (f.tag) {
        const r = asks.get(f.tag);
        asks.delete(f.tag);
        const res = why ? { ok: false, status: WHY[why] || 400, reason: why, bytes: body.slice() } : { ok: true, status: 200, bytes: body.slice() };
        if (r) { if (sess) { const s = sess; sess = null; s.then(() => r(res), () => r(res)); } else r(res); }
        return;
      }
      if (f.slots.has(ENV.ticket)) {
        const t = String(f.slots.get(ENV.ticket));
        sess = api('/~/cookie', { method: 'POST', body: Uint8Array.from(t.match(/../g) || [], (x) => parseInt(x, 16)) });
        return;
      }
      if (f.slots.has(ENV.boot)) {
        const id = (f.slots.get(ENV.boot) >>> 0).toString(16).padStart(8, '0');
        if (boot && boot !== id) for (const fn of boots) { try { fn(); } catch (e) { boots.delete(fn); } }
        boot = id;
        return;
      }
      if (why || path === '~') return;
      for (const fn of ears.get(path) || []) { try { fn(body); } catch (e) { ears.get(path).delete(fn); } }
      for (const fn of subs.get(path) || []) { try { fn(body); } catch (e) { subs.get(path).delete(fn); } }
      if (subs.get(path) && !subs.get(path).size) { subs.delete(path); ws.send(pkt(0, path, new Uint8Array(0))); }
    };
    ws.onclose = () => { ws = null; up = false; for (const r of asks.values()) r(null); asks.clear(); for (const r of pending.splice(0)) r(); if (subs.size || boots.size) setTimeout(open, wait); wait = Math.min(wait * 2, 15000); };
  };
  addEventListener('pagehide', () => { const w = ws; if (!w) return; w.onclose = null; w.close(); ws = null; up = false; for (const r of asks.values()) r(null); asks.clear(); for (const r of pending.splice(0)) r(); });
  addEventListener('pageshow', (e) => { if (e.persisted && (subs.size || boots.size)) { wait = 1000; open(); } });
  return {
    get up() { return up; },
    ready() {
      if (up || !RealWS) return Promise.resolve();
      open();
      return ws ? new Promise((res) => { pending.push(res); setTimeout(res, 1500); }) : Promise.resolve();
    },
    sub(path, fn) {
      if (!subs.has(path)) subs.set(path, new Set());
      subs.get(path).add(fn);
      if (up) ws.send(pkt(0, path, hello(path))); else open();
      return () => { const s = subs.get(path); if (!s || !s.delete(fn) || s.size) return; subs.delete(path); if (up) ws.send(pkt(0, path, new Uint8Array(0))); };
    },
    hear(path, fn) { if (!ears.has(path)) ears.set(path, new Set()); ears.get(path).add(fn); open(); return () => ears.get(path)?.delete(fn); },
    say(path, bytes) {
      for (const m of [ears, subs]) for (const fn of m.get(path) || []) { try { fn(bytes); } catch (e) { m.get(path).delete(fn); } }
      if (up) ws.send(frame(path, bytes, 0, 'i', path.startsWith('/~/bus/') ? { op: 'main', address: null, group: path.slice(7), platform: 1 } : EMPTY));
    },
    onboot(fn) { boots.add(fn); open(); },
    ask(path, bytes) {
      if (path.startsWith('/~/web/')) for (const fn of subs.get(path) || []) { try { fn(bytes); } catch (e) { subs.get(path).delete(fn); } }
      if (!up) return Promise.resolve(null);
      const t = tag = tag % 255 + 1;
      return new Promise((res) => { asks.set(t, res); ws.send(pkt(t, path, bytes)); setTimeout(() => { if (asks.delete(t)) res(null); }, 8000); });
    } };
}
let deskHub = null;
const own = (b) => (b == null || b instanceof Uint8Array ? b : new Uint8Array(b));
const adopt = (h) => (deskHub?.desk === h ? deskHub : (deskHub = {
  desk: h,
  get up() { return h.up; },
  ready: () => h.ready(),
  sub: (path, fn) => h.sub(path, (b) => fn(own(b))),
  hear: (path, fn) => h.hear(path, (b) => fn(own(b))),
  say: (path, bytes) => h.say(path, bytes),
  onboot: (fn) => h.onboot(fn),
  ask: (path, bytes) => h.ask(path, bytes).then((r) => (r && r.bytes != null && !(r.bytes instanceof Uint8Array) ? { ...r, bytes: own(r.bytes) } : r)),
}));
const live = () => {
  let h = null;
  try { h = top !== self && top.sota && top.sota.live ? top.sota.live() : null; } catch (e) {   }
  return h ? adopt(h) : (ownHub ||= makeHub());
};
async function wire(path, body) {
  const hub = live();
  await hub.ready();
  if (hub.up) return (await hub.ask(path, body)) || { ok: false, status: 0, bytes: null };
  const r = await api(path, { method: 'POST', body }).catch(() => null);
  if (!r || !r.ok) return { ok: false, status: r ? r.status : 0, bytes: null };
  const b = new Uint8Array(await r.arrayBuffer());
  const why = b.length === 8 && b[0] === 1 && !b[1] && !b[2] && !b[3] && b[4] === 7 && !b[5] && b[6] < 128 && !b[7] ? b[6] : 0;
  return why ? { ok: false, status: WHY[why] || 400, reason: why, bytes: b } : { ok: true, status: 200, bytes: b };
}

const themeMode = () => { try { return localStorage.getItem('theme') || 'dark'; } catch (e) { return 'dark'; } };
const applyTheme = () => {
  const m = themeMode(), d = document.documentElement;
  d.dataset.theme = m === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : m;
  d.style.background = '';
};

const IC = (d) => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I_SUN = IC('<circle cx="12" cy="12" r="4"/><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.4-6.4l-.7.7M6.3 17.7l-.7.7m12.8 0l-.7-.7M6.3 6.3l-.7-.7"/>'), I_MOON = IC('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9"/>'),
  I_AUTO = IC('<path d="M3 5h18v11H3zM7 20h10M9 16v4m6-4v4"/>'), I_BACK = IC('<path d="M5 12h14M5 12l6 6m-6-6l6-6"/>'), I_DOWN = IC('<path d="M6 9l6 6 6-6"/>'),
  I_GEAR = IC('<path d="M10.3 4.3c.4-1.8 2.9-1.8 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.4 1.8 2.9 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.8 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-2.9 1.8-3.4 0a1.7 1.7 0 0 0-2.6-1c-1.5.9-3.3-.8-2.4-2.4a1.7 1.7 0 0 0-1-2.6c-1.8-.4-1.8-2.9 0-3.4a1.7 1.7 0 0 0 1-2.5c-.9-1.6.8-3.3 2.4-2.4 1 .6 2.3.1 2.6-1.1"/><circle cx="12" cy="12" r="3"/>');
let barTitle = () => {}, barIcon = () => {};
const favicon = (svg) => {
  const c = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#4f8ef7';
  const s = svg.replace(/currentColor/g, c).replace(/<svg(?![^>]*xmlns)/, '<svg xmlns="http://www.w3.org/2000/svg"');
  const l = document.querySelector('link[rel~="icon"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
  if (l.href && !l.href.startsWith('data:')) fetch(l.href).catch(() => {});
  l.type = 'image/svg+xml'; l.href = 'data:image/svg+xml,' + encodeURIComponent(s);
};
function sysbar() {
  const app = location.pathname.split('/').filter(Boolean)[0] || '';
  if (top !== self || app === 'login') { const h = document.body.appendChild(el('span')); h.id = 'sbtray'; h.hidden = true; return; }
  document.documentElement.classList.add('hasbar');
  const bar = document.body.appendChild(el('div', 'sysbar')), home = bar.appendChild(el('button', 'sb-home'));
  const title = app ? appTitle(app) : t('@brand');
  home.innerHTML = app ? I_BACK : `<span class="mark sb-logo">${MARK}</span>`;
  if (app) {
    const ico = home.insertBefore(el('i', 'sb-app'), home.firstChild), show = () => iconInto(ico, app).then((svg) => { if (svg) favicon(svg); });
    void show();
    barTitle = (label) => { if (!label) return; LABELS[app] = label; home.querySelector('b').textContent = label; void show(); };
    barIcon = (k) => { if ((ICONS[app] || '') === (k || '')) return; if (k) ICONS[app] = k; else delete ICONS[app]; void show(); };
  }
  home.appendChild(el('b', '', title));
  if (app) { home.title = t('@home'); home.onclick = () => { location.href = '/'; }; }
  sideButtons(bar.appendChild(el('span', 'sb-sides')), () => window, 'sb-side');
  bar.appendChild(el('span', 'sb-tray')).id = 'sbtray';
  const user = bar.appendChild(el('button', 'sb-user')), ava = user.appendChild(el('i', 'sb-ava', '?')), name = user.appendChild(el('span'));
  name.id = 'userL';
  user.insertAdjacentHTML('beforeend', I_DOWN);
  const menu = bar.appendChild(el('div', 'sb-menu hide')), who = menu.appendChild(el('div', 'sb-who'));
  menu.appendChild(el('div', 'sb-cap', t('@theme')));
  const row = menu.appendChild(el('div', 'sb-themes'));
  const marks = () => { for (const b of row.children) b.classList.toggle('on', b.dataset.m === themeMode()); };
  for (const [m, icon, label] of [['light', I_SUN, '@th_light'], ['dark', I_MOON, '@th_dark'], ['auto', I_AUTO, '@th_auto']]) {
    const b = row.appendChild(el('button'));
    b.dataset.m = m; b.innerHTML = icon; b.appendChild(el('span', '', t(label)));
    b.onclick = () => { try { localStorage.setItem('theme', m); } catch (e) {   } applyTheme(); marks(); };
  }
  marks();
  addEventListener('storage', marks);
  const out = menu.appendChild(el('button', 'sb-out'));
  out.id = 'out';
  user.onclick = () => menu.classList.toggle('hide');
  addEventListener('pointerdown', (e) => { if (!e.target.closest('.sb-menu,.sb-user')) menu.classList.add('hide'); });
  addEventListener('blur', () => menu.classList.add('hide'));
  const desk = async (logout) => {
    const parts = [{ op: 'main', address: null, group: '', platform: 0 }, ...(logout ? [{ op: 'INVOKE', ref: 0, point: 0, pairs: [] }] : [])].map(encode);
    const body = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)), s = {};
    let o = 0;
    for (const p of parts) { body.set(p, o); o += p.length; }
    let r = await wire('/', body);
    if (!r.ok && app && !logout) r = await wire(`/${app}/`, body);
    if (!r.ok) return s;
    const b = r.bytes;
    for (let i = 0; i < b.length;) { const d = decode(b, i); if (!d) break; i += d.used; if (d.rec.op === 'CHANGE') Object.assign(s, Object.fromEntries(d.rec.pairs)); }
    return s;
  };
  desk().then((s) => {
    const u = s[25] !== '-' && s[25] || '', anon = !s[26] || s[26] === 'anon';
    ava.textContent = (u || '?')[0].toUpperCase();
    if (s[37]) { const i = new Image(); i.onload = () => ava.replaceChildren(i); i.src = `/~/user/${u}/ava?` + s[37]; }
    name.textContent = u || t('@guest');
    who.appendChild(el('span', '', name.textContent + (u && ' · ' + s[26])));
    if (app !== 'options' && (s[26] === 'admin' || !u || 37 in s)) {
      const g = who.appendChild(el('button', 'sb-gear'));
      g.innerHTML = I_GEAR; g.title = appTitle('options');
      g.onclick = () => { menu.classList.add('hide'); if (window.sota.openApp) window.sota.openApp('options'); else location.href = '/options/'; };
    }
    out.textContent = t(anon ? '@enter' : '@logout');
    out.onclick = async () => { if (!anon) await desk(true); location.href = '/login/'; };
  });
}

if (typeof document !== 'undefined') {
  document.head.appendChild(el('style', '', CSS)).id = 'sota-css';
  applyTheme();
  addEventListener('storage', applyTheme);
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);
  const closers = [], onClose = (fn) => { closers.push(fn); }, closing = () => Promise.all(closers.map((f) => Promise.resolve().then(f).catch(() => {})));
  window.sota = { encode, decode, Raw4, rows, listText, ver: VER, def, el, t, missing, txt, api, host, node, emit, say, LANG, CLASSES, live, wire, bars, appTitle, LABELS, ICONS, icons, iconInto, appIcon, pixels, yes, MARK, grab, sideButtons, W_MAX, W_RST, W_CLO, W_TAB, onClose, closing, lg: () => lang,
    barTitle: (x) => barTitle(x), barIcon: (x) => barIcon(x), style: (css) => document.head.appendChild(el('style', '', css)),
    kit: () => {},
    ready: () => { document.getElementById('boot')?.remove(); document.getElementById('boot-css')?.remove(); } };
  const KITD = {};
  const confAt = async (base, ver = '') => {
    const k = /^\/index\/([^/]+)\/$/.exec(base)?.[1];
    const recs = k && (await (KITD[ver] ||= fetch(`/index/conf.sa${ver}`).then(async (r) => (r.ok ? __DESC.byClass(__DESC.unpack(new Uint8Array(await r.arrayBuffer()))) : new Map())).catch(() => new Map()))).get(k);
    if (recs) return __DESC.obj(recs, 'conf');
    const r = await fetch(`${base}conf.sa${ver}`).catch(() => null);
    if (r?.ok) return __DESC.obj(__DESC.unpack(new Uint8Array(await r.arrayBuffer())), 'conf');
    const j = await fetch(`${base}conf.json${ver}`).catch(() => null);
    return j?.ok ? j.json() : null;
  };
  window.sota.desc = __DESC;
  window.sota.confAt = confAt;
  const kitClass = async (k) => {
    try {
      const conf = await confAt(`/index/${k}/`, VER);
      if (!conf) throw new Error('опису класу немає');
      const files = Array.isArray(conf.files) && conf.files.length ? conf.files : [k + '.js'];
      const css = files.filter((f) => f.endsWith('.css')).map((f) => new Promise((ok) => {
        const l = document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/index/${k}/${f}${VER}` }));
        l.onload = l.onerror = ok;
      }));
      for (const f of files.filter((f) => f.endsWith('.js'))) await import(`/index/${k}/${f}${VER}`);
      await Promise.all(css);
    } catch (e) { console.error('клас набору', k, e); }
  };
  const boot = async () => {
    for (const s of document.querySelectorAll('script[type="sota/block"]')) {
      for (const m of (s.dataset.use || '').split(',').filter(Boolean)) await import(`/${m}/${m}.js${VER}`).catch((e) => console.error('модуль', m, e));
      await Promise.all((s.dataset.kit || '').split(',').filter(Boolean).map(kitClass));
      run(Uint8Array.from(atob(s.textContent.trim()), (c) => c.charCodeAt(0)));
    }
    if (!document.querySelector('script[type="sota/block"][data-use]')) window.sota.ready();
  };
  const start = async () => {
    if (REMOTE && !(top !== self && (() => { try { return top.sota?.live; } catch (e) { return null; } })())) {
      try { const r = (await import('/index/mqtt/remote.js' + VER)).connect(REMOTE, fetchFile, { frame, unframe, refusal, EMPTY, ENV }); ownHub = r.hub; apiImpl = r.api; } catch (e) { console.warn('[plc] канал через брокер не піднявся', e); }
    } else if (REMOTE) apiImpl = (path, o) => top.sota.api(path, o);
    sysbar(); boot();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
}
