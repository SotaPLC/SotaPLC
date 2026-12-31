const { def, emit } = window.sota;

def(35, 'go', ['url'], ['back'], ['open'], {
  make(n) {
    let was = '';
    try { was = sessionStorage.getItem('sota_go') || ''; sessionStorage.removeItem('sota_go'); } catch (e) {   }
    const [path, at] = was.split(' ');
    if (path === location.pathname && Date.now() - +at < 15000) setTimeout(() => emit(n, 0), 1500);
  },
  call(n) { try { sessionStorage.setItem('sota_go', location.pathname + ' ' + Date.now()); } catch (e) {   } location.href = n.v.url || '/'; } });
window.sota.kit('go');
