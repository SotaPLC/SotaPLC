const kitUrl = (c, f) => `${c.from}data/web/kit/${c.name}/${f}.gz`;
const files = (c) => [c.conf?.files, c.conf?.lazy].flatMap((x) => (Array.isArray(x) ? x : [])).filter((f) => typeof f === 'string' && /^[\w.-]{1,60}$/.test(f) && !/^\.{1,2}$/.test(f) && f !== 'conf.sa');
async function dev(method, path, body) {
  let code = 0;
  for (let k = 0; k < 3; k++) {
    try { code = (await fetch(path, body ? { method, body, headers: { 'Content-Encoding': 'gzip', 'X-Kind': '0' } } : { method })).status; } catch (e) { code = 0; }
    if (code !== 503) break;
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  return code;
}

export async function sys() {
  const D = window.sota.desc;
  try { const r = await fetch('/index/conf.sa'); return new Set(r.ok ? D.byClass(D.unpack(new Uint8Array(await r.arrayBuffer()))).keys() : []); } catch (e) { return new Set(); }
}
const said = (R, n, text, bad) => { n.busy = ''; n.said = { text, bad }; clearTimeout(n.saidT); n.saidT = setTimeout(() => { n.said = null; R.draw(n); }, 6000); };

export async function put(R, n, c, webs) {
  if (n.busy) return;
  n.busy = c.name; delete n.err[c.name]; R.stage(n, c.name, 0, 'завантаження…');
  const fail = (why) => { n.busy = ''; n.err[c.name] = why; R.stage(n, c.name, 100, 'не вийшло', true); };
  try {
    const all = [];
    for (const f of [...files(c), 'conf.sa']) {
      const r = await fetch(kitUrl(c, f), { signal: AbortSignal.timeout(8000), cache: 'no-cache' });
      if (r.status === 404 && f !== 'conf.sa') continue;
      if (!r.ok) throw new Error(f === 'conf.sa' && r.status === 404 ? 'у репозиторії немає зібраного набору' : 'HTTP ' + r.status);
      all.push([f, new Uint8Array(await r.arrayBuffer())]);
    }
    const pad4 = (k) => (k + 3) & ~3, need = all.reduce((s, [f, b]) => s + 28 + pad4(new TextEncoder().encode(`/index/${c.name}/${f}`).length) + pad4(b.length), 0);
    if (n.v.docs != null && need > +n.v.docs) return fail(`не вміщається: треба ${(need / 1024).toFixed(1)} КБ, вільно ${(+n.v.docs / 1024).toFixed(1)} КБ`);
    for (let i = 0; i < all.length; i++) {
      const [f, b] = all[i];
      R.stage(n, c.name, Math.round((i + 1) * 100 / (all.length + 1)), f === 'conf.sa' ? 'останній штрих…' : `кладу ${i + 1} з ${all.length}`);
      const code = await dev('PUT', `/index/${c.name}/${f}`, b);
      if (code === 403 || code === 401) return fail('лише адміністратор');
      if (code === 507) return fail('не вміщається');
      if (!code) return fail('обрив: компонент не встановлено — клац, щоб повторити');
      if (code < 200 || code > 299) return fail(`пристрій відмовив (${code})`);
    }
    n.v.webs = [...webs(n), c.name].join(',');
    if (n.v.docs != null) n.v.docs = Math.max(0, +n.v.docs - need);
    said(R, n, `${c.name} встановлено`, false);
    R.stage(n, c.name, 100, 'готово');
  } catch (e) { fail(e.name === 'TimeoutError' ? 'репозиторій не відповідає' : e.message); }
}

export async function drop(R, n, c, webs) {
  if (n.busy) return;
  const pages = R.pagesUse(n, c);
  if (!globalThis.confirm?.(pages ? `Зняти ${c.name} з пристрою? Його вживають сторінки плати: без нього там буде заглушка «компонент не встановлено».` : `Зняти ${c.name} з пристрою?`)) return;
  n.busy = '-' + c.name; delete n.err[c.name]; R.stage(n, c.name, -1, 'знімаю й звільняю місце…');
  const kept = [];
  for (const f of files(c)) { try { if ((await fetch(kitUrl(c, f), { method: 'HEAD', signal: AbortSignal.timeout(6000), cache: 'no-cache' })).ok) kept.push(f); } catch (e) { kept.push(f); } }
  let bad = 0;
  const stop = (why) => { n.busy = ''; n.err[c.name] = why; R.stage(n, c.name, 100, 'не вийшло', true); };
  for (const f of ['conf.sa', ...kept]) {
    const code = await dev('DELETE', `/index/${c.name}/${f}`);
    if (code === 403 || code === 401) return stop('лише адміністратор');
    if (f === 'conf.sa' && code !== 204 && code !== 404) return stop(code ? `пристрій не зняв опису (${code})` : 'обрив: опис не знято — клац ✕, щоб повторити');
    if (code !== 204 && code !== 404) bad++;
  }
  n.v.webs = [...webs(n)].filter((x) => x !== c.name).join(',');
  said(R, n, bad ? `${c.name} знято; частину файлів пристрій не зняв` : `${c.name} знято, місце звільнено`, !!bad);
  R.stage(n, c.name, 100, 'знято');
}

export async function lay(cls, buf) {
  try { return (await fetch(`/~/plug/${cls}.plug`, { method: 'PUT', body: buf, headers: { 'Content-Type': 'application/octet-stream' } })).status; } catch (e) { return 0; }
}

export async function part(c, how) {
  const r = !how && (await fetch(kitUrl(c, 'ide.js'), { cache: 'no-cache' }).catch(() => 0));
  if (!how && !r?.ok) return '';
  const code = await dev(how ? 'DELETE' : 'PUT', `/index/${c.name}/ide.js`, r && new Uint8Array(await r.arrayBuffer()));
  if ((code >= 200 && code <= 299) || (how && code === 404)) return '';
  return code === 403 || code === 401 ? 'лише адміністратор' : code === 507 ? 'не вміщається' : code ? `пристрій відмовив (${code})` : 'обрив зв\'язку';
}
