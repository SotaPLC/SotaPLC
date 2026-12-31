const { def, el, t, host, emit, encode, CLASSES } = window.sota;
const OWN = 150, SIDE = 96, MOST = 3000;
const group = (r) => (r === 'admin' ? 'адміністратори' : r === 'user' ? 'користувачі' : r || '—');
export const avaUrl = (user, stamp) => `/~/user/${encodeURIComponent(user)}/ava?${stamp}`;
const face = (box, user, stamp) => {
  box.replaceChildren();
  if (+stamp && user) { const i = box.appendChild(new Image()); i.alt = ''; i.src = avaUrl(user, stamp); i.onerror = () => { i.remove(); box.textContent = user[0].toUpperCase(); }; }
  else box.textContent = (user || '?')[0].toUpperCase();
};
async function shrink(file) {
  const src = await createImageBitmap(file), side = Math.min(src.width, src.height), c = document.createElement('canvas');
  for (const to of [SIDE, 72, 48]) {
    c.width = c.height = to;
    c.getContext('2d').drawImage(src, (src.width - side) / 2, (src.height - side) / 2, side, side, 0, 0, to, to);
    for (const kind of ['image/webp', 'image/jpeg']) for (let q = .86; q > .2; q -= .12) {
      if (kind === 'image/jpeg') { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, to, to); }
      const b = await new Promise((ok) => c.toBlob(ok, kind, q));
      if (b && b.type === kind && b.size <= MOST) return new Uint8Array(await b.arrayBuffer());
    }
  }
  throw new Error('big');
}
const say = (n, text, bad) => { n.note.textContent = text; n.note.className = bad ? 'pf-note err' : 'pf-note'; };
const HINT = 'Кнопка діє, коли нинішній пароль уведено, а два нові однакові (від 6 знаків).', NOONE = 'Ви не увійшли. Якщо пристрій ще без користувачів, першого додають на вкладці «Користувачі».';
function send(n, pairs) {
  clearTimeout(n.wipe); n.wipe = setTimeout(() => { n.did = ''; n.say('me', ''); say(n, 'Пристрій не відповів — спробуйте ще раз.', true); }, 12000);
  n.say('me', encode({ op: 'CLASS', class: OWN, pairs })); emit(n, 0);
}
function who(n) {
  const u = n.v.user && n.v.user !== '-' ? String(n.v.user) : '';
  n.el.classList.toggle('pf-anon', !u);
  n.name.textContent = u || '—'; n.grp.textContent = group(n.v.role);
  face(n.face, u, n.v.ava);
  if (n.note && (!u || n.none)) say(n, u ? HINT : NOONE);
  n.none = !u;
}
def(149, 'profile', ['in', 'cls', 'user', 'role', 'ava', 'me'], ['change'], ['saved', 'wrong', 'denied'], {
  make(n) {
    n.el = host(n).appendChild(el('div', ('pf ' + (n.v.cls || '')).trim()));
    n.el.dataset.grow = '';
    const l = n.el.appendChild(el('div', 'pf-l')), r = n.el.appendChild(el('div', 'pf-r')), box = l.appendChild(el('div', 'pf-ava'));
    n.face = box.appendChild(el('div', 'pf-face', '?'));
    const pick = box.appendChild(el('button', 'btn', 'Змінити аватарку')), file = box.appendChild(el('input'));
    pick.type = 'button'; file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
    pick.onclick = () => file.click();
    file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; try { const b = await shrink(f); n.did = 'ava'; n.pic = URL.createObjectURL(new Blob([b])); send(n, [[2, b]]); } catch (e) { say(n, 'Це не картинка — виберіть файл PNG, JPEG або WebP.', true); } };
    const row = (k) => { const x = l.appendChild(el('div', 'pf-row')); x.appendChild(el('span', '', k)); const v = x.appendChild(el('b', '', '—')); v.dataset.own = ''; return v; };
    n.name = row('Імʼя'); n.grp = row('Група'); delete n.grp.dataset.own;
    r.appendChild(el('div', 'pf-h', 'Пароль'));
    const f = r.appendChild(el('form', '')), inp = (hint, ac) => { const i = f.appendChild(el('input', 'inp')); i.type = window.sota.design ? 'text' : 'password'; i.placeholder = hint; i.autocomplete = ac; return i; };
    n.old = inp('Нинішній пароль', 'current-password'); n.one = inp('Новий пароль', 'new-password'); n.two = inp('Новий пароль ще раз', 'new-password');
    n.go = f.appendChild(el('button', 'btn primary', 'Змінити пароль'));
    n.note = r.appendChild(el('div', 'pf-note', HINT));
    const long = () => new TextEncoder().encode(n.one.value).length > 64;
    const fit = () => { n.go.disabled = !(n.old.value && n.one.value.length >= 6 && !long() && n.one.value === n.two.value); };
    n.clear = () => { n.old.value = n.one.value = n.two.value = ''; fit(); };
    f.oninput = () => { fit(); say(n, long() ? 'Новий пароль задовгий.' : n.two.value && n.one.value !== n.two.value ? 'Нові паролі різні.' : HINT); }; fit();
    f.onsubmit = (e) => { e.preventDefault(); if (n.go.disabled) return; n.did = 'pass'; send(n, [[0, n.old.value], [1, n.one.value]]); };
    who(n);
  },
  set(n, s) { if (s === 'user' || s === 'role' || s === 'ava') who(n); },
  call(n, p) {
    const did = n.did; if (!did) return; clearTimeout(n.wipe); n.did = ''; n.say('me', '');
    if (p === 0) { if (did === 'pass') n.clear(); else { const i = new Image(); i.alt = ''; i.src = n.pic; n.face.replaceChildren(i); try { top.document.querySelector('.sb-ava')?.replaceChildren(i.cloneNode()); } catch (e) {   } }
      say(n, did === 'pass' ? 'Пароль змінено.' : 'Аватарку змінено.'); }
    else say(n, p === 1 ? (did === 'pass' ? 'Нинішній пароль не той.' : 'Картинка завелика.') : 'Немає прав.', true);
  } });
window.sota.kit('profile');
