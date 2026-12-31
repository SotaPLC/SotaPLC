const RULER_SIZE = 20;
const RULER_SIZE_TOP = 18;
const RULER_SIZE_LEFT = 18;
const GRID_PX = 8;
const SNAP = (px) => Math.round(px / GRID_PX) * GRID_PX;
const SNAP_DOWN = (px) => Math.floor(px / GRID_PX) * GRID_PX;
const DEVICE_PRESETS = {
  tv: { width: 1280, height: 800 },
  laptop: { width: 1024, height: 768 },
  phone: { width: 375, height: 667 }
};
const MIN_W = 320;
const MIN_H = 320;
const HISTORY_LIMIT = 50;
const schemaTopicOf = (name) => `dna.schema.${name}`;
const _S = () => window.sota;
function _grpOf(group) {
  const out = {};
  for (const i of _S()?.list?.(group) || [])
    out[i.id] = { type: i.type, dom: i.dom, entry: [i.type, "insert", Object.assign({}, i.vars, i.args), i.links] };
  return out;
}
function _spawn(group, id, type, args) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "c", "@k": type, ...args || {} } } });
}
function _despawn(group, id) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "d" } } });
}
function _setOption(group, id, patch) {
  if (!_grpOf(group)[id]) return void 0;
  return _S()?.dna?.({ [group]: { [id]: { "@c": "u", ...patch || {} } } });
}
function _activate(group, id) {
  _S()?.pub?.(`${group}.${id}.insert`, null);
}
function _cartToKind(id, slot) {
  if (!slot || typeof slot !== "object") return null;
  const cmd = slot["@c"];
  if (cmd === "d") return { kind: "despawn", id };
  if (cmd === "c") {
    const args = {};
    for (const k of Object.keys(slot)) {
      if (k.charCodeAt(0) === 64) continue;
      args[k] = slot[k];
    }
    if (slot["@v"]) args.link = slot["@v"];
    const out = { kind: "spawn", id, type: slot["@k"], args };
    if (slot["@f"]) out.fn = slot["@f"];
    if (slot["@l"]) out.rlinks = slot["@l"];
    return out;
  }
  if (cmd === "u") {
    const patch = {};
    for (const k of Object.keys(slot)) {
      if (k.charCodeAt(0) === 64) continue;
      patch[k] = slot[k];
    }
    return { kind: "option", id, patch };
  }
  return null;
}
function cloneSnap(state) {
  return {
    guides: JSON.parse(JSON.stringify(state.guides || { v: [], h: [] })),
    edges: state.edges ? { ...state.edges } : null,
    widgets: JSON.parse(JSON.stringify(state.widgets || {})),
    constraints: JSON.parse(JSON.stringify(state.constraints || { v: [], h: [] }))
  };
}
function zonesSolve(zones, total) {
  if (zones.length === 0) return [];
  if (zones.length === 1) return [Math.max(0, SNAP(total))];
  const nats = zones.map((z) => z.nat != null ? z.nat : total / zones.length);
  const natSum = nats.reduce((a, b) => a + b, 0);
  const factor = natSum > 0 ? total / natSum : 1;
  const sizes = zones.map((z, i) => {
    const mn = z.min != null ? SNAP(z.min) : 0;
    const mx = z.max != null ? SNAP(z.max) : Infinity;
    return Math.max(mn, Math.min(mx, SNAP(nats[i] * factor)));
  });
  const sum = sizes.reduce((a, b) => a + b, 0);
  let diff = total - sum;
  if (diff !== 0) {
    let fi = -1;
    if (diff > 0) fi = zones.findIndex((z) => z.max == null);
    else fi = zones.findIndex((z) => z.min == null);
    if (fi < 0) fi = 0;
    sizes[fi] = Math.max(0, sizes[fi] + diff);
  }
  return sizes;
}
function boundsFromSizes(sizes) {
  const out = [0];
  let acc = 0;
  for (const s of sizes) {
    acc += s;
    out.push(acc);
  }
  return out;
}
function ensureConstraints(state, axis, total) {
  if (state.constraints[axis].length > 0) return;
  const ratios = state.guides[axis].slice().sort((a, b) => a - b);
  const bnds = [0, ...ratios.map((r) => SNAP(r * total)), total];
  const zones = [];
  for (let i = 0; i < bnds.length - 1; i++) {
    const size = Math.max(GRID_PX, bnds[i + 1] - bnds[i]);
    zones.push({ nat: size });
  }
  state.constraints[axis] = zones;
}
function _drawRuler(canvas, axis, length, rulerSize, fStart, fEnd, mirror = false) {
  const dpr = window.devicePixelRatio || 1;
  const w = axis === "h" ? length : rulerSize;
  const h = axis === "h" ? rulerSize : length;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.save();
  ctx.beginPath();
  if (axis === "h") ctx.rect(fStart, 0, Math.max(0, fEnd - fStart), rulerSize);
  else ctx.rect(0, fStart, rulerSize, Math.max(0, fEnd - fStart));
  ctx.clip();
  ctx.fillStyle = "rgba(120,130,150,0.7)";
  ctx.strokeStyle = "rgba(80,90,110,0.8)";
  ctx.font = "10px 'JetBrains Mono', ui-monospace, monospace";
  ctx.lineWidth = 1;
  for (let v = 0; v <= fEnd - fStart; v += GRID_PX) {
    const p = fStart + v;
    const major = v % (GRID_PX * 5) === 0;
    if (axis === "h") {
      ctx.beginPath();
      ctx.moveTo(p + 0.5, 0);
      ctx.lineTo(p + 0.5, major ? 8 : 4);
      ctx.stroke();
      if (major) ctx.fillText(String(v), p + 2, rulerSize - 8);
    } else {
      const tickStart = mirror ? rulerSize : 0;
      const tickEnd = mirror ? rulerSize - (major ? 8 : 4) : major ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(tickStart, p + 0.5);
      ctx.lineTo(tickEnd, p + 0.5);
      ctx.stroke();
      if (major) {
        ctx.save();
        ctx.translate(mirror ? 8 : rulerSize - 8, p + 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(String(v), 0, 0);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}
root.canvasgrid = {
  insert(ctx) {
    const o = ctx.args;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[canvasgrid] parent #${o.main_id} not found`);
      return;
    }
    ctx.state.guides = JSON.parse(JSON.stringify(o.guides || { v: [], h: [] }));
    ctx.state.sel = null;
    ctx.state.edges = o.edges || null;
    ctx.state.widgets = {};
    ctx.state.constraints = { v: [], h: [] };
    ctx.state.zoneSel = null;
    ctx.state.history = [];
    ctx.state.future = [];
    ctx.state.snapshots = {};
    ctx.state.baseGrid = null;
    ctx.state.activeWidth = null;
    ctx.state.schema = o.schema || "";
    ctx.state.targetGroup = o.target_group || ctx.group;
    const wrap = document.createElement("div");
    wrap.id = `${ctx.group}-${ctx.id}`;
    wrap.className = "sota-canvasgrid";
    wrap.innerHTML = `
      <div class="sota-cg-corner sota-cg-corner-tl"></div>
      <div class="sota-cg-corner sota-cg-corner-tr"></div>
      <canvas class="sota-cg-ruler sota-cg-ruler-h"></canvas>
      <canvas class="sota-cg-ruler sota-cg-ruler-v"></canvas>
      <canvas class="sota-cg-ruler sota-cg-ruler-r"></canvas>
      <div class="sota-cg-snap-markers"></div>
      <div class="sota-cg-zone-btns sota-cg-zone-btns-h"></div>
      <div class="sota-cg-zone-btns sota-cg-zone-btns-v"></div>
      <div class="sota-cg-area">
        <div class="sota-cg-frame">
          <div class="sota-cg-cells"></div>
          <div class="sota-cg-widgets"></div>
        </div>
        <div class="sota-cg-guides"></div>
        <div class="sota-cg-zone-badges"></div>
        <div class="sota-cg-edge sota-cg-edge-l" data-edge="l"><span class="sota-cg-edge-handle"></span><span class="sota-cg-edge-label"></span></div>
        <div class="sota-cg-edge sota-cg-edge-r" data-edge="r"><span class="sota-cg-edge-handle"></span><span class="sota-cg-edge-label"></span></div>
        <div class="sota-cg-edge sota-cg-edge-b" data-edge="b"><span class="sota-cg-edge-handle"></span><span class="sota-cg-edge-label"></span></div>
      </div>
    `;
    parent.appendChild(wrap);
    ctx.dom = wrap;
    const rulerH = wrap.querySelector(".sota-cg-ruler-h");
    const rulerV = wrap.querySelector(".sota-cg-ruler-v");
    const rulerR = wrap.querySelector(".sota-cg-ruler-r");
    const area = wrap.querySelector(".sota-cg-area");
    const frameEl = wrap.querySelector(".sota-cg-frame");
    const cellsEl = wrap.querySelector(".sota-cg-cells");
    const widgetsEl = wrap.querySelector(".sota-cg-widgets");
    const guidesEl = wrap.querySelector(".sota-cg-guides");
    const edgeL = wrap.querySelector(".sota-cg-edge-l");
    const edgeR = wrap.querySelector(".sota-cg-edge-r");
    const edgeB = wrap.querySelector(".sota-cg-edge-b");
    const zoneBtnsH = wrap.querySelector(".sota-cg-zone-btns-h");
    const zoneBtnsV = wrap.querySelector(".sota-cg-zone-btns-v");
    const zoneBadgesEl = wrap.querySelector(".sota-cg-zone-badges");
    const snapMarkersEl = wrap.querySelector(".sota-cg-snap-markers");
    function getAreaSize() {
      return { w: SNAP_DOWN(area.clientWidth), h: SNAP_DOWN(area.clientHeight) };
    }
    function effectiveEdges() {
      const { w, h } = getAreaSize();
      const ed = ctx.state.edges;
      const tW = ed ? ed.width : w;
      const tH = ed ? ed.height : h;
      const minW = Math.min(MIN_W, w);
      const minH = Math.min(MIN_H, h);
      const fw = Math.max(minW, SNAP_DOWN(Math.min(tW, w)));
      const fh = Math.max(minH, SNAP_DOWN(Math.min(tH, h)));
      const l = Math.max(0, SNAP_DOWN((w - fw) / 2));
      return { l, r: l + fw, b: fh, fw, fh };
    }
    function rerender() {
      const { w, h } = getAreaSize();
      const e = effectiveEdges();
      ctx.state.frameW = e.fw;
      _drawRuler(rulerH, "h", w, RULER_SIZE, e.l, e.r);
      _drawRuler(rulerV, "v", h, RULER_SIZE, 0, e.fh, false);
      _drawRuler(rulerR, "v", h, RULER_SIZE, 0, e.fh, true);
      renderFrame();
      renderGuides();
      renderCells();
      renderWidgets();
      renderZoneBtns();
      renderZoneBadges();
      renderSnapMarkers();
    }
    function renderSnapMarkers() {
      if (!snapMarkersEl) return;
      snapMarkersEl.innerHTML = "";
      const e = effectiveEdges();
      const center = (e.l + e.r) / 2;
      const widths = Object.keys(ctx.state.snapshots || {}).map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
      for (const W of widths) {
        const m = document.createElement("div");
        m.className = "sota-cg-snap-marker" + (ctx.state.activeWidth === W ? " active" : "");
        m.style.left = RULER_SIZE_LEFT + center + W / 2 + "px";
        m.title = W + "px";
        const lbl = document.createElement("span");
        lbl.className = "sota-cg-snap-marker-lbl";
        lbl.textContent = String(W);
        m.appendChild(lbl);
        m.addEventListener("mousedown", (ev) => {
          ev.stopPropagation();
          ev.preventDefault();
        });
        m.addEventListener("click", (ev) => {
          ev.stopPropagation();
          ctx.state.edges = { width: W, height: ctx.state.edges?.height ?? effectiveEdges().fh };
          applySnapshotForWidth(W);
          rerender();
          notifyChange();
        });
        m.addEventListener("contextmenu", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          delete ctx.state.snapshots[W];
          if (ctx.state.activeWidth === W) ctx.state.activeWidth = null;
          rerender();
          notifyChange();
        });
        snapMarkersEl.appendChild(m);
      }
    }
    function renderZoneBtns() {
      zoneBtnsH.innerHTML = "";
      zoneBtnsV.innerHTML = "";
      const e = effectiveEdges();
      const vBounds = guideColBounds();
      const vZones = ctx.state.constraints.v;
      for (let i = 0; i < vBounds.length - 1; i++) {
        const cx = e.l + (vBounds[i] + vBounds[i + 1]) / 2;
        const zone = vZones[i];
        ["min", "max", "lock"].forEach((key, bi) => {
          const btn = document.createElement("div");
          btn.className = "sota-cg-zone-btn";
          btn.dataset.axis = "v";
          btn.dataset.idx = String(i);
          btn.dataset.key = key;
          btn.textContent = key === "min" ? "\u22B3" : key === "max" ? "\u22B2" : "\u22A1";
          btn.style.left = cx + (bi - 1) * 17 + "px";
          if (zone) {
            const isLock = zone.min != null && zone.max != null && zone.min === zone.max;
            if (isLock && key === "lock") btn.classList.add("active");
            else if (!isLock && key === "min" && zone.min != null) btn.classList.add("active");
            else if (!isLock && key === "max" && zone.max != null) btn.classList.add("active");
          }
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            handleZoneBtnClick("v", i, key);
          });
          zoneBtnsH.appendChild(btn);
        });
      }
      const hBounds = guideRowBounds();
      const hZones = ctx.state.constraints.h;
      for (let i = 0; i < hBounds.length - 1; i++) {
        const cy = RULER_SIZE_TOP + (hBounds[i] + hBounds[i + 1]) / 2;
        const zone = hZones[i];
        ["min", "max", "lock"].forEach((key, bi) => {
          const btn = document.createElement("div");
          btn.className = "sota-cg-zone-btn sota-cg-zone-btn-v";
          btn.dataset.axis = "h";
          btn.dataset.idx = String(i);
          btn.dataset.key = key;
          btn.textContent = key === "min" ? "\u22B3" : key === "max" ? "\u22B2" : "\u22A1";
          btn.style.top = cy + (bi - 1) * 17 + "px";
          if (zone) {
            const isLock = zone.min != null && zone.max != null && zone.min === zone.max;
            if (isLock && key === "lock") btn.classList.add("active");
            else if (!isLock && key === "min" && zone.min != null) btn.classList.add("active");
            else if (!isLock && key === "max" && zone.max != null) btn.classList.add("active");
          }
          btn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            handleZoneBtnClick("h", i, key);
          });
          zoneBtnsV.appendChild(btn);
        });
      }
    }
    function renderZoneBadges() {
      zoneBadgesEl.innerHTML = "";
      const e = effectiveEdges();
      const vBounds = guideColBounds();
      const hBounds = guideRowBounds();
      const mkBadge = (text, x, y, axis, idx) => {
        if (!text) return;
        const b = document.createElement("div");
        b.className = "sota-cg-zone-badge";
        b.dataset.axis = axis;
        b.dataset.idx = String(idx);
        b.textContent = text;
        b.style.left = x + "px";
        b.style.top = y + "px";
        if (axis === "h") b.classList.add("sota-cg-zone-badge-h");
        zoneBadgesEl.appendChild(b);
      };
      const fmt = (z) => {
        if (z.min != null && z.max != null && z.min === z.max) return `\u{1F512}${z.min}`;
        const parts = [];
        if (z.min != null) parts.push(`\u2265${z.min}`);
        if (z.max != null) parts.push(`\u2264${z.max}`);
        return parts.join(" ");
      };
      const vZones = ctx.state.constraints.v;
      vZones.forEach((z, i) => {
        const cx = e.l + (vBounds[i] + vBounds[i + 1]) / 2;
        mkBadge(fmt(z), cx, 4, "v", i);
      });
      const hZones = ctx.state.constraints.h;
      hZones.forEach((z, i) => {
        const cy = (hBounds[i] + hBounds[i + 1]) / 2;
        mkBadge(fmt(z), e.l + 4, cy, "h", i);
      });
    }
    function updateZoneBtnHover(ev) {
      let vIdx = -1, hIdx = -1;
      const tgt = ev.target;
      if (tgt && tgt.classList.contains("sota-cg-zone-btn")) {
        const ax = tgt.dataset.axis;
        const idx = Number(tgt.dataset.idx);
        if (ax === "v") vIdx = idx;
        if (ax === "h") hIdx = idx;
      } else {
        const e = effectiveEdges();
        const wrapRect = wrap.getBoundingClientRect();
        const x = ev.clientX - wrapRect.left;
        const y = ev.clientY - wrapRect.top;
        const xF = x - e.l - RULER_SIZE_LEFT;
        const yF = y - RULER_SIZE_TOP;
        if (y >= 0 && y <= RULER_SIZE_TOP + e.fh) {
          const vBounds = guideColBounds();
          for (let i = 0; i < vBounds.length - 1; i++) {
            if (xF >= vBounds[i] && xF <= vBounds[i + 1]) {
              vIdx = i;
              break;
            }
          }
        }
        if (x >= 0 && x <= RULER_SIZE_LEFT + e.fw) {
          const hBounds = guideRowBounds();
          for (let i = 0; i < hBounds.length - 1; i++) {
            if (yF >= hBounds[i] && yF <= hBounds[i + 1]) {
              hIdx = i;
              break;
            }
          }
        }
      }
      zoneBtnsH.querySelectorAll(".sota-cg-zone-btn").forEach((b) => {
        b.classList.toggle("lit", Number(b.dataset.idx) === vIdx);
      });
      zoneBtnsV.querySelectorAll(".sota-cg-zone-btn").forEach((b) => {
        b.classList.toggle("lit", Number(b.dataset.idx) === hIdx);
      });
      zoneBadgesEl.querySelectorAll(".sota-cg-zone-badge").forEach((b) => {
        const ax = b.dataset.axis;
        const idx = Number(b.dataset.idx);
        b.classList.toggle("lit", ax === "v" && idx === vIdx || ax === "h" && idx === hIdx);
      });
    }
    wrap.addEventListener("mousemove", updateZoneBtnHover);
    wrap.addEventListener("mouseleave", () => {
      zoneBtnsH.querySelectorAll(".lit").forEach((b) => b.classList.remove("lit"));
      zoneBtnsV.querySelectorAll(".lit").forEach((b) => b.classList.remove("lit"));
      zoneBadgesEl.querySelectorAll(".lit").forEach((b) => b.classList.remove("lit"));
    });
    function handleZoneBtnClick(axis, idx, key) {
      const fSize = axis === "v" ? frameSize().fw : frameSize().fh;
      ensureConstraints(ctx.state, axis, fSize);
      const z = ctx.state.constraints[axis][idx];
      if (!z) return;
      pushHistory();
      const bounds = axis === "v" ? guideColBounds() : guideRowBounds();
      const size = bounds[idx + 1] - bounds[idx];
      const isLock = z.min != null && z.max != null && z.min === z.max;
      if (key === "lock") {
        if (isLock) {
          delete z.min;
          delete z.max;
        } else {
          z.min = size;
          z.max = size;
          z.nat = size;
        }
      } else if (key === "min") {
        if (z.min === size && (!z.max || z.max !== size)) delete z.min;
        else {
          z.min = size;
          if (isLock) delete z.max;
        }
      } else if (key === "max") {
        if (z.max === size && (!z.min || z.min !== size)) delete z.max;
        else {
          z.max = size;
          if (isLock) delete z.min;
        }
      }
      if (z.min != null && z.max != null && z.min > z.max) z.max = z.min;
      rerender();
      publishChange();
    }
    function renderFrame() {
      const { l, r, b, fw, fh } = effectiveEdges();
      frameEl.style.cssText = `left:${l}px;top:0;width:${fw}px;height:${fh}px;`;
      edgeL.style.left = l + "px";
      edgeL.style.height = fh + "px";
      edgeR.style.left = r + "px";
      edgeR.style.height = fh + "px";
      edgeB.style.top = fh + "px";
      edgeB.style.left = l + "px";
      edgeB.style.width = fw + "px";
      const lLbl = edgeL.querySelector(".sota-cg-edge-label");
      const rLbl = edgeR.querySelector(".sota-cg-edge-label");
      const bLbl = edgeB.querySelector(".sota-cg-edge-label");
      if (lLbl) {
        lLbl.textContent = `${fw}px`;
        lLbl.style.top = "12px";
        lLbl.style.left = `${fw / 2}px`;
      }
      if (rLbl) {
        rLbl.textContent = `${fw}px`;
        rLbl.style.top = "12px";
        rLbl.style.left = `${-fw / 2}px`;
      }
      if (bLbl) {
        bLbl.textContent = `${fh}px`;
        bLbl.style.top = `${-fh / 2}px`;
        bLbl.style.left = "20px";
      }
    }
    function frameSize() {
      const e = effectiveEdges();
      return { fw: e.fw, fh: e.fh };
    }
    function guideColBounds() {
      const fw = frameSize().fw;
      const zones = ctx.state.constraints.v;
      if (zones.length > 0) return boundsFromSizes(zonesSolve(zones, fw));
      const vGuides = ctx.state.guides.v.map((r) => Math.max(GRID_PX, Math.min(fw - GRID_PX, SNAP(r * fw)))).sort((a, b) => a - b);
      return [0, ...vGuides, fw];
    }
    function guideRowBounds() {
      const fh = frameSize().fh;
      const zones = ctx.state.constraints.h;
      if (zones.length > 0) return boundsFromSizes(zonesSolve(zones, fh));
      const hGuides = ctx.state.guides.h.map((r) => Math.max(GRID_PX, Math.min(fh - GRID_PX, SNAP(r * fh)))).sort((a, b) => a - b);
      return [0, ...hGuides, fh];
    }
    function renderGuides() {
      guidesEl.innerHTML = "";
      const e = effectiveEdges();
      const colBounds = guideColBounds();
      const rowBounds = guideRowBounds();
      colBounds.slice(1, -1).forEach((px, i) => {
        const el = document.createElement("div");
        el.className = "sota-cg-guide sota-cg-guide-v";
        el.dataset.axis = "v";
        el.dataset.idx = String(i);
        el.style.left = e.l + px + "px";
        guidesEl.appendChild(el);
      });
      rowBounds.slice(1, -1).forEach((px, i) => {
        const el = document.createElement("div");
        el.className = "sota-cg-guide sota-cg-guide-h";
        el.dataset.axis = "h";
        el.dataset.idx = String(i);
        el.style.top = px + "px";
        guidesEl.appendChild(el);
      });
    }
    function renderCells() {
      cellsEl.innerHTML = "";
      const vBounds = guideColBounds();
      const hBounds = guideRowBounds();
      for (let row = 0; row < hBounds.length - 1; row++) {
        for (let col = 0; col < vBounds.length - 1; col++) {
          const x = vBounds[col], y = hBounds[row];
          const cw = vBounds[col + 1] - x;
          const ch = hBounds[row + 1] - y;
          const c = document.createElement("div");
          c.className = "sota-cg-cell";
          c.dataset.col = String(col);
          c.dataset.row = String(row);
          c.style.cssText = `left:${x}px;top:${y}px;width:${cw}px;height:${ch}px;`;
          if (ctx.state.sel && ctx.state.sel.col === col && ctx.state.sel.row === row) {
            c.classList.add("selected");
          }
          c.addEventListener("click", () => {
            ctx.state.sel = { col, row };
            renderCells();
            ctx.fire("select", { col, row });
          });
          c.addEventListener("dragover", (ev) => {
            ev.preventDefault();
            if (ev.dataTransfer) ev.dataTransfer.dropEffect = "copy";
            c.classList.add("drop-hover");
          });
          c.addEventListener("dragleave", () => c.classList.remove("drop-hover"));
          c.addEventListener("drop", (ev) => {
            ev.preventDefault();
            c.classList.remove("drop-hover");
            const dt = ev.dataTransfer;
            const hiddenId = dt?.getData("application/x-sota-hidden") || "";
            if (hiddenId && ctx.state.widgets[hiddenId]) {
              pushHistory();
              hideAt(col, row, 1, 1, hiddenId);
              const wh = ctx.state.widgets[hiddenId];
              wh.col = col;
              wh.row = row;
              wh.visible = true;
              renderAll();
              publishChange();
              return;
            }
            const type = dt?.getData("application/x-sota-widget") || dt?.getData("text/plain") || "";
            if (!type) return;
            pushHistory();
            hideAt(col, row, 1, 1);
            const baseId = `w-${Math.random().toString(36).slice(2, 8)}`;
            const newId = `${ctx.id}-${baseId}`;
            ctx.state.widgets[newId] = { type, col, row, colSpan: 1, rowSpan: 1, dnaId: newId, cellId: baseId };
            renderAll();
            publishChange();
            ctx.fire("drop", { col, row, type });
            setTimeout(() => widgetDoms.get(newId)?.click(), 150);
          });
          cellsEl.appendChild(c);
        }
      }
    }
    function cellAt(clientX, clientY) {
      const frameRect = frameEl.getBoundingClientRect();
      const xF = clientX - frameRect.left;
      const yF = clientY - frameRect.top;
      const vBounds = guideColBounds();
      const hBounds = guideRowBounds();
      let col = -1, row = -1;
      for (let i = 0; i < vBounds.length - 1; i++) if (xF >= vBounds[i] && xF <= vBounds[i + 1]) {
        col = i;
        break;
      }
      for (let i = 0; i < hBounds.length - 1; i++) if (yF >= hBounds[i] && yF <= hBounds[i + 1]) {
        row = i;
        break;
      }
      return col < 0 || row < 0 ? null : { col, row };
    }
    const widgetDoms =   new Map();
    const widgetDna =   new Map();
    function renderWidgets() {
      const vBounds = guideColBounds();
      const hBounds = guideRowBounds();
      const maxCol = vBounds.length - 1;
      const maxRow = hBounds.length - 1;
      const seen =   new Set();
      for (const wid of Object.keys(ctx.state.widgets)) {
        const w = ctx.state.widgets[wid];
        seen.add(wid);
        if (w.visible === false) {
          const elH = widgetDoms.get(wid);
          if (elH) elH.style.display = "none";
          continue;
        }
        const col = Math.min(w.col, maxCol - 1);
        const row = Math.min(w.row, maxRow - 1);
        const cSpan = Math.min(Math.max(1, w.colSpan || 1), maxCol - col);
        const rSpan = Math.min(Math.max(1, w.rowSpan || 1), maxRow - row);
        const x = vBounds[col];
        const y = hBounds[row];
        const cw = vBounds[col + cSpan] - x;
        const ch = hBounds[row + rSpan] - y;
        let el = widgetDoms.get(wid);
        const isNew = !el;
        if (!el) {
          el = document.createElement("div");
          el.className = "sota-cg-widget";
          const contentId = w.cellId || wid;
          w.cellId = contentId;
          el.innerHTML = `
            <div class="sota-cg-widget-content" id="${contentId}"></div>
            <div class="sota-cg-widget-shield"></div>
            <span class="sota-cg-widget-hide" title="\u041F\u0440\u0438\u0445\u043E\u0432\u0430\u0442\u0438 (\u0443 \u0432\u0456\u043A\u043D\u043E \u043F\u0440\u0438\u0445\u043E\u0432\u0430\u043D\u0438\u0445)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 11a7 7 0 0 1 14 0v7a1.78 1.78 0 0 1 -3.1 1.4a1.65 1.65 0 0 0 -2.6 0a1.65 1.65 0 0 1 -2.6 0a1.65 1.65 0 0 0 -2.6 0a1.78 1.78 0 0 1 -3.1 -1.4v-7"/>
                <path d="M10 10l.01 0"/><path d="M14 10l.01 0"/>
              </svg>
            </span>
            <span class="sota-cg-widget-delete" title="\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438">\xD7</span>
            <span class="sota-cg-widget-resize" draggable="false">
              <svg width="16" height="16" viewBox="0 0 16 16">
                <path d="M6 14 L14 6 M10 14 L14 10 M13 14 L14 13" stroke="rgba(180,200,230,0.9)" stroke-width="1" fill="none" stroke-linecap="round"/>
              </svg>
            </span>
          `;
          el.draggable = false;
          widgetDoms.set(wid, el);
          widgetsEl.appendChild(el);
          const widgetDnaId = w.dnaId || wid;
          w.dnaId = widgetDnaId;
          widgetDna.set(wid, widgetDnaId);
          el.dataset.widgetId = widgetDnaId;
          el.dataset.wid = wid;
          {
            const inst = _grpOf(ctx.state.targetGroup)[widgetDnaId];
            if (inst) {
              _setOption(ctx.state.targetGroup, widgetDnaId, { main_id: contentId });
              const cd = el.querySelector(".sota-cg-widget-content");
              if (inst.dom) {
                if (cd && inst.dom.parentNode !== cd) cd.appendChild(inst.dom);
              } else {
                _activate(ctx.state.targetGroup, widgetDnaId);
              }
            } else {
              _spawn(ctx.state.targetGroup, widgetDnaId, w.type, { main_id: contentId, ...w.toolArgs || {} });
            }
          }
          el.addEventListener("click", (ev) => {
            if (ctx.dom?.classList.contains("sota-cg-preview")) return;
            const tgt = ev.target;
            if (tgt.closest(".sota-cg-widget-resize") || tgt.closest(".sota-cg-widget-delete") || tgt.closest(".sota-cg-widget-hide")) return;
            ctx.state.selectedWidget = { wid };
            widgetsEl.querySelectorAll(".sota-cg-widget.selected").forEach((w2) => w2.classList.remove("selected"));
            el.classList.add("selected");
            _S()?.selectNode?.(ctx.state.targetGroup, el.dataset.widgetId);
          });
          el.addEventListener("mousedown", (ev) => {
            if (ctx.dom?.classList.contains("sota-cg-preview")) return;
            const realWid = el.dataset.wid;
            const tgt = ev.target;
            if (tgt.closest(".sota-cg-widget-resize")) {
              ev.preventDefault();
              ev.stopPropagation();
              startWidgetResize(realWid, ev);
            } else if (tgt.closest(".sota-cg-widget-delete")) {
              ev.preventDefault();
              ev.stopPropagation();
              deleteWidget(realWid);
            } else if (tgt.closest(".sota-cg-widget-hide")) {
              ev.preventDefault();
              ev.stopPropagation();
              hideWidget(realWid);
            } else {
              startWidgetMove(realWid, ev);
            }
          });
        }
        el.style.cssText = `left:${x}px;top:${y}px;width:${cw}px;height:${ch}px;`;
      }
      for (const wid of [...widgetDoms.keys()]) {
        if (seen.has(wid)) continue;
        const el = widgetDoms.get(wid);
        _despawn(ctx.state.targetGroup, widgetDna.get(wid) || `${ctx.id}-${wid}`);
        widgetDna.delete(wid);
        el?.remove();
        widgetDoms.delete(wid);
      }
    }
    function deleteWidget(wid) {
      if (!ctx.state.widgets[wid]) return;
      pushHistory();
      _despawn(ctx.state.targetGroup, widgetDna.get(wid) || ctx.state.widgets[wid].dnaId || `${ctx.id}-${wid}`);
      widgetDna.delete(wid);
      delete ctx.state.widgets[wid];
      renderAll();
      publishChange();
    }
    function hideWidget(wid) {
      const w = ctx.state.widgets[wid];
      if (!w || w.visible === false) return;
      pushHistory();
      w.visible = false;
      renderAll();
      publishChange();
    }
    function startWidgetMove(wid, evt) {
      const startX = evt.clientX;
      const startY = evt.clientY;
      let moved = false;
      const widgetEl = widgetDoms.get(wid);
      function highlight(target) {
        cellsEl.querySelectorAll(".drop-target").forEach((c2) => c2.classList.remove("drop-target"));
        if (!target) return;
        const c = cellsEl.querySelector(`.sota-cg-cell[data-col="${target.col}"][data-row="${target.row}"]`);
        c?.classList.add("drop-target");
      }
      function onMove(ev) {
        if (!moved) {
          const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (dist < 6) return;
          moved = true;
          pushHistory();
          widgetEl?.classList.add("dragging");
          document.body.style.cursor = "grabbing";
        }
        highlight(cellAt(ev.clientX, ev.clientY));
      }
      function onUp(ev) {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        document.body.style.cursor = "";
        highlight(null);
        widgetEl?.classList.remove("dragging");
        if (!moved) return;
        const tgt = cellAt(ev.clientX, ev.clientY);
        if (!tgt) {
          deleteWidget(wid);
          return;
        }
        const w = ctx.state.widgets[wid];
        if (!w) return;
        if (w.col === tgt.col && w.row === tgt.row) {
          renderAll();
          return;
        }
        hideAt(tgt.col, tgt.row, 1, 1, wid);
        w.col = tgt.col;
        w.row = tgt.row;
        w.colSpan = 1;
        w.rowSpan = 1;
        renderAll();
        publishChange();
      }
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    }
    function startWidgetResize(wid, _evt) {
      const w = ctx.state.widgets[wid];
      if (!w) return;
      pushHistory();
      const originCol = w.col, originRow = w.row;
      function onMove(ev) {
        const tgt = cellAt(ev.clientX, ev.clientY);
        if (!tgt) return;
        const c2 = Math.max(originCol, tgt.col);
        const r2 = Math.max(originRow, tgt.row);
        w.colSpan = Math.max(1, c2 - originCol + 1);
        w.rowSpan = Math.max(1, r2 - originRow + 1);
        renderWidgets();
      }
      function onUp() {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        hideAt(w.col, w.row, w.colSpan || 1, w.rowSpan || 1, wid);
        renderAll();
        publishChange();
      }
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    }
    function hideAt(col, row, cs = 1, rs = 1, except) {
      for (const id of Object.keys(ctx.state.widgets)) {
        if (id === except) continue;
        const w2 = ctx.state.widgets[id];
        if (w2.visible === false) continue;
        const wc = w2.col, wr = w2.row, wcs = w2.colSpan || 1, wrs = w2.rowSpan || 1;
        if (col < wc + wcs && col + cs > wc && row < wr + wrs && row + rs > wr) w2.visible = false;
      }
    }
    function hiddenItems() {
      const items = [];
      for (const id of Object.keys(ctx.state.widgets)) {
        const w2 = ctx.state.widgets[id];
        if (w2.visible === false) items.push({ id, type: w2.type, label: w2.type });
      }
      return items;
    }
    function renderAll() {
      renderCells();
      renderWidgets();
    }
    function pushHistory() {
      ctx.state.history.push(cloneSnap(ctx.state));
      if (ctx.state.history.length > HISTORY_LIMIT) ctx.state.history.shift();
      ctx.state.future.length = 0;
    }
    function buildGridBase() {
      const colB = guideColBounds(), rowB = guideRowBounds();
      const colSizes = [], rowSizes = [];
      for (let i = 0; i < colB.length - 1; i++) colSizes.push(colB[i + 1] - colB[i]);
      for (let i = 0; i < rowB.length - 1; i++) rowSizes.push(rowB[i + 1] - rowB[i]);
      const vZones = ctx.state.constraints.v.length ? ctx.state.constraints.v : colSizes.map((n) => ({ nat: n }));
      const hZones = ctx.state.constraints.h.length ? ctx.state.constraints.h : rowSizes.map((n) => ({ nat: n }));
      const cells = {};
      for (const id of Object.keys(ctx.state.widgets)) {
        const w = ctx.state.widgets[id];
        const cellId = w.cellId || id;
        cells[cellId] = { col: w.col, row: w.row, colSpan: w.colSpan || 1, rowSpan: w.rowSpan || 1, visible: w.visible !== false };
      }
      return { cols: JSON.parse(JSON.stringify(vZones)), rows: JSON.parse(JSON.stringify(hZones)), cells };
    }
    ctx.state.buildGridBase = buildGridBase;
    function buildGrid() {
      const cur = buildGridBase();
      if (ctx.state.activeWidth == null) ctx.state.baseGrid = cur;
      else ctx.state.snapshots[ctx.state.activeWidth] = cur;
      const base = ctx.state.baseGrid || cur;
      const snaps = Object.entries(ctx.state.snapshots || {}).map(([w, g]) => ({ width: Number(w), cols: g.cols, rows: g.rows, cells: g.cells })).sort((a, b) => a.width - b.width);
      const out = JSON.parse(JSON.stringify(base));
      if (snaps.length) out.snapshots = snaps;
      return out;
    }
    function applyGridToState(grid, grp) {
      const toGuides = (zones) => {
        const nats = (zones || []).map((z) => z?.nat ?? 0);
        const total = nats.reduce((a, b) => a + b, 0) || 1;
        const out = [];
        let acc = 0;
        for (let i = 0; i < nats.length - 1; i++) {
          acc += nats[i];
          out.push(acc / total);
        }
        return out;
      };
      if (grid && Array.isArray(grid.cols) && grid.cols.length) {
        ctx.state.constraints.v = JSON.parse(JSON.stringify(grid.cols));
        ctx.state.guides.v = toGuides(grid.cols);
      }
      if (grid && Array.isArray(grid.rows) && grid.rows.length) {
        ctx.state.constraints.h = JSON.parse(JSON.stringify(grid.rows));
        ctx.state.guides.h = toGuides(grid.rows);
      }
      const cells = grid && grid.cells && typeof grid.cells === "object" ? grid.cells : {};
      const placement = {};
      for (const cellId of Object.keys(cells)) {
        const c = cells[cellId] || {};
        let compId = null;
        for (const id of Object.keys(grp)) {
          if (id === "main") continue;
          if (grp[id]?.entry?.[2]?.main_id === cellId) {
            compId = id;
            break;
          }
        }
        if (!compId) compId = grp[cellId] ? cellId : null;
        if (!compId) continue;
        placement[compId] = { col: c.col | 0, row: c.row | 0, colSpan: c.colSpan || 1, rowSpan: c.rowSpan || 1, visible: c.visible !== false, cellId };
      }
      const newWidgets = {};
      for (const id of Object.keys(grp)) {
        if (id === "main") continue;
        const p = placement[id];
        const cellId = p?.cellId || grp[id]?.entry?.[2]?.main_id || `cell-${id}`;
        newWidgets[id] = p ? { type: grp[id].type, col: p.col, row: p.row, colSpan: p.colSpan, rowSpan: p.rowSpan, visible: p.visible, dnaId: id, cellId } : { type: grp[id].type, col: 0, row: 0, colSpan: 1, rowSpan: 1, visible: false, dnaId: id, cellId };
      }
      ctx.state.widgets = newWidgets;
    }
    function applySnapshotForWidth(W) {
      const snaps = Object.keys(ctx.state.snapshots || {}).map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
      let pick = null;
      for (const w of snaps) if (w >= W) {
        pick = w;
        break;
      }
      if (pick === ctx.state.activeWidth) return;
      const cur = buildGridBase();
      if (ctx.state.activeWidth == null) ctx.state.baseGrid = cur;
      else ctx.state.snapshots[ctx.state.activeWidth] = cur;
      ctx.state.activeWidth = pick;
      const grp = _grpOf(ctx.state.targetGroup);
      applyGridToState(pick == null ? ctx.state.baseGrid || cur : ctx.state.snapshots[pick], grp);
      ctx.state.rerender?.();
      ctx.fire("hidden", { items: hiddenItems() });
    }
    ctx.state.applySnapshotForWidth = applySnapshotForWidth;
    function notifyChange() {
      const payload = {
        guides: JSON.parse(JSON.stringify(ctx.state.guides)),
        edges: ctx.state.edges,
        constraints: JSON.parse(JSON.stringify(ctx.state.constraints)),
        grid: buildGrid()
      };
      ctx.fire("change", payload);
      ctx.state._selfGridPub = true;
      const _pr = _setOption(ctx.state.targetGroup, "main", { grid: payload.grid });
      if (_pr && typeof _pr.finally === "function") _pr.finally(() => {
        ctx.state._selfGridPub = false;
      });
      else ctx.state._selfGridPub = false;
      ctx.fire("hidden", { items: hiddenItems() });
      if (ctx.state.schema) {
        ctx.pub(schemaTopicOf(ctx.state.schema), {
          _source: ctx.id,
          guides: payload.guides,
          edges: payload.edges,
          constraints: payload.constraints,
          grid: payload.grid,
          widgets: JSON.parse(JSON.stringify(ctx.state.widgets))
        });
      }
    }
    function publishChange() {
      notifyChange();
    }
    if (ctx.state.schema) {
      ctx.sub(schemaTopicOf(ctx.state.schema), (data) => {
        if (!data || data._source === ctx.id) return;
        let changed = false;
        if (data.guides) {
          ctx.state.guides = JSON.parse(JSON.stringify(data.guides));
          changed = true;
        }
        if ("edges" in data) {
          ctx.state.edges = data.edges;
          changed = true;
        }
        if (data.widgets) {
          ctx.state.widgets = JSON.parse(JSON.stringify(data.widgets));
          changed = true;
        }
        if (data.constraints) {
          ctx.state.constraints = JSON.parse(JSON.stringify(data.constraints));
          changed = true;
        }
        if (changed) rerender();
      });
    }
    function publishChangeAndDraw() {
      rerender();
      publishChange();
    }
    function startDragNewGuide(axis, evt) {
      evt.preventDefault();
      const areaRect = area.getBoundingClientRect();
      const tmpEl = document.createElement("div");
      tmpEl.className = `sota-cg-guide sota-cg-guide-${axis} sota-cg-guide-dragging`;
      guidesEl.appendChild(tmpEl);
      let pxPos = 0, ratio = 0, inside = false;
      function onMove(ev) {
        const e = effectiveEdges();
        if (axis === "v") {
          const x = ev.clientX - areaRect.left;
          const xF = x - e.l;
          inside = xF >= 0 && xF <= e.fw;
          pxPos = SNAP(xF);
          ratio = e.fw > 0 ? pxPos / e.fw : 0;
          tmpEl.style.left = e.l + pxPos + "px";
        } else {
          const y = ev.clientY - areaRect.top;
          inside = y >= 0 && y <= e.fh;
          pxPos = SNAP(y);
          ratio = e.fh > 0 ? pxPos / e.fh : 0;
          tmpEl.style.top = pxPos + "px";
        }
        tmpEl.style.opacity = inside ? "1" : "0.3";
      }
      function onUp() {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        tmpEl.remove();
        if (!inside) return;
        pushHistory();
        const useConstraint = ctx.state.constraints[axis].length > 0;
        if (useConstraint) {
          const bounds = axis === "v" ? guideColBounds() : guideRowBounds();
          let zoneIdx = 0;
          for (let i = 0; i < bounds.length - 1; i++) {
            if (pxPos > bounds[i] && pxPos < bounds[i + 1]) {
              zoneIdx = i;
              break;
            }
          }
          const z = ctx.state.constraints[axis][zoneIdx];
          if (z) {
            const leftSize = Math.max(GRID_PX, pxPos - bounds[zoneIdx]);
            const rightSize = Math.max(GRID_PX, bounds[zoneIdx + 1] - pxPos);
            const totalNat = z.nat;
            const sumS = leftSize + rightSize;
            const leftNat = SNAP(totalNat * leftSize / sumS);
            const rightNat = totalNat - leftNat;
            const newL = { nat: leftNat };
            const newR = { nat: rightNat };
            if (z.max != null) {
              newL.max = SNAP(z.max * leftSize / sumS);
              newR.max = z.max - newL.max;
            }
            if (z.min != null) {
              newL.min = SNAP(z.min * leftSize / sumS);
              newR.min = z.min - newL.min;
            }
            ctx.state.constraints[axis].splice(zoneIdx, 1, newL, newR);
          }
        } else {
          ctx.state.guides[axis].push(ratio);
          ctx.state.guides[axis].sort((a, b) => a - b);
        }
        publishChangeAndDraw();
      }
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    }
    rulerH.addEventListener("mousedown", (e) => startDragNewGuide("h", e));
    rulerV.addEventListener("mousedown", (e) => startDragNewGuide("v", e));
    rulerR.addEventListener("mousedown", (e) => startDragNewGuide("v", e));
    guidesEl.addEventListener("mousedown", (evt) => {
      const target = evt.target;
      if (!target.classList.contains("sota-cg-guide")) return;
      evt.preventDefault();
      const axis = target.dataset.axis;
      const idx = Number(target.dataset.idx);
      const areaRect = area.getBoundingClientRect();
      target.classList.add("sota-cg-guide-dragging");
      let inside = true;
      let moved = false;
      const useConstraint = ctx.state.constraints[axis].length > 0;
      let startBounds = [];
      let origMin;
      let origMax;
      let ratioFallback = ctx.state.guides[axis][idx];
      function onMove(ev) {
        if (!moved) {
          pushHistory();
          moved = true;
          if (useConstraint) {
            startBounds = (axis === "v" ? guideColBounds() : guideRowBounds()).slice();
            origMin = ctx.state.constraints[axis][idx]?.min;
            origMax = ctx.state.constraints[axis][idx]?.max;
          }
        }
        const e = effectiveEdges();
        const fSize = axis === "v" ? e.fw : e.fh;
        const coord = axis === "v" ? ev.clientX - areaRect.left - e.l : ev.clientY - areaRect.top;
        inside = coord >= 0 && coord <= fSize;
        const snapped = SNAP(coord);
        if (useConstraint && startBounds.length > 0) {
          const lo = startBounds[idx] + GRID_PX;
          const hi = startBounds[idx + 2] - GRID_PX;
          const clamped = Math.max(lo, Math.min(hi, snapped));
          const newLeftSize = clamped - startBounds[idx];
          const newRightSize = startBounds[idx + 2] - clamped;
          const leftZone = ctx.state.constraints[axis][idx];
          const rightZone = ctx.state.constraints[axis][idx + 1];
          if (leftZone) {
            leftZone.nat = newLeftSize;
            leftZone.min = newLeftSize;
            leftZone.max = newLeftSize;
          }
          if (rightZone) {
            rightZone.nat = newRightSize;
          }
          rerender();
        } else {
          ratioFallback = fSize > 0 ? snapped / fSize : 0;
          if (axis === "v") target.style.left = e.l + snapped + "px";
          else target.style.top = snapped + "px";
        }
        target.style.opacity = inside ? "1" : "0.3";
      }
      function onUp() {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        if (!moved) {
          target.classList.remove("sota-cg-guide-dragging");
          return;
        }
        if (useConstraint) {
          const leftZone = ctx.state.constraints[axis][idx];
          if (!inside) {
            const rightZone = ctx.state.constraints[axis][idx + 1];
            if (rightZone && leftZone) rightZone.nat += leftZone.nat;
            ctx.state.constraints[axis].splice(idx, 1);
          } else if (leftZone) {
            if (origMin !== void 0) leftZone.min = origMin;
            else delete leftZone.min;
            if (origMax !== void 0) leftZone.max = origMax;
            else delete leftZone.max;
          }
        } else {
          if (!inside) {
            ctx.state.guides[axis].splice(idx, 1);
          } else {
            ctx.state.guides[axis][idx] = ratioFallback;
            ctx.state.guides[axis].sort((a, b) => a - b);
          }
        }
        publishChangeAndDraw();
      }
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });
    function startEdgeDrag(which, evt) {
      evt.preventDefault();
      const areaRect = area.getBoundingClientRect();
      const e0 = effectiveEdges();
      if (!ctx.state.edges) ctx.state.edges = { width: e0.fw, height: e0.fh };
      let moved = false;
      const clickedEdge = which === "l" ? edgeL : which === "r" ? edgeR : edgeB;
      clickedEdge.classList.add("dragging");
      function onMove(ev) {
        if (!moved) {
          pushHistory();
          moved = true;
        }
        const { w, h } = getAreaSize();
        const ed = ctx.state.edges;
        const centerX = w / 2;
        const minW = Math.min(MIN_W, w);
        const minH = Math.min(MIN_H, h);
        if (which === "r" || which === "l") {
          const x = ev.clientX - areaRect.left;
          let half = which === "r" ? SNAP(x) - centerX : centerX - SNAP(x);
          half = Math.max(minW / 2, Math.min(half, centerX, w - centerX));
          ed.width = SNAP(half * 2);
          applySnapshotForWidth(ed.width);
        } else {
          const y = ev.clientY - areaRect.top;
          ed.height = Math.max(minH, Math.min(h, SNAP(y)));
        }
        rerender();
      }
      function onUp() {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        clickedEdge.classList.remove("dragging");
        if (moved) publishChange();
      }
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    }
    edgeL.addEventListener("mousedown", (e) => startEdgeDrag("l", e));
    edgeR.addEventListener("mousedown", (e) => startEdgeDrag("r", e));
    edgeB.addEventListener("mousedown", (e) => startEdgeDrag("b", e));
    rerender();
    function hydrateFromGrid() {
      const grp = _grpOf(ctx.state.targetGroup);
      if (!grp || !grp["main"]) return;
      const grid = grp["main"].entry?.[2]?.grid;
      if (!grid) return;
      ctx.state.baseGrid = { cols: grid.cols || [], rows: grid.rows || [], cells: grid.cells || {} };
      ctx.state.activeWidth = null;
      if (Array.isArray(grid.snapshots)) {
        for (const s of grid.snapshots) {
          if (s && typeof s.width === "number") ctx.state.snapshots[s.width] = { cols: s.cols || [], rows: s.rows || [], cells: s.cells || {} };
        }
      }
      applyGridToState(ctx.state.baseGrid, grp);
      applySnapshotForWidth(frameSize().fw);
      setTimeout(() => {
        try {
          ctx.fire("hidden", { items: hiddenItems() });
        } catch {
        }
      }, 0);
    }
    hydrateFromGrid();
    if (!ctx.state.baseGrid) ctx.state.baseGrid = buildGridBase();
    function widByDna(id) {
      if (ctx.state.widgets[id]) return id;
      for (const k of Object.keys(ctx.state.widgets)) if (ctx.state.widgets[k].dnaId === id) return k;
      return null;
    }
    ctx.sub(`${ctx.state.targetGroup}.@c`, (env) => {
      if (!env) return;
      for (const _id of Object.keys(env)) {
        const data = _cartToKind(_id, env[_id]);
        if (!data || !data.id) continue;
        if (data.id === "main") {
          if (data.kind === "option" && data.patch && "grid" in data.patch && !ctx.state._selfGridPub) {
            hydrateFromGrid();
          }
          continue;
        }
        if (data.kind === "spawn") {
          if (widByDna(data.id)) continue;
          const m = _grpOf(ctx.state.targetGroup)[data.id]?.entry?.[2]?.main_id;
          const clean = m && !/^scope_|[-_]hidden$/.test(m) ? m : `cell-${data.id}`;
          ctx.state.widgets[data.id] = { type: data.type, col: 0, row: 0, colSpan: 1, rowSpan: 1, visible: false, dnaId: data.id, cellId: clean };
          ctx.fire("hidden", { items: hiddenItems() });
        } else if (data.kind === "despawn") {
          const wid = widByDna(data.id);
          if (wid) {
            delete ctx.state.widgets[wid];
            widgetDna.delete(wid);
            rerender();
            ctx.fire("hidden", { items: hiddenItems() });
          }
        }
      }
    });
    const ro = new ResizeObserver(() => rerender());
    ro.observe(area);
    ctx.state.ro = ro;
    ctx.state.rerender = rerender;
    ctx.state.pushHistory = pushHistory;
    ctx.state.notifyChange = notifyChange;
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Delete" && ev.key !== "Backspace") return;
      const t = ev.target;
      if (t && t.matches('input,textarea,select,[contenteditable="true"]')) return;
      const sel = ctx.state.selectedWidget;
      if (!sel?.wid) return;
      ev.preventDefault();
      deleteWidget(sel.wid);
      ctx.state.selectedWidget = null;
    });
  },
  setEdges(ctx, args) {
    if (args && typeof args === "object") {
      ctx.state.pushHistory?.();
      ctx.state.edges = {
        width: Number(args.width ?? 0),
        height: Number(args.height ?? 0)
      };
      ctx.state.rerender?.();
      ctx.state.notifyChange?.();
    }
  },
  setDevice(ctx, args) {
    const mode = args?.mode || args?.key;
    const preset = DEVICE_PRESETS[mode];
    if (!preset) {
      console.warn(`[canvasgrid] unknown device "${mode}"`);
      return;
    }
    ctx.state.pushHistory?.();
    ctx.state.edges = { width: preset.width, height: preset.height || 600 };
    ctx.state.applySnapshotForWidth?.(preset.width);
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  update(ctx, args) {
    let changed = false;
    if (args.guides) {
      ctx.state.guides = JSON.parse(JSON.stringify(args.guides));
      changed = true;
    }
    if (args.constraints) {
      ctx.state.constraints = JSON.parse(JSON.stringify(args.constraints));
      changed = true;
    }
    if (changed) ctx.state.rerender?.();
  },
  undo(ctx) {
    if (!ctx.state.history?.length) return;
    ctx.state.future.push(cloneSnap(ctx.state));
    const prev = ctx.state.history.pop();
    ctx.state.guides = prev.guides;
    ctx.state.edges = prev.edges;
    ctx.state.widgets = prev.widgets;
    ctx.state.constraints = prev.constraints;
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  redo(ctx) {
    if (!ctx.state.future?.length) return;
    ctx.state.history.push(cloneSnap(ctx.state));
    const next = ctx.state.future.pop();
    ctx.state.guides = next.guides;
    ctx.state.edges = next.edges;
    ctx.state.widgets = next.widgets;
    ctx.state.constraints = next.constraints;
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  setZoneConstraint(ctx, args) {
    const axis = args?.axis;
    const idx = Number(args?.idx);
    const key = args?.key;
    if (axis !== "v" && axis !== "h") return;
    if (Number.isNaN(idx)) return;
    if (key !== "min" && key !== "max") return;
    const z = ctx.state.constraints[axis]?.[idx];
    if (!z) return;
    ctx.state.pushHistory?.();
    const val = args?.val;
    if (val == null || val === "") delete z[key];
    else z[key] = Math.max(0, Math.round(Number(val) / GRID_PX) * GRID_PX);
    if (z.min != null && z.max != null && z.min > z.max) {
      if (key === "min") z.max = z.min;
      else z.min = z.max;
    }
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  resetZoneConstraint(ctx, args) {
    const axis = args?.axis;
    const idx = Number(args?.idx);
    if (axis !== "v" && axis !== "h") return;
    if (Number.isNaN(idx)) return;
    const z = ctx.state.constraints[axis]?.[idx];
    if (!z) return;
    ctx.state.pushHistory?.();
    delete z.min;
    delete z.max;
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  saveSnapshot(ctx, args) {
    const w = Number(args?.width ?? ctx.state.edges?.width ?? ctx.state.frameW);
    if (!w || Number.isNaN(w)) {
      console.warn("[canvasgrid] saveSnapshot: \u043D\u0435\u0432\u0456\u0434\u043E\u043C\u0430 \u0448\u0438\u0440\u0438\u043D\u0430 \u0444\u043E\u0440\u043C\u0438");
      return;
    }
    const cur = ctx.state.buildGridBase?.();
    if (ctx.state.activeWidth == null) ctx.state.baseGrid = cur;
    ctx.state.snapshots[w] = cur;
    ctx.state.activeWidth = w;
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  deleteSnapshot(ctx, args) {
    const w = Number(args?.width ?? args?.name);
    if (Number.isNaN(w) || !ctx.state.snapshots?.[w]) return;
    delete ctx.state.snapshots[w];
    if (ctx.state.activeWidth === w) ctx.state.activeWidth = null;
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  loadSnapshot(ctx, args) {
    const w = Number(args?.width ?? args?.name);
    if (Number.isNaN(w)) return;
    ctx.state.pushHistory?.();
    ctx.state.applySnapshotForWidth?.(w);
    ctx.state.notifyChange?.();
  },
  addWidget(ctx, args) {
    const col = Number(args?.col), row = Number(args?.row);
    const type = args?.type;
    if (!type || Number.isNaN(col) || Number.isNaN(row)) return;
    ctx.state.pushHistory?.();
    const baseId = `w-${Math.random().toString(36).slice(2, 8)}`;
    const wid = args?.wid || `${ctx.id}-${baseId}`;
    ctx.state.widgets[wid] = { type, col, row, colSpan: 1, rowSpan: 1, dnaId: wid, cellId: args?.wid ? `cell-${wid}` : baseId };
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  removeWidget(ctx, args) {
    const wid = args?.wid;
    if (!wid || !ctx.state.widgets[wid]) return;
    ctx.state.pushHistory?.();
    delete ctx.state.widgets[wid];
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  toggleGuides(ctx, args) {
    const dom = ctx.dom;
    if (!dom) return;
    if (typeof args?.on === "boolean") dom.classList.toggle("sota-cg-guides-off", !args.on);
    else dom.classList.toggle("sota-cg-guides-off");
  },
  togglePreview(ctx, args) {
    const dom = ctx.dom;
    if (!dom) return;
    if (typeof args?.on === "boolean") dom.classList.toggle("sota-cg-preview", args.on);
    else dom.classList.toggle("sota-cg-preview");
  },
  restoreWidget(ctx, args) {
    const wid = args?.wid || args?.id;
    ctx.state.pushHistory?.();
    const w = wid ? ctx.state.widgets[wid] : null;
    if (w) {
      w.visible = true;
      if (args?.col != null) w.col = Number(args.col);
      if (args?.row != null) w.row = Number(args.row);
    } else {
      const type = args?.type;
      if (!type) return;
      const id = wid || `${ctx.id}-w-${Math.random().toString(36).slice(2, 8)}`;
      const m = _grpOf(ctx.state.targetGroup)[id]?.entry?.[2]?.main_id;
      ctx.state.widgets[id] = {
        type,
        col: args?.col != null ? Number(args.col) : 0,
        row: args?.row != null ? Number(args.row) : 0,
        colSpan: 1,
        rowSpan: 1,
        visible: true,
        dnaId: id,
        cellId: m || `cell-${id}`
      };
    }
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  },
  setWidgetVisible(ctx, args) {
    const key = args?.id ?? args?.wid;
    if (!key) return;
    let wid = ctx.state.widgets[key] ? key : null;
    if (!wid) for (const k of Object.keys(ctx.state.widgets)) {
      if (ctx.state.widgets[k].dnaId === key) {
        wid = k;
        break;
      }
    }
    if (!wid) return;
    ctx.state.pushHistory?.();
    ctx.state.widgets[wid].visible = args?.visible === true || args?.visible === "true";
    ctx.state.rerender?.();
    ctx.state.notifyChange?.();
  }
};
export {};
