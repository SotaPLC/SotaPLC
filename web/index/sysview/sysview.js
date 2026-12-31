const { def, el, t, host, emit, rows, lg, LABELS, ICONS } = window.sota;
const NAMES = ['Памʼять', 'Сховище', 'Процесор'];
const num = (x, d = 0) => (+x || 0).toLocaleString(lg() === 'en' ? 'en-US' : 'uk-UA', { maximumFractionDigits: d });
const size = (b) => { const k = (+b || 0) / 1024, m = k / 1024, g = m / 1024; const [v, u] = g >= 1 ? [g, 0] : m >= 1 ? [m, 1] : [k, 2]; return num(v, v < 10 ? 1 : 0) + ' ' + (lg() === 'en' ? ['GB', 'MB', 'KB'] : ['ГБ', 'МБ', 'КБ'])[u]; };
const pct = (x) => (x > 0 && x < 1 ? '<1' : num(x)) + ' %';
const span = (s) => { const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60; return d ? `${d} дн ${h} год` : h ? `${h} год ${m} хв` : `${m} хв`; };
const TASK = { 'sota-run': ['Схеми', 'виконує групи й таймери'], 'sota-net': ['Сервер', 'сторінки, dna, живий канал'], 'sota-tls': ['Захист', 'зʼєднання https'], wifi: ['Wi-Fi', 'звʼязок із мережею'],
  tiT: ['Мережа', 'обмін пакетами TCP/IP'], tcpip: ['Мережа', 'обмін пакетами TCP/IP'], sys_evt: ['Події', 'події системи'], esp_timer: ['Точний час', 'таймери системи'], 'Tmr Svc': ['Відкладене', 'дії за таймером'], ipc0: ['Звʼязок ядер', 'доручення ядру 0'], ipc1: ['Звʼязок ядер', 'доручення ядру 1'] };
const three = (v) => String(v ?? '').trim().split(/\s+/).slice(0, 3).map((x) => Math.max(0, Math.min(100, Math.round(+x) || 0)));
const HIST = 30;

