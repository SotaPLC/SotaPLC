{
  const HINT = 'Опис роботи групи — клацніть і пишіть';
  const WORD = { load: 'читаю…', dirty: 'не збережено', saving: 'зберігаю…', ok: 'збережено', bad: 'не збережено' };
  const KEY = (globalThis.__sotaNote ||= {});
  const IMG = /^image\/(jpeg|png|webp)$/;
  const ST = new WeakMap();
  const OWN = Object.fromEntries(Object.entries({ bold: 'M7 5h6a3.5 3.5 0 0 1 0 7h-6z M13 12h1a3.5 3.5 0 0 1 0 7h-7v-7', heading: 'M7 12h10 M7 5v14 M17 5v14 M15 19h4 M15 5h4 M5 19h4 M5 5h4',
    list: 'M9 6l11 0 M9 12l11 0 M9 18l11 0 M5 6l0 .01 M5 12l0 .01 M5 18l0 .01' }).map(([k, d]) => [k, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`]));
  const holder = (id) => { const e = id ? document.getElementById(id) : null; return e instanceof HTMLElement ? e : null; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const YT = /^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[\w=&%.-]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#][\w=&%.;-]*)?$/;
  const ENT = /^\/((?![~.])[^/?#%\\\s()[\]]{1,64})\/$/;
  const LINK = /^https?:\/\/(?:[^()\s]|\([^()\s]*\))+$/;
  const yt = (u) => (u.length <= 200 ? u.match(YT) : null);
  const ent = (u) => { const m = u.match(ENT), own = location.pathname.split('/')[1]; return m && !['index', 'page'].includes(m[1]) && m[1] !== own && encodeURI(m[1]) !== own ? m : null; };
  const CUBES = { pinout: ['board', 'pin'] }, FIXED = { pinout: { table: false } };
  const blk = (u) => {
    const m = u.length <= 200 ? /^\/([a-z]+)\/#([\w=&,-]+)$/.exec(u) : null;
    return m && Object.hasOwn(CUBES, m[1]) ? [m[1], Object.fromEntries(m[2].split('&').map((x) => x.split('=')).filter(([k, v]) => v && CUBES[m[1]].includes(k)))] : null;
  };
  let seq = 0;
  const block = async (t, alt, name, set) => {
    const id = (t.id = `sota-note-block-${++seq}`);
    const c = { id: id + '-c', group: '', state: {}, args: { ...set, ...FIXED[name], main_id: id }, fire() {} };
    try { (await window.sota.resolve(name)).insert(c); t.append(c.dom); } catch (e) { t.className = 'reader-ref'; t.textContent = alt || name; }
  };
  const embed = (box, alt, url) => {
    const y = yt(url), n = y ? null : ent(url);
    const t = box.appendChild(el('span', y || n ? 'embed ' + (y ? 'video' : 'entity') : 'reader-ref', y || n ? undefined : alt || url)), name = alt || (y ? 'Відео YouTube' : n ? n[1] : '');
    t.dataset.alt = alt; t.dataset.url = url;
    t.contentEditable = 'false';
    const b = y || n ? null : blk(url);
    if (b) {
      t.className = 'embed block'; t.textContent = '';
      for (const ev of ['mousedown', 'pointerdown', 'click', 'dblclick']) t.addEventListener(ev, (x) => x.stopPropagation());
      void block(t, alt, ...b);
      return true;
    }
    if (!y && !n) return true;
    t.title = y ? 'Відтворити відео' : 'Показати сторінку сутності';
    t.setAttribute('role', 'button');
    t.append(el('span', 'go'), el('span', 'name', name));
    if (n) { const a = t.appendChild(el('a', '', '↗')); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = 'Відкрити в новій вкладці'; }
    for (const ev of ['mousedown', 'pointerdown', 'dblclick']) t.addEventListener(ev, (x) => x.stopPropagation());
    t.addEventListener('click', (x) => {
      x.stopPropagation();
      if (x.target.closest('a') || t.querySelector('iframe')) return;
      const f = el('iframe');
      f.title = name;
      if (y) { f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin'; }
      f.setAttribute('sandbox', y ? 'allow-scripts allow-same-origin allow-popups allow-presentation' : 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads');
      f.src = y ? `https://www.youtube-nocookie.com/embed/${y[1]}?autoplay=1` : url;
      t.textContent = '';
      t.classList.add('on');
      t.appendChild(f);
    });
    return true;
  };
function inline(box, text) {
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\[\]]+\]\((?:[^()\s]|\([^()\s]*\))+\))|(!\[[^\[\]]*\]\((?:[^()\s]|\([^()\s]*\))+\))/g;
  let at = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > at) box.appendChild(document.createTextNode(text.slice(at, m.index)));
    const s = m[0];
    if (m[1]) box.appendChild(el('code', '', s.slice(1, -1)));
    else if (m[2]) box.appendChild(el('strong', '', s.slice(2, -2)));
    else if (m[3]) box.appendChild(el('em', '', s.slice(1, -1)));
    else if (m[5]) {
      const [, alt, url] = s.match(/^!\[([^\]]*)\]\((\S+)\)$/);
      if (/^\/(?![~/\\])[^?#%\\]+\.(jpe?g|png|webp|svg)$/i.test(url) && !/\/\.\.?\//.test(url)) { const i = box.appendChild(el('img')); i.alt = alt; i.loading = 'lazy'; i.src = url; }
      else if (typeof embed !== 'function' || !embed(box, alt, url)) box.appendChild(el('span', 'reader-ref', alt || url));
    }
    else {
      const [, label, url] = s.match(/^\[([^\]]+)\]\((\S+)\)$/);
      if (/^https?:\/\//.test(url)) { const a = box.appendChild(el('a', '', label)); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      else if (/^mailto:[^\s?]+@[^\s?]+$/.test(url)) box.appendChild(el('a', '', label)).href = url;
      else box.appendChild(el('span', 'reader-ref', label));
    }
    at = m.index + s.length;
  }
  if (at < text.length) box.appendChild(document.createTextNode(text.slice(at)));
  return box;
}
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function markdown(body, src) {
  const lines = src.split('\n');
  let para = [], list = null;
  const flush = () => { if (para.length) { inline(body.appendChild(el('p')), para.join(' ')); para = []; } list = null; };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\r$/, ''), tr = line.trim();
    if (tr.startsWith('```')) {
      flush();
      const code = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith('```'); i++) code.push(lines[i].replace(/\r$/, ''));
      body.appendChild(el('pre', 'reader-code', code.join('\n')));
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*?)\s*#*$/);
    if (h) { flush(); inline(body.appendChild(el('h' + Math.min(h[1].length, 4))), h[2]); continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(tr)) { flush(); body.appendChild(el('hr')); continue; }
    const rule = (lines[i + 1] || '').trim();
    if (tr.startsWith('|') && /^[\s:|-]+$/.test(rule) && rule.indexOf('|', 1) > 0) {
      flush();
      const table = body.appendChild(el('div', 'reader-table')).appendChild(el('table'));
      const head = table.appendChild(el('tr'));
      for (const c of cells(tr)) inline(head.appendChild(el('th')), c);
      for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i++) { const r = table.appendChild(el('tr')); for (const c of cells(lines[i])) inline(r.appendChild(el('td')), c); }
      i--;
      continue;
    }
    const li = line.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
    if (li) {
      const tag = /\d/.test(li[1]) ? 'ol' : 'ul';
      if (!list || list.tagName.toLowerCase() !== tag) { flush(); list = body.appendChild(el(tag)); }
      inline(list.appendChild(el('li')), li[2]);
      continue;
    }
    if (tr.startsWith('>')) { flush(); inline(body.appendChild(el('blockquote')), tr.replace(/^>\s?/, '')); continue; }
    if (!tr) { flush(); continue; }
    if (list && /^\s{2,}\S/.test(line)) { list.lastChild.appendChild(document.createTextNode(' ')); inline(list.lastChild, tr); continue; }
    list = null;
    para.push(tr);
  }
  flush();
}

  const mark = (e, state, why = '', word = WORD[state] || '') => {
    if (state) e.dataset.state = state; else delete e.dataset.state;
    const s = e.querySelector('.st');
    s.textContent = word; s.title = why;
  };
  const show = (e) => {
    const body = e.querySelector('.body'), text = ST.get(e).text;
    body.textContent = '';
    if (!ST.get(e).ready) return;
    if (text.trim()) markdown(body, text); else if (ST.get(e).mode !== 'edit') body.appendChild(el('p', 'none', HINT));
  };
  const flat = (s) => s.replace(/[\s\u00a0]+/g, ' ');
  const atom = (n) => !!n.dataset?.url || n.tagName === 'IMG' || (n.tagName === 'A' && LINK.test(n.getAttribute('href') || ''));
  const wrap = (c, a, b, bad) => {
    let out = '', run = '';
    const flush = () => { const s = flat(run), t = s.trim(); run = ''; out += !t || bad.test(t) ? s : (s[0] === ' ' ? ' ' : '') + a + t + b + (s.endsWith(' ') ? ' ' : ''); };
    const walk = (box) => {
      for (const n of box.childNodes) {
        if (n.nodeType === 3) run += n.data;
        else if (n.nodeType !== 1) continue;
        else if (n.tagName === 'BR') { flush(); out += '\n'; }
        else if (atom(n)) { flush(); out += inl({ childNodes: [n] }); }
        else walk(n);
      }
    };
    walk(c); flush();
    return out;
  };
  const inl = (box) => {
    let out = '';
    for (const c of box.childNodes) {
      const tag = c.nodeType === 1 ? c.tagName : '';
      if (c.nodeType === 3) out += flat(c.data);
      else if (!tag) continue;
      else if (tag === 'BR') out += '\n';
      else if (c.dataset?.url) { const m = `![${c.dataset.alt || ''}](${c.dataset.url})`; out += c.classList.contains('embed') ? `\n${m}\n` : m; }
      else if (tag === 'IMG') out += `![${c.alt}](${c.getAttribute('src')})`;
      else if (tag === 'B' || tag === 'STRONG') out += wrap(c, '**', '**', /\*/);
      else if (tag === 'I' || tag === 'EM') out += wrap(c, '*', '*', /\*/);
      else if (tag === 'CODE') out += wrap(c, '`', '`', /`/);
      else if (tag === 'A' && LINK.test(c.getAttribute('href') || '')) out += wrap(c, '[', `](${c.getAttribute('href')})`, /[[\]]/);
      else out += c.matches(BLOCK + ',li') ? '\n' + inl(c) + '\n' : inl(c);
    }
    return out;
  };
  const BLOCK = 'p,div,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,pre,hr,table';
  const one = (box) => inl(box).replace(/\s*\n\s*/g, ' ').trim();
  const raw = (box) => [...box.childNodes].map((c) => (c.nodeType === 3 ? c.data : c.nodeType !== 1 ? '' : c.tagName === 'BR' ? '\n' : (c.matches(BLOCK) ? '\n' : '') + raw(c))).join('');
  const kind = (line) => (/^\d+[.)]\s/.test(line) ? 'o' : /^[-*+]\s/.test(line) ? 'u' : '');
  const toMd = (body) => {
    const out = [], lines = (s) => { for (const l of s.split('\n')) if (l.trim()) out.push(l.trim()); };
    const walk = (box) => {
      let run = '';
      for (const c of box.childNodes) {
        const tag = c.nodeType === 1 ? c.tagName : '', h = /^H([1-6])$/.exec(tag);
        if (!tag || !c.matches(BLOCK)) { run += inl({ childNodes: [c] }); continue; }
        lines(run); run = '';
        if (h) { const t = one(c); if (t) out.push('#'.repeat(Math.min(+h[1], 4)) + ' ' + t + (t.endsWith('#') ? ' #' : '')); }
        else if (tag === 'UL' || tag === 'OL') { const li = [...c.children].map(one).filter(Boolean); if (li.length) out.push(li.map((t, k) => (tag === 'OL' ? k + 1 + '. ' : '- ') + t).join('\n')); }
        else if (tag === 'BLOCKQUOTE') { const t = one(c); if (t) out.push('> ' + t); }
        else if (tag === 'PRE') out.push('```\n' + raw(c).replace(/\n$/, '') + '\n```');
        else if (tag === 'HR') out.push('---');
        else if (tag === 'TABLE') { const rows = [...c.querySelectorAll('tr')].map((r) => '| ' + [...r.children].map((x) => one(x).replace(/\|/g, '/')).join(' | ') + ' |');
          if (rows.length) out.push([rows[0], '|' + ' --- |'.repeat(c.querySelector('tr').children.length), ...rows.slice(1)].join('\n')); }
        else if (c.querySelector(BLOCK)) walk(c);
        else lines(inl(c));
      }
      lines(run);
    };
    walk(body);
    return out.reduce((all, x) => all + (!all ? '' : kind(x) && kind(all.slice(all.lastIndexOf('\n') + 1)) === kind(x) ? '\n' : '\n\n') + x, '');
  };
  const cur = (e) => { const st = ST.get(e); if (st.mode !== 'edit' || !st.touched) return st.text; const m = toMd(e.querySelector('.body')); return m === st.base ? st.text : m; };
  const ico = (b, name, title) => {
    const svg = OWN[name] || (typeof window.__sotaIcon === 'function' && window.__sotaIcon(name)) || '';
    b.title = title; b.setAttribute('aria-label', title);
    if (svg && b.dataset.icon !== name) { b.innerHTML = svg; b.dataset.icon = name; }
    else if (!svg) { b.textContent = title; delete b.dataset.icon; }
  };
  const mode = (e, m) => {
    const b = e.querySelector('.b-edit');
    ST.get(e).mode = e.dataset.mode = m;
    ico(b, m === 'edit' ? 'check' : 'pencil', m === 'edit' ? 'Готово' : 'Правити');
    b.classList.toggle('active', m === 'edit');
    ico(e.querySelector('.b-bold'), 'bold', 'Жирний');
    ico(e.querySelector('.b-head'), 'heading', 'Заголовок');
    ico(e.querySelector('.b-list'), 'list', 'Список');
    ico(e.querySelector('.b-img'), 'photo', 'Картинка');
    ico(e.querySelector('.b-link'), 'link', 'Посилання');
    ico(e.querySelector('.b-video'), 'youtube', 'Відео YouTube');
    ico(e.querySelector('.b-ent'), 'browser', 'Сутність');
  };
  const push = (ctx) => { const e = ctx.dom, st = ST.get(e); st.sent = st.text; st.fly++; mark(e, 'saving'); ctx.fire('save', { value: st.text, key: KEY }); };
  const caret = (e, end) => {
    const body = e.querySelector('.body'), st = ST.get(e), sel = getSelection();
    let r = end ? null : st.range || (sel.rangeCount ? sel.getRangeAt(0) : null);
    st.range = null;
    if (!r || !body.contains(r.commonAncestorContainer)) {
      let n = body;
      while (n.lastChild?.nodeType === 1 && n.lastChild.isContentEditable && !/^(BR|HR|IMG|TABLE|PRE)$/.test(n.lastChild.tagName)) n = n.lastChild;
      r = document.createRange();
      if (n.lastChild?.tagName === 'BR') r.setStartBefore(n.lastChild); else { r.selectNodeContents(n.lastChild?.nodeType === 3 ? n.lastChild : n); r.collapse(false); }
      r.collapse(true);
    }
    body.focus({ preventScroll: true });
    sel.removeAllRanges(); sel.addRange(r);
    return r;
  };
  const pad = (e) => {
    const body = e.querySelector('.body'), st = ST.get(e), l = body.lastElementChild;
    st.pad = l && /^(HR|DIV|PRE|BLOCKQUOTE)$/.test(l.tagName) ? body.appendChild(el('p')) : null;
    if (st.pad) st.pad.appendChild(el('br'));
  };
  const changed = (ctx) => {
    const e = ctx.dom, body = e.querySelector('.body'), only = body.childNodes.length === 1 ? body.firstChild : null;
    if (only && /^(P|DIV)$/.test(only.tagName || '') && !only.textContent.trim() && !only.querySelector('img,[data-url]')) body.textContent = '';
    ST.get(e).touched = true; mark(e, cur(e) === ST.get(e).saved ? '' : 'dirty');
  };
  const place = (e) => { const menu = e.querySelector('.menu'), top = e.querySelector('.bar').offsetHeight + 2; menu.style.top = top + 'px'; menu.style.maxHeight = `calc(100% - ${top + 4}px)`; };
  const begin = (ctx, at) => {
    const e = ctx.dom, st = ST.get(e), body = e.querySelector('.body');
    if (st.mode === 'edit' || !st.ready) return;
    if (!st.text.trim()) body.textContent = '';
    body.contentEditable = 'true';
    mode(e, 'edit');
    pad(e);
    st.base = toMd(body); st.touched = false; st.range = null;
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (x) {   }
    body.focus({ preventScroll: true });
    const r = at && document.caretRangeFromPoint ? document.caretRangeFromPoint(at.clientX, at.clientY) : null;
    if (r && body.contains(r.startContainer)) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } else caret(e, true);
  };
  const finish = (ctx) => {
    const e = ctx.dom, st = ST.get(e), body = e.querySelector('.body');
    if (st.mode !== 'edit') return;
    const was = st.text, touched = st.touched;
    st.text = cur(e);
    st.touched = false; st.range = null;
    mode(e, 'read');
    e.querySelector('.menu').hidden = true; delete e.querySelector('.menu').dataset.for;
    body.removeAttribute('contenteditable');
    body.blur();
    body.scrollTop = 0;
    if (touched || st.text !== was || !st.text.trim()) show(e); else if (st.pad && !st.pad.textContent) st.pad.remove();
    st.pad = null;
    if (st.text !== (st.fly ? st.sent : st.saved)) push(ctx); else mark(e, st.fly ? 'saving' : '');
  };
  const put = (ctx, src) => {
    const e = ctx.dom, r = caret(e), box = el('span'), f = document.createDocumentFragment();
    inline(box, src);
    const last = box.lastChild;
    f.append(...box.childNodes);
    r.deleteContents();
    r.insertNode(f);
    if (last) { r.setStartAfter(last); r.collapse(true); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
    changed(ctx);
  };
  const shut = (e) => { const menu = e.querySelector('.menu'); if (menu.hidden) return; caret(e); menu.hidden = true; delete menu.dataset.for; };
  const ask = (ctx, hint, why, ok) => {
    const e = ctx.dom, st = ST.get(e), menu = e.querySelector('.menu'), sel = getSelection(), inp = el('input'), same = !menu.hidden && menu.dataset.for === hint;
    shut(e);
    if (same) return;
    st.range = sel.rangeCount && e.querySelector('.body').contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
    menu.dataset.for = hint;
    inp.type = 'text'; inp.spellcheck = false; inp.placeholder = hint;
    menu.textContent = '';
    place(e);
    menu.appendChild(inp);
    menu.hidden = false;
    inp.addEventListener('keydown', (x) => {
      x.stopPropagation();
      if (x.key === 'Escape') { x.preventDefault(); shut(e); }
      else if (x.key === 'Enter') { x.preventDefault(); if (ok(inp.value.trim())) shut(e); else { inp.classList.add('bad'); inp.title = why; } }
    });
    inp.addEventListener('input', () => { inp.classList.remove('bad'); inp.title = ''; });
    inp.focus();
  };
  root.comment = {
    insert(ctx) {
      const a = ctx.args || {};
      let e = ctx.dom, fresh = false;
      if (!e) {
        fresh = true;
        e = ctx.dom = el('div', 'sota-dbg sota-dbg-note');
        const bar = el('div', 'bar'), edit = el('button', 'b-edit'), bold = el('button', 'b-bold'), head = el('button', 'b-head'), list = el('button', 'b-list'),
          img = el('button', 'b-img'), link = el('button', 'b-link'), video = el('button', 'b-video'), ent = el('button', 'b-ent'),
          st = el('span', 'st'), menu = el('div', 'menu'), file = el('input');
        file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp'; file.hidden = true;
        const body = el('div', 'body');
        body.spellcheck = false;
        menu.hidden = true;
        bar.append(edit, bold, head, list, img, link, video, ent, st);
        e.append(bar, body, menu, file);
        ST.set(e, { text: '', saved: '', sent: '', fly: 0, auto: false, mode: 'read', ready: false, doc: '', base: '', touched: false, range: null, pad: null });
        const typing = () => ST.get(e).mode === 'edit';
        const tool = (b, fn) => b.addEventListener('click', () => { if (!typing()) return; caret(e); fn(); changed(ctx); });
        for (const b of [edit, bold, head, list, img, link, video, ent]) { b.type = 'button'; b.addEventListener('mousedown', (x) => x.preventDefault()); }
        for (const box of [bar, menu]) for (const ev of ['mousedown', 'pointerdown', 'click', 'dblclick', 'keydown', 'keyup', 'keypress']) box.addEventListener(ev, (x) => x.stopPropagation());
        menu.addEventListener('mousedown', (x) => { if (x.target.tagName !== 'INPUT') x.preventDefault(); });
        menu.addEventListener('wheel', (x) => x.stopPropagation());
        bar.addEventListener('mousedown', (x) => x.preventDefault());
        for (const ev of ['mousedown', 'pointerdown', 'click', 'dblclick']) body.addEventListener(ev, (x) => { if (e.dataset.active) x.stopPropagation(); });
        body.addEventListener('click', (x) => { if (e.dataset.active && !x.target.closest('a,.embed')) begin(ctx, x); });
        body.addEventListener('wheel', (x) => { if (typing()) x.stopPropagation(); });
        body.addEventListener('keydown', (x) => {
          if (!typing()) return;
          x.stopPropagation();
          if (x.key === 'Tab') return void x.preventDefault();
          if (x.key === 'Escape' && !menu.hidden) { x.preventDefault(); shut(e); return; }
          if (x.key === 'Escape' || (x.key === 'Enter' && (x.ctrlKey || x.metaKey))) { x.preventDefault(); finish(ctx); }
        });
        for (const ev of ['keyup', 'keypress']) body.addEventListener(ev, (x) => { if (typing()) x.stopPropagation(); });
        body.addEventListener('selectstart', (x) => { if (typing()) x.stopPropagation(); });
        for (const ev of ['cut', 'copy']) body.addEventListener(ev, (x) => { if (typing()) x.stopPropagation(); });
        body.addEventListener('blur', () => { const sel = getSelection(); if (typing() && sel.rangeCount && body.contains(sel.anchorNode)) ST.get(e).range = sel.getRangeAt(0).cloneRange(); });
        body.addEventListener('focus', () => { ST.get(e).range = null; });
        body.addEventListener('input', () => changed(ctx));
        body.addEventListener('drop', (x) => x.preventDefault());
        body.addEventListener('paste', (x) => {
          if (!typing()) return;
          x.preventDefault();
          x.stopPropagation();
          const s = x.clipboardData?.getData('text/plain') || '';
          if (yt(s.trim())) put(ctx, `![відео](${s.trim()})`); else if (s) document.execCommand('insertText', false, s);
        });
        e.addEventListener('focusout', (x) => { if (document.hasFocus() && !e.contains(x.relatedTarget)) finish(ctx); });
        window.addEventListener('pagehide', () => { if (e.isConnected) finish(ctx); });
        edit.addEventListener('click', () => (typing() ? finish : begin)(ctx));
        tool(bold, () => document.execCommand('bold'));
        tool(head, () => {
          if (!getSelection().isCollapsed) getSelection().collapseToStart();
          const n = getSelection().anchorNode, at = n && (n.nodeType === 1 ? n : n.parentElement), h = at && at.closest('h1,h2,h3,h4'), k = h && body.contains(h) ? +h.tagName[1] : 0;
          document.execCommand('formatBlock', false, k && k < 3 ? 'h' + (k + 1) : k ? 'p' : 'h1');
        });
        tool(list, () => {
          const sel = getSelection(), own = (n) => { const b = n && (n.nodeType === 1 ? n : n.parentElement).closest('li,p,div,h1,h2,h3,h4,blockquote'); return b && b !== body && body.contains(b) ? b : body; };
          if (!sel.isCollapsed && [...body.children].some((c) => sel.getRangeAt(0).intersectsNode(c) && !/^(P|UL|OL)$/.test(c.tagName))) sel.collapseToStart();
          const r = document.createRange(), keep = sel.isCollapsed;
          r.selectNodeContents(own(sel.anchorNode)); r.setEnd(sel.anchorNode, sel.anchorOffset);
          let k = r.toString().length;
          document.execCommand('insertUnorderedList');
          const at = own(sel.anchorNode);
          for (const u of body.querySelectorAll('p > ul, p > ol')) u.parentNode.replaceWith(...u.parentNode.childNodes);
          if (!keep) return;
          const it = document.createTreeWalker(at, NodeFilter.SHOW_TEXT);
          for (let n; (n = it.nextNode()); k -= n.data.length) if (k <= n.data.length) return sel.collapse(n, k);
        });
        link.addEventListener('click', () => { if (typing()) ask(ctx, 'https://… адреса посилання, Enter', 'адреса має починатися з http:// чи https:// і бути без пробілів', (u) => {
          if (!LINK.test(u)) return false;
          const r = caret(e);
          if (r.collapsed) { const a = el('a', '', u), sp = document.createTextNode('\u00a0'); a.href = u; r.insertNode(sp); r.insertNode(a); r.setStartAfter(sp); r.collapse(true); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
          else document.execCommand('createLink', false, u);
          changed(ctx);
          return true;
        }); });
        img.addEventListener('click', () => file.click());
        video.addEventListener('click', () => { if (typing()) ask(ctx, 'адреса відео YouTube, Enter', 'не схоже на адресу відео YouTube', (u) => (yt(u) ? (put(ctx, `![відео](${u})`), true) : false)); });
        ent.addEventListener('click', () => { if (!typing()) return; const list = !menu.hidden && !menu.dataset.for; shut(e); if (!list) ctx.fire('entities', { key: KEY }); });
        file.addEventListener('change', () => {
          const f = file.files[0];
          file.value = '';
          if (!f) return;
          if (!IMG.test(f.type)) return mark(e, 'bad', 'картинка — лише jpg, png або webp', 'не картинка');
          ctx.fire('image', { value: f, name: f.name, key: KEY });
        });
        st.addEventListener('click', () => {
          const s = ST.get(e);
          if (e.dataset.state !== 'bad' || s.mode !== 'read') return;
          if (!s.ready) { mark(e, 'load'); ctx.fire('open'); } else if (s.text !== s.saved) push(ctx);
        });
        mode(e, 'read');
        show(e);
        mark(e, 'load');
      }
      const st = ST.get(e), doc = String(a.doc || '');
      if (st.doc && !doc && !fresh) ctx.fire('open', { lost: true, key: KEY });
      st.doc = doc;
      const p = holder(a.main_id);
      if (p) { p.style.pointerEvents = 'none'; if (e.parentNode !== p) p.appendChild(e); }
      if (fresh) ctx.fire('open');
    },
    update(ctx) { root.comment.insert(ctx); },
    set(ctx, data) {
      const e = ctx.dom, st = e && ST.get(e);
      if (!st || data?.key !== KEY) return;
      if (st.mode === 'edit' && cur(e) !== st.saved) return;
      if (st.ready && st.mode === 'read' && st.text !== st.saved) return;
      const first = !st.ready;
      st.ready = true;
      st.text = st.saved = String(data?.value ?? '');
      if (st.mode === 'edit') shut(e);
      show(e);
      if (st.mode === 'edit') { pad(e); st.base = toMd(e.querySelector('.body')); st.touched = false; caret(e, true); }
      mark(e, '');
      if (first && e.dataset.active && st.auto) begin(ctx);
    },
    pick(ctx, data) {
      const e = ctx.dom, st = e && ST.get(e), on = !!data?.value;
      if (!st || data?.key !== KEY || on === !!e.dataset.active) return;
      if (!on) { delete e.dataset.active; st.auto = false; return finish(ctx); }
      e.dataset.active = '1';
      st.auto = data.edit !== false;
      if (st.auto) begin(ctx);
    },
    offer(ctx, data) {
      const e = ctx.dom, st = e && ST.get(e);
      if (!st || data?.key !== KEY || st.mode !== 'edit') return;
      const menu = e.querySelector('.menu'), names = (Array.isArray(data.value) ? data.value : []).map(String).filter((n) => ent(`/${n}/`));
      shut(e);
      delete menu.dataset.for;
      menu.textContent = '';
      place(e);
      menu.hidden = false;
      if (!names.length) return void menu.appendChild(el('p', 'none', 'сторінок для вставки на пристрої немає'));
      for (const n of names) {
        const b = menu.appendChild(el('button', '', n));
        b.type = 'button';
        b.addEventListener('click', () => { shut(e); put(ctx, `![${n}](/${n}/)`); });
      }
    },
    paste(ctx, data) {
      const e = ctx.dom, st = e && ST.get(e), s = String(data?.value ?? '');
      if (!st || !s || data?.key !== KEY || !st.ready) return;
      const typing = st.mode === 'edit';
      if (typing && !/\n/.test(s.trim())) return put(ctx, s);
      if (typing) { shut(e); st.text = cur(e); }
      st.text += (st.text.trim() ? '\n\n' : '') + s;
      show(e);
      if (!typing) return push(ctx);
      pad(e); st.base = toMd(e.querySelector('.body')); st.touched = false; caret(e, true);
      mark(e, st.text === st.saved ? '' : 'dirty');
    },
    done(ctx, data) {
      const e = ctx.dom, st = e && ST.get(e);
      if (!st || data?.key !== KEY) return;
      st.fly = Math.max(0, st.fly - 1);
      st.saved = typeof data.value === 'string' ? data.value : st.sent;
      mark(e, st.mode === 'edit' ? (cur(e) === st.saved ? '' : 'dirty') : st.text === st.saved ? 'ok' : st.sent !== st.saved ? 'saving' : 'dirty');
    },
    fail(ctx, data) {
      const e = ctx.dom, st = e && ST.get(e);
      if (!st || data?.key !== KEY) return;
      st.fly = 0;
      mark(e, 'bad', String(data?.why ?? ''), st.ready ? undefined : 'не прочитано');
    },
  };
}
