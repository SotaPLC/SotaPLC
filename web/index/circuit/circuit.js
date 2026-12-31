const { def, el, host } = window.sota;

def(47, 'circuit', ['in', 'cls'], [], [], {
  make(n) {
    n.el = host(n).appendChild(el('div', 'circ ' + (n.v.cls || '')));
    let seed = 11;
    const rnd = (a, b) => { seed = seed * 16807 % 2147483647; return a + seed % (b - a + 1); };
    const P = (x, y, z) => `${Math.round(500 + (x - y) * 30)},${Math.round(170 + (x + y) * 15 - z * 70)}`;
    const N = 12, out = [], fire = [], glass = [], lim = (v) => Math.max(0, Math.min(N, v));
    const NAMES = ['MAIN', 'WIFI', 'GPIO', 'TIMER', 'WEB', 'LED', 'ADC'];
    for (let z = 0; z < 3; z++) {
      let g = '';
      for (let i = 0; i <= N; i += 2) g += `M${P(i, 0, z)}L${P(i, N, z)}M${P(0, i, z)}L${P(N, i, z)}`;
      out.push(`<path class="cg" d="${g}"/>`);
      for (let l = 0; l < 7; l++) {
        let x = rnd(0, 6) * 2, y = rnd(0, 6) * 2, d = `M${P(x, y, z)}`;
        for (let s = 0; s < 4; s++) {
          const k = rnd(1, 3) * 2 * (rnd(0, 1) ? 1 : -1);
          if (s % 2) y = lim(y + k); else x = lim(x + k);
          d += `L${P(x, y, z)}`;
        }
        const up = z < 2 && l < 2, c = 1 + (z + l) % 2, [ex, ey] = P(x, y, z + (up ? 1 : 0)).split(',');
        if (up) d += `L${ex},${ey}`;
        out.push(`<path class="cl c${c}" d="${d}"/>`);
        fire.push(`<circle class="cd c${c}" cx="${ex}" cy="${ey}" r="2.5"/>`
          + `<path class="cs c${c}" pathLength="1" style="animation-duration:${rnd(6, 12)}s;animation-delay:-${rnd(0, 11)}s" d="${d}"/>`);
      }
    }
    const taken = [];
    const last = NAMES.length - 1;
    for (const m of [0, last, ...NAMES.keys()].filter((v, i, a) => a.indexOf(v) === i)) {
      const name = NAMES[m];
      const z = .4 + m * .4, w = m === last ? 2 : rnd(1, 2) * 2, h = m === last ? 4 : 2, c = 1 + m % 2;
      const lift = z * 70 / 30;
      let x, y, b, tries = 0;
      do {
        x = rnd(0, N - w); y = rnd(0, N - h);
        if (!m) { x = N - w; y = N - h; }
        if (m === last) { x = N - 2; y = N - 4; }
        if (m === last - 1) x = y = 1;
        b = [x - lift, y - lift, x + w - lift, y + h - lift];
      } while (tries++ < 200 && ((x + y) * 15 - z * 70 < -110 || taken.some((o) => b[0] < o[2] + .6 && o[0] < b[2] + .6 && b[1] < o[3] + .6 && o[1] < b[3] + .6)));
      taken.push(b);
      let k = '';
      for (const [cx, sx] of [[x, .5], [x + w, -.5]]) for (const [cy, sy] of [[y, .5], [y + h, -.5]]) k += `M${P(cx + sx, cy, z)}L${P(cx, cy, z)}L${P(cx, cy + sy, z)}`;
      glass[m] = (`<path class="cm" d="M${P(x, y, z)}L${P(x + w, y, z)}L${P(x + w, y + h, z)}L${P(x, y + h, z)}Z"/><path class="cc c${c}" d="${k}"/>`
        + (m % 2 ? `<text class="ct c${c}" transform="matrix(.894,-.447,.894,.447,${P(x + .5, y + h - .25, z)})">${name}</text>`
          + `<path class="cx c${c}" d="M${P(x + .75, y + h - .25, z)}L${P(x + .75, y + h - 1.5, z)}M${P(x + .95, y + h - .25, z)}L${P(x + .95, y + h - 1.1, z)}"/>`
          : `<text class="ct c${c}" transform="matrix(.894,.447,-.894,.447,${P(x + .25, y + .5, z)})">${name}</text>`
          + `<path class="cx c${c}" d="M${P(x + .25, y + .75, z)}L${P(x + 1.5, y + .75, z)}M${P(x + .25, y + .95, z)}L${P(x + 1.1, y + .95, z)}"/>`));
    }
    n.el.innerHTML = `<svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice"><g class="cb">${out.join('')}</g><g class="cf">${fire.join('')}</g>${glass.join('')}</svg>`;
  } });
window.sota.kit('circuit');