function bars(n) {
  const v = three(n.v.load);
  if (v.length < 3) { n.el.hidden = true; return; }
  n.el.hidden = false;
  n.bar.forEach((b, i) => { b.style.height = Math.max(3, Math.round(v[i] * .2)) + 'px'; });
  n.el.title = v.map((x, i) => `${NAMES[i]} ${x} %`).join(' · ');
  n.el.setAttribute('aria-label', n.el.title);
}
function about(n) {
  const row = (k, v) => { if (!v) return; const r = n.el.appendChild(el('div', 'sysv-r')); r.append(el('span', '', k), el('b', '', String(v))); };
  n.el.textContent = '';
  row('Версія', String(n.v.load ?? '').split(' ')[3]); row('Плата', t('@board'));
}
function draw(n) {
  const r = rows(n.v.state) || [], s = r[0];
  if (!s) return;
  const [board, version, up, heap, heapmin, heapall, docs, docsall, cpu, rssi] = s, load = String(cpu ?? '').split(/\s+/).filter(Boolean).map(Number), avg = load.reduce((a, x) => a + x, 0) / (load.length || 1);
  const many = load.length > 2, shown = many ? [avg] : load, used = (free, all) => (all ? Math.round(100 - free / all * 100) : 0);
  const big = [size(heap), size(docsall - docs), shown.map(pct).join(' · ')], fill = [used(heap, heapall), used(docs, docsall), Math.round(many ? avg : Math.max(...load, 0))];
  const note = [`вільно з ${size(heapall)}` + (+heapmin ? ` · найменше було ${size(heapmin)}` : ''), `зайнято з ${size(docsall)}`, many ? `${load.length} ядер · нижче — остання хвилина` : (load.length > 1 ? 'ядро 0 · ядро 1' : 'ядро 0') + ' · нижче — остання хвилина'];
  n.m.forEach((m, i) => { m.big.textContent = big[i]; m.fill.style.width = fill[i] + '%'; m.note.textContent = note[i]; });
  n.hist.push(shown); if (n.hist.length > HIST) n.hist.shift();
  const pt = (k) => n.hist.map((h, i) => `${((HIST - n.hist.length + i) / (HIST - 1) * 300).toFixed(1)},${(36 - Math.min(100, h[k] || 0) * .34).toFixed(1)}`).join(' ');
  n.line.forEach((l, k) => l.setAttribute('points', shown.length > k ? pt(k) : ''));
  const facts = [['Працює', span(+up || 0)], ['Версія', version], ['Плата', board], ['Wi-Fi', +rssi ? `−${Math.abs(rssi)} дБм` : '']].filter((x) => x[1]);
  n.facts.replaceChildren(...facts.map(([k, v]) => { const f = el('span', '', ''); f.append(el('span', '', k), ' ', el('b', '', String(v))); return f; }));
  const list = r.slice(1), does = list.some((x) => TASK[x[0]]), core = list.some((x) => x[1] >= 0 && x[1] !== null), stack = list.some((x) => +x[3]), mem = list.some((x) => +x[4]);
  const cols = [['Процес', (x) => TASK[x[0]]?.[0] ?? x[0], ''], does && ['Що робить', (x) => TASK[x[0]]?.[1] ?? 'системна задача', ''], core && ['Ядро', (x) => (x[1] >= 0 && x[1] !== null ? x[1] : 'обидва'), 'n'], ['Процесор', (x) => pct(+x[2] / 10), 'n'], stack && ['Запас стека', (x) => size(x[3]), 'n'], mem && ['Памʼять', (x) => size(x[4]), 'n']].filter(Boolean);
  const tr = (tag, cells) => { const l = el('tr'); for (const [v, c] of cells) l.appendChild(el(tag, c, String(v))); return l; };
  if (n.rows !== list.length) { n.rows = list.length; requestAnimationFrame(() => n.el.dispatchEvent(new Event('sota:size', { bubbles: true }))); }
  n.table.hidden = !list.length;
  n.table.replaceChildren(tr('th', cols.map((c) => [c[0], c[2]])), ...list.map((x) => { const l = tr('td', cols.map((c) => [c[1](x), c[2]])); l.title = String(x[0]); return l; }));
}
def(148, 'sysview', ['in', 'cls', 'state', 'load'], ['open'], ['set'], {
  make(n) {
    n.tray = /(^| )tray( |$)/.test(n.v.cls || '');
    if (n.tray) {
      n.el = host(n).appendChild(el('button', 'sysv-tray'));
      n.el.type = 'button';
      n.bar = NAMES.map((_, i) => n.el.appendChild(el('i', 'm' + (i + 1))));
      LABELS.system ||= t('Система'); ICONS.system ||= 'monitor';
      n.el.onclick = () => emit(n, 0, 'system');
      return bars(n);
    }
    n.about = /(^| )about( |$)/.test(n.v.cls || '');
    if (n.about) { n.el = host(n).appendChild(el('div', 'sysv-ab')); return about(n); }
    n.el = host(n).appendChild(el('div', 'sysv'));
    n.el.dataset.grow = '';
    const g = n.el.appendChild(el('div', 'sysv-g'));
    n.m = NAMES.map((name, i) => {
      const m = g.appendChild(el('div', 'sysv-m m' + (i + 1))), h = m.appendChild(el('div', 'sysv-h')), big = m.appendChild(el('b', '', '—')), fill = m.appendChild(el('div', 'sysv-f')).appendChild(el('i'));
      h.append(el('u'), el('span', '', name));
      return { el: m, big, fill, note: m.appendChild(el('small', '', '')) };
    });
    n.m[2].el.insertAdjacentHTML('beforeend', '<svg class="sysv-s" viewBox="0 0 300 38" preserveAspectRatio="none" aria-hidden="true"><polyline class="b"/><polyline class="a"/></svg>');
    n.line = [...n.m[2].el.querySelectorAll('polyline')].reverse(); n.hist = [];
    n.facts = n.el.appendChild(el('div', 'sysv-a')); n.table = n.el.appendChild(el('table', 'sysv-t')); n.table.hidden = true;
    draw(n);
  },
  set(n, s) { if (s === (n.tray || n.about ? 'load' : 'state')) (n.tray ? bars : n.about ? about : draw)(n); },
  call(n, p, data) { if (p === 0 && (n.tray || n.about)) { n.v.load = data; this.set(n, 'load'); } } });
window.sota.kit('sysview');
