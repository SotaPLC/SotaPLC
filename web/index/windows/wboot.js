const CSS = '.wboot{position:absolute;left:0;right:0;bottom:0;display:grid;place-items:center;background:var(--bg);color:var(--text-2);pointer-events:none}'
  + '.wboot svg{width:84px;height:84px;overflow:visible}.wboot path{fill:none;stroke:currentColor;stroke-width:.6;stroke-linejoin:round;stroke-linecap:round}'
  + '.wboot .m path{stroke-opacity:.22}.wboot text{font:700 21px Arial,Helvetica,sans-serif;text-anchor:middle;fill:currentColor;fill-opacity:.28}'
  + '.wboot .run{stroke-dasharray:.3 .7;animation:wboot 2.6s linear infinite}.wboot .run+.run{animation-delay:-1.3s}@keyframes wboot{to{stroke-dashoffset:-1}}'
  + '@media(prefers-reduced-motion:reduce){.wboot .run{animation-duration:8s}}';
export function cover(w, head, fr) {
  if (fr.dataset.loaded) return;
  if (!document.getElementById('wboot-css')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'wboot-css', textContent: CSS }));
  const d = {};
  window.sota.MARK.replace(/<path class="(lt|dk)" pathLength="1" d="([^"]+)"\/>/g, (_, k, v) => (d[k] = v));
  const txt = (window.sota.MARK.match(/<text[^>]*>[^<]*<\/text>/g) || []).join('');
  const ov = w.appendChild(document.createElement('div'));
  ov.className = 'wboot';
  ov.style.top = head.offsetHeight + 'px';
  ov.innerHTML = `<svg viewBox="0 0 64 64" role="img" aria-label="Sota"><g class="m"><path d="${d.lt}"/><path d="${d.dk}"/>${txt}</g>`
    + `<path class="run" pathLength="1" d="${d.lt}"/><path class="run" pathLength="1" d="${d.dk}"/></svg>`;
  const off = () => ov.remove();
  fr.addEventListener('load', off, { once: true });
  setTimeout(off, 30000);
}
