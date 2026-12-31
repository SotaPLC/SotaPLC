const _S = () => window.sota;
function _grpOf(group) {
  const out = {};
  for (const i of _S()?.list?.(group) || [])
    out[i.id] = {
      type: i.type,
      dom: i.dom,
      args: Object.assign({}, i.vars, i.args),
      state: i.state,
      entry: [i.type, "insert", Object.assign({}, i.vars, i.args), i.links]
    };
  return out;
}
function _spawnEnv(group, id, env) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "c", ...env } } });
}
function _spawn(group, id, type, args) {
  _spawnEnv(group, id, { "@k": type, ...args || {} });
}
function _despawn(group, id) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "d" } } });
}
function _setOption(group, id, patch) {
  if (!_grpOf(group)[id]) return;
  void _S()?.dna?.({ [group]: { [id]: { "@c": "u", ...patch || {} } } });
}
function _addLink(group, id, name, target) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "u", "@l": { [name]: target } } } });
}
function _delLink(group, id, name) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "u", "@l": { [name]: null } } } });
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
    return { kind: "spawn", id, type: slot["@k"], args };
  }
  if (cmd === "u") {
    const l = slot["@l"];
    if (l && typeof l === "object") {
      const names = Object.keys(l);
      if (names.length === 1) {
        const name = names[0], tgt = l[name];
        if (tgt == null) return { kind: "link-del", srcId: id, linkName: name };
        return { kind: "link-add", srcId: id, linkName: name, target: tgt };
      }
    }
    const patch = {};
    for (const k of Object.keys(slot)) {
      if (k.charCodeAt(0) === 64) continue;
      patch[k] = slot[k];
    }
    return { kind: "option", id, patch };
  }
  return null;
}
root.logiceditor = {
  async insert(ctx) {
    const o = ctx.args;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[logiceditor] parent #${o.main_id} not found`);
      return;
    }
    const targetGroup = o.target_group || ctx.group;
    let konturPoints = { L: [], R: [], T: [], B: [] };
    try {
      await _S()?.resolve?.("main");
      const mp = _S()?.conf?.("main")?.points;
      if (mp) konturPoints = mp;
    } catch (e) {
      console.warn("[logiceditor] kontur points fetch failed:", e);
    }
    const wrap = document.createElement("div");
    wrap.id = `${ctx.group}-${ctx.id}`;
    wrap.className = "sota-logiceditor";
    wrap.innerHTML = `
      <div class="sota-le-field">
        <svg class="sota-le-canvas" onselectstart="return false">
          <g class="sota-le-root">
            <g class="sota-le-layer-wires"></g>
            <g class="sota-le-layer-kontur"></g>
            <g class="sota-le-layer-comps"></g>
            <g class="sota-le-layer-pending"></g>
          </g>
        </svg>
      </div>
      <div class="sota-le-hidden" id="${ctx.group}-${ctx.id}-hidden" style="display:none"></div>
    `;
    parent.appendChild(wrap);
    ctx.dom = wrap;
    const G = 6;
    const PORT_D = "M-1 -2 A2 4 0 0 1 1 -2 L3 0 A4 2 0 0 1 3 2 H-3 A4 2 0 0 1 -3 0 L-1 -2";
    const PORT_STYLE = {
      normal: { fill: "green", stroke: "#005400", scale: 1 },
      hover: { fill: "#00ee00", stroke: "#004400", scale: 1.5 },
      compat: { fill: "#00ccff", stroke: "#0088bb", scale: 1 },
      snap: { fill: "#ff8800", stroke: "#884400", scale: 1.8 }
    };
    const COMPAT = { R: "L", L: "R", T: "B", B: "T" };
    const svg = wrap.querySelector(".sota-le-canvas");
    const layer_wires = wrap.querySelector(".sota-le-layer-wires");
    const layer_kontur = wrap.querySelector(".sota-le-layer-kontur");
    const layer_comps = wrap.querySelector(".sota-le-layer-comps");
    const layer_pend = wrap.querySelector(".sota-le-layer-pending");
    const nodes = {};
    const links = {};
    const all_ports = [];
    let mouse_mode = null;
    let drag_id = null;
    let drag_shift = [0, 0];
    let wire_src = null;
    let wire_done = false;
    let wire_was = null;
    let frame_id = null;
    let kontur_hinted = false;
    let resize_id = null;
    let resize_start = null;
    const selection =   new Set();
    let busSel = [], busId = null, selWait = false;
    const selOwn = () => [...selection].filter((id) => nodes[id] && !nodes[id].frame);
    function selTell() {
      if (selWait) return;
      selWait = true;
      queueMicrotask(() => {
        selWait = false;
        const ids = selOwn();
        if (ids.length === busSel.length && ids.every((id) => busSel.includes(id))) return;
        _S()?.pub?.(`${targetGroup}.@c`, { editor: { "@f": "select", id: ids.includes(busId) ? busId : ids.length ? ids[ids.length - 1] : busId, ids } });
      });
    }
    let box_start = null;
    let drag_pending = false;
    let drag_origin = [0, 0];
    let drag_origin_pos = null;
    let drag_group_origins = {};
    const link_pts = {};
    const link_bend = {};
    let wire_seg_id = null;
    let wire_seg_axis = null;
    let wire_seg_prop = null;
    let wire_seg_start = null;
    let hovered_wire_id = null;
    let currentZoom = 1, view_x = 0, view_y = 0;
    const VIEWS = window.__sotaLeViews ||= {};
    const le_root = svg.querySelector(".sota-le-root"), le_field = wrap.querySelector(".sota-le-field");
    function view_apply() {
      le_root.setAttribute("transform", `translate(${view_x},${view_y}) scale(${currentZoom})`);
      const c = G * currentZoom;
      le_field.style.backgroundSize = `${c}px ${c}px`;
      le_field.style.backgroundPosition = `${view_x + c}px ${view_y + c}px`;
      VIEWS[targetGroup] = [currentZoom, view_x, view_y];
    }
    function view_zoom(k, sx, sy) {
      k = Math.min(4, Math.max(0.25, k));
      view_x = sx - (sx - view_x) * k / currentZoom;
      view_y = sy - (sy - view_y) * k / currentZoom;
      currentZoom = k;
      view_apply();
    }
    function view_fit() {
      const b = le_root.getBBox(), r = svg.getBoundingClientRect(), pad = 24;
      if (!b.width || !b.height || !r.width || !r.height) return;
      currentZoom = Math.min(1.5, Math.max(0.25, Math.min((r.width - 2 * pad) / b.width, (r.height - 2 * pad) / b.height)));
      view_x = (r.width - b.width * currentZoom) / 2 - b.x * currentZoom;
      view_y = (r.height - b.height * currentZoom) / 2 - b.y * currentZoom;
      view_apply();
    }
    if (VIEWS[targetGroup]) [currentZoom, view_x, view_y] = VIEWS[targetGroup];
    view_apply();
    ctx.state.view = {
      get k() { return currentZoom; }, get x() { return view_x; }, get y() { return view_y; },
      reset() { currentZoom = 1; view_x = 0; view_y = 0; view_apply(); },
      fit: view_fit
    };
    svg.addEventListener("wheel", (e) => {
      if (e.target?.closest?.("foreignObject")) return;
      e.preventDefault();
      const r = svg.getBoundingClientRect(), d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
      view_zoom(currentZoom * Math.exp(-d * 0.0015), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    let view_pan = null;
    svg.addEventListener("pointerdown", (e) => {
      if (e.button !== 1) return;
      e.preventDefault();
      view_pan = [e.clientX - view_x, e.clientY - view_y, e.pointerId];
      svg.setPointerCapture(e.pointerId);
      svg.style.cursor = "grabbing";
    });
    svg.addEventListener("pointermove", (e) => {
      if (!view_pan || e.pointerId !== view_pan[2]) return;
      view_x = e.clientX - view_pan[0];
      view_y = e.clientY - view_pan[1];
      view_apply();
    });
    const view_pan_end = (e) => { if (!view_pan || e.pointerId !== view_pan[2]) return; view_pan = null; svg.style.cursor = ""; };
    svg.addEventListener("pointerup", view_pan_end);
    svg.addEventListener("pointercancel", view_pan_end);
    svg.addEventListener("auxclick", (e) => { if (e.button === 1) e.preventDefault(); });
    function se(tag, attrs) {
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
      return el;
    }
    function port_style(el, state, lp, tp, rot) {
      const s = PORT_STYLE[state];
      el.setAttribute("fill", s.fill);
      el.setAttribute("stroke", s.stroke);
      el.setAttribute("transform", `translate(${lp},${tp}) rotate(${rot}) scale(${s.scale})`);
    }
    function tooltip_show(text, x, y) {
      if (!text) return;
      let tip = document.getElementById("sota-le-tooltip");
      if (!tip) {
        tip = document.createElement("div");
        tip.id = "sota-le-tooltip";
        tip.style.cssText = "position:fixed;z-index:99;pointer-events:none;display:none;padding:3px 8px;font:11px/1.4 var(--font-mono,monospace);color:var(--text,#181d21);background:var(--surface,#fff);border:1px solid var(--border-2,#c4cbcc);border-radius:var(--radius,4px);box-shadow:0 4px 12px var(--shadow,rgba(24,29,33,.18))";
        document.body.appendChild(tip);
      }
      tip.textContent = text;
      tip.style.left = x + 12 + "px";
      tip.style.top = y + 12 + "px";
      tip.style.display = "block";
    }
    function tooltip_hide() {
      const tip = document.getElementById("sota-le-tooltip");
      if (tip) tip.style.display = "none";
    }
    function linkedNames(dnaId) {
      const out =   new Set();
      const grp = _grpOf(targetGroup);
      if (!Object.keys(grp).length) return out;
      const own = grp[dnaId]?.entry?.[3];
      if (reach?.id === dnaId) out.reach = reach.side;
      if (dnaId !== "main") { out.src = new Set(Object.keys(own || {}).filter((k) => Array.isArray(own[k]))); out.dst = new Set(); }
      if (own) for (const k of Object.keys(own)) out.add(k);
      for (const k of Object.keys(grp)) {
        const rl = grp[k]?.entry?.[3];
        if (!rl) continue;
        for (const ln of Object.keys(rl)) {
          const t = rl[ln];
          if (Array.isArray(t) && t[0] === dnaId) { out.add(t[1]); out.dst?.add(t[1]); }
        }
      }
      return out;
    }
    let reach = null, keepBend = false;
    const isFlat = (id) => !!svg.querySelector(`g[data-widget-id="${id}"] .sota-node-flat`);
    const softIn = (id, side) => (_S()?.pointsOf?.(targetGroup, id)?.[side] || []).filter((p) => p.soft);
    const ptsSig = (id) => { const p = _S()?.pointsOf?.(targetGroup, id), l = linkedNames(id); return p ? ["L", "R", "T", "B"].map((s) => visiblePts(p, s, l).map((x) => x.name).join()).join("|") : null; };
    function repoint(id) {
      const type = _grpOf(targetGroup)[id]?.type, points = _S()?.pointsOf?.(targetGroup, id);
      if (!nodes[id] || !type || !points) return;
      const pos = [...nodes[id].pos], sel = selection.has(id), bus = busSel;
      keepBend = true;
      try { removeNode(id); } finally { keepBend = false; }
      comp_add(id, { name: type, points, frame: false }, pos);
      hydrateLinks();
      if (sel) node_select(id, true);
      busSel = bus;
    }
    function softSync() {
      const off = Object.keys(nodes).filter((id) => !nodes[id].frame && nodes[id].sig != null && nodes[id].sig !== ptsSig(id));
      if (off.length && mouse_mode) return true;
      off.forEach(repoint);
      return false;
    }
    function reachTo(gx, gy) {
      const side = wire_src && COMPAT[wire_src.side], hit = side && Object.keys(nodes).find((id) => { const n = nodes[id]; return !n.frame && id !== wire_src.comp && gx > n.pos[0] - 2 && gx < n.pos[0] + n.l + 3 && gy > n.pos[1] - 2 && gy < n.pos[1] + n.h + 3 && document.getElementById(id + "_body")?.getClientRects().length; });
      const id = hit && !isFlat(hit) && (reach?.id === hit || softIn(hit, side).length) ? hit : null, was = reach?.id || null;
      if (id && was === id) { reach.at = [gx, gy]; return; }
      if (id === was) return;
      reach = id ? { id, side, at: [gx, gy] } : null;
      for (const x of [was, id]) if (x && nodes[x]?.sig !== ptsSig(x)) repoint(x);
      if (id) all_ports.forEach((p) => { if (p.dataset.comp === id && p.dataset.side === side && !port_used(id, p.dataset.phys, +p.dataset.idx)) port_style(p, "compat", +p.dataset.lp, +p.dataset.tp, +p.dataset.rot); });
    }
    function reachPort(id) {
      if (reach?.id !== id) return null;
      const n = nodes[id], far = (p) => { const [x, y] = phys_ep(n, p.dataset.phys, +p.dataset.idx, ...n.pos); return Math.hypot(x - reach.at[0], y - reach.at[1]); };
      return all_ports.filter((p) => p.dataset.comp === id && p.dataset.side === reach.side && softIn(id, reach.side).some((x) => x.name === p.dataset.label) && !port_used(id, p.dataset.phys, +p.dataset.idx)).sort((a, b) => far(a) - far(b))[0] || null;
    }
    function connectNamed(id, name, src, tries = 0) {
      if ((_S()?.pointsOf?.(targetGroup, id)?.[COMPAT[src.side]] || []).some((p) => p.name === name)) {
        const me = dnaIdFor(src.comp), out = src.side === "R" || src.side === "B";
        _addLink(targetGroup, out ? me : id, out ? src.label : name, out ? [id, name, {}] : [me, src.label, {}]);
        scheduleHydrateLinks();
        publishChange();
      } else if (tries < 60) setTimeout(() => connectNamed(id, name, src, tries + 1), 16);
    }
    function visiblePts(pts, side, linked) {
      return (pts?.[side] || []).filter((p) => p && (p.visible !== false || linked?.reach === side && p.soft || linked && ((side === "R" || side === "B" ? linked.src : linked.dst) || linked).has(p.name)));
    }
    function dotOf(id, pts) {
      const look = _S()?.getEditor?.(targetGroup, id)?.icon, l = (pts?.L || []).length, r = (pts?.R || []).length;
      return Math.min(l, r) > 1 || Math.max(l, r) > 3 ? 0 : look === "dot-up" ? 1 : look === "dot-down" ? -1 : 0;
    }
    function dotSides(pts, dot) {
      const out = { T: [], B: [], L: [], R: [] };
      for (const s of ["L", "R"]) (pts[s] || []).forEach((p, i) => out[i ? ((i === 1) === (dot > 0) ? "T" : "B") : s].push([p, s]));
      return out;
    }
    function comp_add(id, cfg, pos, ow, oh) {
      const pts = cfg.points;
      const linked = linkedNames(cfg.frame ? "main" : id);
      let w = 5, h = 5;
      const wn = Math.max(visiblePts(pts, "T", linked).length, visiblePts(pts, "B", linked).length);
      const hn = Math.max(visiblePts(pts, "L", linked).length, visiblePts(pts, "R", linked).length);
      if (wn > 5) w = wn % 2 === 0 ? wn + 1 : wn;
      if (hn > 5) h = hn % 2 === 0 ? hn + 1 : hn;
      const flat = !cfg.frame && !!_S()?.conf?.(cfg.name)?.flat;
      const dot = flat ? dotOf(id, pts) : 0;
      if (flat) { w = 1; h = dot ? 1 : Math.max(1, hn); }
      const csz = !cfg.frame && !flat ? _S()?.conf?.(cfg.name)?.size : null;
      if (Array.isArray(csz) && csz[0] > 0 && csz[1] > 0) { w = Math.max(csz[0] | 0, wn); h = Math.max(csz[1] | 0, hn); }
      const rsz = !cfg.frame && !flat && _S()?.conf?.(cfg.name)?.resize ? _S().conf(cfg.name) : null;
      const esz = rsz ? _S()?.getEditor?.(targetGroup, id)?.size : null;
      if (Array.isArray(esz) && esz[0] > 0 && esz[1] > 0) { w = Math.max(esz[0] | 0, rsz.minsize?.[0] | 0, wn); h = Math.max(esz[1] | 0, rsz.minsize?.[1] | 0, hn); }
      if (cfg.frame && ow == null) w = 80;
      if (cfg.frame && oh == null) h = 60;
      if (ow != null) w = ow;
      if (oh != null) h = oh;
      nodes[id] = { pos: [...pos], l: w, h, p0_ports: {}, p1_ports: {}, frame: !!cfg.frame };
      if (!cfg.frame && !flat) nodes[id].sig = ptsSig(id);
      if (cfg.frame) {
        if (frame_id && nodes[frame_id]) {
          console.warn("\u041A\u043E\u043D\u0442\u0443\u0440 \u0432\u0436\u0435 \u0456\u0441\u043D\u0443\u0454");
          return null;
        }
        frame_id = id;
      }
      const gx = (pos[0] - 1) * G;
      const gy = (pos[1] - 1) * G + 2;
      const g = se("g", { id, transform: `translate(${gx},${gy})` });
      g.dataset.widgetId = id;
      let isDebugNode = false;
      if (cfg.frame) {
        g.append(
          se("rect", {
            id: id + "_body",
            transform: "translate(6,4)",
            width: G * (w + 1),
            height: G * (h + 1),
            rx: 6,
            ry: 6,
            stroke: "rgba(79,142,247,0.5)",
            fill: "rgba(79,142,247,0.03)",
            "stroke-width": 1.5
          })
        );
      } else {
        const cx = G * (w + 1) / 2 + 6, cy = G * (h + 1) / 2 + 4;
        const nodeType = cfg.name || String(id).split("_")[0];
        isDebugNode = _S()?.conf?.(nodeType)?.category === "Debug";
        g.append(
          se("rect", { transform: "translate(6,4)", width: G * (w + 1), height: G * (h + 1), rx: 2, ry: 2, class: "sota-node-back", fill: "#0a0c10", "fill-opacity": 0.8, "pointer-events": "none" }),
          se("rect", {
            id: id + "_body",
            transform: "translate(6,4)",
            width: G * (w + 1),
            height: G * (h + 1),
            rx: 2,
            ry: 2,
            stroke: "rgba(255,255,255,0.2)",
            fill: "rgba(255,255,255,0.07)",
            "stroke-width": 1
          })
        );
        const ICON = 18;
        if (flat) {
          const nl = visiblePts(pts, "L", linked).length, nr = visiblePts(pts, "R", linked).length, mid = 6 + G * (w + 1) / 2, yy = (i) => 10 + i * G;
          const nn = Math.max(nl, nr, 1), ds = dot && dotSides(pts, dot);
          for (const r of g.querySelectorAll("rect")) { if (r.classList.contains("sota-node-back")) r.setAttribute("fill-opacity", "0"); else r.classList.add("sota-flat-body"); }
          let d = `M${mid} ${yy(0)}V${yy(nn - 1)}`;
          if (dot) d = (ds.L.length ? `M6 10H${mid}` : "") + (ds.R.length ? `M${mid} 10H18` : "") + (ds.T.length ? `M${mid} 4V10` : "") + (ds.B.length ? `M${mid} 10V16` : "");
          else for (let i = 0; i < nl; i++) d += `M6 ${yy(i)}H${mid}`;
          if (!dot) for (let i = 0; i < nr; i++) d += `M${mid} ${yy(i)}H${6 + G * (w + 1)}`;
          g.append(se("path", { d, stroke: "rgb(184,199,219)", "stroke-width": 1.2, fill: "none", "pointer-events": "none", class: "sota-node-flat" }));
          if (dot) { g.classList.add("sota-dot"); g.append(se("circle", { cx: mid, cy: 10, r: 3, fill: "#4f8ef7", "pointer-events": "none", class: "sota-dot-c" })); }
        }
        if (!isDebugNode && !flat) (_S()?.nodeIcon?.(targetGroup, id) || window.__sotaTypeIcon?.(nodeType)).then((svgStr) => {
          if (!svgStr) return;
          let s = svgStr;
          if (!/\sxmlns=/.test(s)) s = s.replace(/<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
          const colored = s.replace(/currentColor/g, "rgb(184,199,219)");
          const uri = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(colored);
          const img = se("image", {
            x: cx - ICON / 2,
            y: cy - ICON / 2 + 1,
            width: ICON,
            height: ICON,
            "pointer-events": "none"
          });
          img.setAttribute("href", uri);
          img.setAttributeNS("http://www.w3.org/1999/xlink", "href", uri);
          g.append(img);
        });
        const edName = _S()?.getEditor?.(targetGroup, id)?.name;
        const lbl = se("text", {
          id: id + "_lbl",
          transform: `translate(${G * (w + 1) / 2 + 6}, ${G * (h + 1) + 15})`,
          "text-anchor": "middle",
          fill: "rgba(180,195,215,0.7)",
          "font-size": 9,
          "font-family": "monospace",
          "pointer-events": "none"
        });
        lbl.textContent = edName || nodeType;
        if (!flat) g.append(lbl);
      }
      const hit = se("rect", { id: id + "_hit", width: G * (w + 3), height: G * (h + 4), "fill-opacity": 0 });
      if (!cfg.frame) {
        hit.addEventListener("dblclick", (e) => {
          const nodeType = cfg.name || String(id).split("_")[0];
          const conf = _S()?.conf?.(nodeType);
          if (conf?.category !== "Platform" && !conf?.mono) return;
          e.stopPropagation();
          e.preventDefault();
          window.__sotaOpenScope?.(id);
        });
        hit.addEventListener("mouseenter", () => {
          if (mouse_mode === "wire" || mouse_mode === "box") return;
          const b = document.getElementById(id + "_body");
          if (b) {
            b.setAttribute("fill", "rgba(79,142,247,0.15)");
            b.setAttribute("stroke", "rgba(79,142,247,0.6)");
          }
        });
        hit.addEventListener("mouseleave", () => {
          const b = document.getElementById(id + "_body");
          if (b) {
            b.setAttribute("fill", "rgba(255,255,255,0.07)");
            b.setAttribute("stroke", "rgba(255,255,255,0.2)");
          }
        });
        hit.addEventListener("mousedown", (e) => {
          if (mouse_mode) return;
          e.stopPropagation();
          if (e.shiftKey) {
            node_select(id, !selection.has(id));
            return;
          }
          if (!selection.has(id)) {
            clear_selection();
            node_select(id, true);
          }
          _S()?.selectNode?.(targetGroup, id);
          const r = svg.getBoundingClientRect();
          const mx = (e.clientX - r.left - view_x) / currentZoom;
          const my = (e.clientY - r.top - view_y) / currentZoom;
          const n = nodes[id];
          drag_pending = true;
          drag_id = id;
          drag_origin = [mx, my];
          drag_shift = [mx - (n.pos[0] - 1) * G, my - (n.pos[1] - 1) * G - 2];
        });
        hit.addEventListener("mouseup", () => {
          if (mouse_mode === "wire" && wire_src) wireDropOnNode(id);
        });
      }
      g.appendChild(hit);
      if (!cfg.frame) {
        g.append(se("rect", {
          id: id + "_sel",
          transform: "translate(5,3)",
          width: G * (w + 1) + 2,
          height: G * (h + 1) + 2,
          rx: 3,
          ry: 3,
          stroke: "#ff8800",
          fill: "none",
          "stroke-width": 2,
          display: "none",
          "pointer-events": "none"
        }));
      }
      if (cfg.frame) {
        hit.addEventListener("mousedown", () => {
          _S()?.selectNode?.(targetGroup, "main");
        });
        hit.addEventListener("mouseup", (e) => {
          if (mouse_mode !== "wire" || !wire_src) return;
          const r = svg.getBoundingClientRect();
          wireDropOnNode(id, (e.clientX - r.left - view_x) / currentZoom / G, (e.clientY - r.top - view_y) / currentZoom / G);
        });
        const cx = 6 + G * (w + 1) - 3, cy = 4 + G * (h + 1) - 3;
        const rh = se("g", { id: id + "_resize", transform: `translate(${cx},${cy})`, cursor: "se-resize" });
        [[-2, 0, 0, -2], [-5, 0, 0, -5], [-8, 0, 0, -8]].forEach(
          ([x1, y1, x2, y2]) => rh.append(se("line", { x1, y1, x2, y2, stroke: "#7799bb", "stroke-width": 1.5, "stroke-linecap": "round" }))
        );
        rh.append(se("rect", { x: -11, y: -11, width: 13, height: 13, "fill-opacity": 0 }));
        rh.addEventListener("mousedown", (e) => {
          if (mouse_mode) return;
          e.stopPropagation();
          mouse_mode = "resize";
          resize_id = id;
          const r = svg.getBoundingClientRect();
          resize_start = { mx: (e.clientX - r.left - view_x) / currentZoom, my: (e.clientY - r.top - view_y) / currentZoom, w: nodes[id].l, h: nodes[id].h };
        });
        g.appendChild(rh);
      }
      const side_cfg = [
        ["T", 0, 0, 0, 1],
        ["B", 0, 14 + h * G, 0, -1],
        ["L", 2, -2, 90, -1],
        ["R", 16 + w * G, -2, 90, 1]
      ];
      side_cfg.forEach(([s, tx, ty, rot_s, sy]) => {
        const sg = se("g", { id: `${id}_side_${s}` });
        let tf = `translate(${tx},${ty})`;
        if (rot_s) tf += ` rotate(${rot_s})`;
        if (sy < 0) tf += ` scale(1,-1)`;
        sg.setAttribute("transform", tf);
        const compat0 = cfg.frame ? COMPAT[s] : s;
        const vector0 = cfg.frame ? s === "R" || s === "B" ? "p1" : "p0" : s === "R" || s === "B" ? "p0" : "p1";
        const plist = dot ? dotSides(pts, dot)[s] : visiblePts(pts, s, linked);
        plist.forEach((p, i) => {
          let compat_side = compat0, vector = vector0;
          if (dot) { compat_side = p[1]; vector = p[1] === "R" ? "p0" : "p1"; p = p[0]; }
          const name = p?.name || "";
          const dnaType = p?.type || "";
          const lp = 12 + i * G;
          const tp = i % 2 === 0 ? 3 : 5;
          const rot = i % 2 === 0 ? 180 : 0;
          const type = dot || s === "L" || s === "R" ? "H" : "V";
          const pe = se("path", { d: PORT_D, "stroke-width": 1 });
          pe.dataset.comp = id;
          pe.dataset.side = compat_side;
          pe.dataset.phys = s;
          pe.dataset.idx = String(i + 1);
          pe.dataset.type = type;
          pe.dataset.vector = vector;
          pe.dataset.lp = String(lp);
          pe.dataset.tp = String(tp);
          pe.dataset.rot = String(rot);
          pe.dataset.label = name;
          pe.dataset.dnaType = dnaType;
          port_style(pe, "normal", lp, tp, rot);
          pe.addEventListener("mouseenter", (e) => {
            if (mouse_mode === "wire" && wire_src) {
              if (COMPAT[wire_src.side] === compat_side && !port_used(pe.dataset.comp, pe.dataset.phys, +pe.dataset.idx)) {
                port_style(pe, "snap", lp, tp, rot);
              }
            } else if (!mouse_mode) {
              port_style(pe, "hover", lp, tp, rot);
            }
            tooltip_show(pe.dataset.label, e.clientX, e.clientY);
          });
          pe.addEventListener("mouseleave", () => {
            if (mouse_mode === "wire" && wire_src) {
              if (COMPAT[wire_src.side] === compat_side) port_style(pe, "compat", lp, tp, rot);
            } else {
              port_style(pe, "normal", lp, tp, rot);
            }
            tooltip_hide();
          });
          pe.addEventListener("mousedown", (e) => {
            if (mouse_mode) return;
            e.stopPropagation();
            wire_start(pe);
          });
          pe.addEventListener("mouseup", () => {
            if (mouse_mode !== "wire" || !wire_src) return;
            if (COMPAT[wire_src.side] !== compat_side) return;
            if (port_used(pe.dataset.comp, pe.dataset.phys, +pe.dataset.idx)) return;
            wire_done = true;
            wire_finish(pe);
          });
          all_ports.push(pe);
          sg.appendChild(pe);
        });
        g.appendChild(sg);
      });
      if (isDebugNode) {
        const fo = document.createElementNS("http://www.w3.org/2000/svg", "foreignObject");
        fo.setAttribute("x", "6");
        fo.setAttribute("y", "4");
        fo.setAttribute("width", String(G * (w + 1)));
        fo.setAttribute("height", String(G * (h + 1)));
        const host = document.createElement("div");
        host.id = `${id}-lehost`;
        host.style.cssText = "width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;box-sizing:border-box;padding:2px;pointer-events:auto";
        fo.setAttribute("pointer-events", "none");
        fo.appendChild(host);
        g.appendChild(fo);
      }
      ;
      if (rsz) {
        const rh = se("g", { id: id + "_resize", transform: `translate(${6 + G * (w + 1) - 3},${4 + G * (h + 1) - 3})`, cursor: "se-resize" });
        [[-2, 0, 0, -2], [-5, 0, 0, -5], [-8, 0, 0, -8]].forEach(([x1, y1, x2, y2]) => rh.append(se("line", { x1, y1, x2, y2, stroke: "#7799bb", "stroke-width": 1.5, "stroke-linecap": "round" })));
        rh.append(se("rect", { x: -11, y: -11, width: 13, height: 13, "fill-opacity": 0 }));
        rh.addEventListener("mousedown", (e) => {
          if (mouse_mode) return;
          e.stopPropagation();
          mouse_mode = "resize";
          resize_id = id;
          const r = svg.getBoundingClientRect();
          resize_start = { mx: (e.clientX - r.left - view_x) / currentZoom, my: (e.clientY - r.top - view_y) / currentZoom, w: nodes[id].l, h: nodes[id].h };
        });
        g.appendChild(rh);
      }
      (cfg.frame ? layer_kontur : layer_comps).appendChild(g);
      if (isDebugNode) {
        const nType = cfg.name || String(id).split("_")[0];
        const host = document.getElementById(`${id}-lehost`);
        if (host && !host.dataset.grab) {
          host.dataset.grab = "1";
          host.addEventListener("mousedown", (e) => {
            if (e.button || mouse_mode || e.target.closest('input,textarea,select,[data-drag="own"]')) return;
            const x0 = e.clientX, y0 = e.clientY;
            const quit = () => { removeEventListener("mousemove", move, true); removeEventListener("mouseup", quit, true); };
            const move = (m) => {
              if (Math.hypot(m.clientX - x0, m.clientY - y0) < 5) return;
              quit();
              const mute = (c) => { c.stopImmediatePropagation(); c.preventDefault(); };
              host.addEventListener("click", mute, true);
              addEventListener("mouseup", () => setTimeout(() => host.removeEventListener("click", mute, true), 0), { capture: true, once: true });
              document.getElementById(id + "_hit")?.dispatchEvent(new MouseEvent("mousedown", { clientX: x0, clientY: y0, button: 0 }));
            };
            addEventListener("mousemove", move, true);
            addEventListener("mouseup", quit, true);
          }, true);
        }
        const inst = _grpOf(targetGroup)[id];
        if (inst?.dom && host) {
          if (inst.dom.parentNode !== host) host.appendChild(inst.dom);
          try {
            _setOption(targetGroup, id, { main_id: `${id}-lehost` });
          } catch {
          }
        } else if (host) {
          const args = {  ...inst?.args,  main_id: `${id}-lehost` };
          const tool = _S()?.getEditor?.(targetGroup)?.tools?.[id];
          if (tool) for (const k of Object.keys(tool)) {
            if (["@k", "@f", "@l", "@v", "_cell", "_cellId", "main_id"].includes(k)) continue;
            args[k] = tool[k];
          }
          try {
            _spawn(targetGroup, id, nType, args);
          } catch (e) {
            console.warn("[logiceditor] debug-widget spawn", id, e);
          }
        }
      }
    }
    const pend_line = se("line", {
      stroke: "#4488ff",
      "stroke-width": 2,
      "stroke-dasharray": "5 3",
      opacity: 0.9,
      "pointer-events": "none",
      display: "none"
    });
    const pend_dot = se("circle", {
      r: 2.5,
      fill: "#4488ff",
      "fill-opacity": 0.2,
      stroke: "#4488ff",
      "stroke-width": 1.5,
      "pointer-events": "none",
      display: "none"
    });
    layer_pend.append(pend_line, pend_dot);
    const box_rect = se("rect", {
      stroke: "#ff8800",
      "stroke-width": 1.5,
      "stroke-dasharray": "4 3",
      fill: "rgba(255,136,0,0.06)",
      display: "none",
      "pointer-events": "none"
    });
    layer_pend.appendChild(box_rect);
    function pend_show(x1, y1, x2, y2) {
      pend_line.setAttribute("x1", String(x1));
      pend_line.setAttribute("y1", String(y1));
      pend_line.setAttribute("x2", String(x2));
      pend_line.setAttribute("y2", String(y2));
      pend_dot.setAttribute("cx", String(x2));
      pend_dot.setAttribute("cy", String(y2));
      pend_line.setAttribute("display", "");
      pend_dot.setAttribute("display", "");
    }
    function pend_hide() {
      pend_line.setAttribute("display", "none");
      pend_dot.setAttribute("display", "none");
    }
    function phys_ep(n, phys, idx, x, y) {
      if (phys === "R") return [x + n.l + 1, y + idx];
      if (phys === "L") return [x, y + idx];
      if (phys === "B") return [x + idx, y + n.h + 1];
      return [x + idx, y];
    }
    function port_used(comp_id, phys, idx) {
      const n = nodes[comp_id];
      for (const { side, idx: i } of Object.values(n.p0_ports)) if (side === phys && i === idx) return true;
      for (const { side, idx: i } of Object.values(n.p1_ports)) if (side === phys && i === idx) return true;
      return false;
    }
    function wire_start(pe) {
      const compat = pe.dataset.side;
      const phys = pe.dataset.phys;
      const cid = pe.dataset.comp;
      const idx = +pe.dataset.idx;
      if (port_used(cid, phys, idx)) {
        const n2 = nodes[cid];
        let lid = null, end = null;
        for (const [l, p] of Object.entries(n2.p0_ports)) if (p.side === phys && p.idx === idx) {
          lid = l;
          end = "p0";
          break;
        }
        if (!lid) {
          for (const [l, p] of Object.entries(n2.p1_ports)) if (p.side === phys && p.idx === idx) {
            lid = l;
            end = "p1";
            break;
          }
        }
        if (!lid) return;
        const other_end = end === "p0" ? "p1" : "p0";
        let other_comp = null, other_phys = null, other_idx = null;
        for (const [nid, nd] of Object.entries(nodes)) {
          const ports = other_end === "p0" ? nd.p0_ports : nd.p1_ports;
          if (ports[lid]) {
            other_comp = nid;
            other_phys = ports[lid].side;
            other_idx = ports[lid].idx;
            break;
          }
        }
        const SRC_SIDES =   new Set(["R", "B"]);
        const thisIsSrc = SRC_SIDES.has(pe.dataset.side);
        const srcDom = thisIsSrc ? cid : other_comp || cid;
        const srcLabel = thisIsSrc ? pe.dataset.label || "" : all_ports.find((p) => p.dataset.comp === other_comp && p.dataset.phys === other_phys && +p.dataset.idx === other_idx)?.dataset.label || "";
        let was = null;
        if (srcLabel) {
          { const S = _S(), id = dnaIdFor(srcDom), to = S?.list?.(targetGroup)?.find((x) => x.id === id)?.links?.[srcLabel], bend = S?.getEditor?.(targetGroup, lid)?.bend;
            was = Array.isArray(to) ? { lid, id, name: srcLabel, to: [...to], bend: bend && Object.keys(bend).length ? { ...bend } : null } : null; }
          _delLink(targetGroup, dnaIdFor(srcDom), srcLabel);
        }
        Object.values(nodes).forEach((nd) => {
          delete nd.p0_ports[lid];
          delete nd.p1_ports[lid];
        });
        delete links[lid];
        dotMarks();
        delete link_pts[lid];
        delete link_bend[lid];
        if (Object.keys(_S()?.getEditor?.(targetGroup, lid)?.bend || {}).length) _S().setEditor(targetGroup, lid, { bend: {} });
        if (hovered_wire_id === lid) {
          hovered_wire_id = null;
          svg.style.cursor = "";
        }
        document.getElementById(lid)?.remove();
        if (other_comp) {
          const fixed_pe = all_ports.find((p) => p.dataset.comp === other_comp && p.dataset.phys === other_phys && +p.dataset.idx === other_idx);
          if (fixed_pe) { wire_start(fixed_pe); wire_was = was; }
        }
        return;
      }
      const n = nodes[cid];
      const [cx, cy] = n.pos;
      const ep = phys_ep(n, phys, idx, cx, cy);
      wire_src = {
        side: compat,
        phys,
        ep,
        type: pe.dataset.type,
        vector: pe.dataset.vector,
        comp: cid,
        idx,
        label: pe.dataset.label || ""
      };
      mouse_mode = "wire";
      wire_done = false;
      wire_was = null;
      all_ports.forEach((p) => {
        if (p.dataset.comp === cid && p.dataset.side === compat) return;
        if (COMPAT[compat] === p.dataset.side && !port_used(p.dataset.comp, p.dataset.phys, +p.dataset.idx)) {
          port_style(p, "compat", +p.dataset.lp, +p.dataset.tp, +p.dataset.rot);
        }
      });
      pend_show(ep[0] * G, ep[1] * G, ep[0] * G, ep[1] * G);
    }
    function wire_finish(tgt_pe, srcArg) {
      const src = srcArg || wire_src;
      if (!src) return;
      const tgt_phys = tgt_pe.dataset.phys;
      const tc = tgt_pe.dataset.comp;
      const ti = +tgt_pe.dataset.idx;
      const tgtLabel = tgt_pe.dataset.label || "";
      const tn = nodes[tc];
      if (!tn) return;
      const [tx, ty] = tn.pos;
      const tep = phys_ep(tn, tgt_phys, ti, tx, ty);
      const SRC_SIDES =   new Set(["R", "B"]);
      const startIsSrc = SRC_SIDES.has(src.side);
      const srcDom = startIsSrc ? src.comp : tc;
      const srcLabel = startIsSrc ? src.label || "" : tgtLabel;
      const tgtDom = startIsSrc ? tc : src.comp;
      const tgtFn = startIsSrc ? tgtLabel : src.label || "";
      const lid = srcLabel ? ("wh_" + dnaIdFor(srcDom) + "__" + srcLabel).replace(/[^\w]/g, "_") : `w_${Date.now()}`;
      let p0, p1, p0_comp, p1_comp, p0_phys, p1_phys, p0_idx, p1_idx, p0_label, p1_label;
      if (src.vector === "p0") {
        p0 = src.ep;
        p1 = tep;
        p0_comp = src.comp;
        p1_comp = tc;
        p0_phys = src.phys;
        p1_phys = tgt_phys;
        p0_idx = src.idx;
        p1_idx = ti;
        p0_label = src.label || "";
        p1_label = tgtLabel;
      } else {
        p0 = tep;
        p1 = src.ep;
        p0_comp = tc;
        p1_comp = src.comp;
        p0_phys = tgt_phys;
        p1_phys = src.phys;
        p0_idx = ti;
        p1_idx = src.idx;
        p0_label = tgtLabel;
        p1_label = src.label || "";
      }
      nodes[p0_comp].p0_ports[lid] = { side: p0_phys, idx: p0_idx, label: p0_label };
      nodes[p1_comp].p1_ports[lid] = { side: p1_phys, idx: p1_idx, label: p1_label };
      link_add(lid, [src.type, p0, p1, dotEnds(p0_comp, p0_phys, p1_comp, p1_phys)]);
      if (srcLabel && tgtFn) {
        _addLink(targetGroup, dnaIdFor(srcDom), srcLabel, [dnaIdFor(tgtDom), tgtFn, {}]);
      }
      publishChange();
    }
    function wire_cancel() {
      pend_hide();
      all_ports.forEach((p) => {
        port_style(p, "normal", +p.dataset.lp, +p.dataset.tp, +p.dataset.rot);
      });
      wire_src = null;
      mouse_mode = null;
      kontur_drop_hint(false);
    }
    function kontur_drop_hint(on) {
      if (on === kontur_hinted) return;
      kontur_hinted = on;
      if (!frame_id) return;
      const b = document.getElementById(frame_id + "_body");
      if (!b) return;
      if (on) {
        b.setAttribute("stroke", "rgba(79,142,247,1)");
        b.setAttribute("stroke-width", "2.5");
        b.setAttribute("fill", "rgba(79,142,247,0.10)");
      } else {
        b.setAttribute("stroke", "rgba(79,142,247,0.5)");
        b.setAttribute("stroke-width", "1.5");
        b.setAttribute("fill", "rgba(79,142,247,0.03)");
      }
    }
    function node_select(id, sel) {
      const el = document.getElementById(id + "_sel");
      if (!el) return;
      selTell();
      if (sel) {
        selection.add(id);
        el.setAttribute("display", "");
      } else {
        selection.delete(id);
        el.setAttribute("display", "none");
      }
    }
    function clear_selection() {
      [...selection].forEach((id) => node_select(id, false));
    }
    function delete_selected() {
      const ids = [...selection];
      selection.clear();
      ids.forEach((id) => {
        const n = nodes[id];
        if (!n || n.frame || getComputedStyle(document.getElementById(id) || svg).display === "none") return;
        _despawn(targetGroup, id);
      });
      publishChange();
    }
    function link_add(id, data) {
      dotMarks();
      links[id] = data;
      const savedBend = _S()?.getEditor?.(targetGroup, id)?.bend;
      if (savedBend && Object.keys(savedBend).length) link_bend[id] = { ...savedBend };
      const col = data[0] === "H" ? "#4f8ef7" : "#f25757";
      layer_wires.append(se("path", { id, d: link_tracing(id)[0], stroke: col, "stroke-width": 1.5, fill: "transparent" }));
    }
    function link_edit(id, upd) {
      if (upd.p0) links[id][1] = upd.p0;
      if (upd.p1) links[id][2] = upd.p1;
      delete link_bend[id];
      if (Object.keys(_S()?.getEditor?.(targetGroup, id)?.bend || {}).length) _S().setEditor(targetGroup, id, { bend: {} });
      document.getElementById(id)?.setAttribute("d", link_tracing(id)[0]);
    }
    function dotEnds(a, pa, b, pb) {
      const v = (id, s) => (document.getElementById(id)?.classList.contains("sota-dot") ? { T: 1, B: -1 }[s] || 0 : 0);
      return { v0: v(a, pa), v1: v(b, pb) };
    }
    function dotTrace(p0, p1, b, v0, v1) {
      const [x0, y0] = p0, [x1, y1] = p1, e = [...p1, 4], up = v1 || v0;
      const my = b?.y ?? (up > 0 ? Math.min(y0, y1) - 3 : Math.max(y0, y1) + 3);
      if (v0 && v1) return [p0, [x0, my], [x1, my], e];
      if (v1) return x1 > x0 && (y1 - y0) * v1 > 0 ? [p0, [x1, y0], e] : [p0, [b?.lx ?? x0 + 1, y0], [b?.lx ?? x0 + 1, my], [x1, my], e];
      return x1 > x0 && (y0 - y1) * v0 > 0 ? [p0, [x0, y1], e] : [p0, [x0, my], [b?.rx ?? x1 - 1, my], [b?.rx ?? x1 - 1, y1], e];
    }
    let dotRaf = 0;
    function dotMarks() {
      if (!dotRaf) dotRaf = requestAnimationFrame(() => { dotRaf = 0; for (const p of all_ports) if (nodes[p.dataset.comp] && p.closest(".sota-dot")) p.classList.toggle("sota-wired", port_used(p.dataset.comp, p.dataset.phys, +p.dataset.idx)); });
    }
    function link_tracing(id) {
      const blok = 1;
      const [type, p0, p1] = links[id];
      const inv = links[id][3] || {}, o0 = inv.s ? -blok : blok, o1 = inv.t ? -blok : blok;
      const [x0, y0] = p0, [x1, y1] = p1;
      const dx = x1 - x0, dy = y1 - y0;
      const b = link_bend[id];
      let pts = [];
      if (inv.v0 || inv.v1) {
        pts = dotTrace(p0, p1, b, inv.v0, inv.v1);
      } else if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
        pts = [p0, [...p1, 4]];
      } else if (type === "H") {
        if (x0 < x1) {
          if (y0 === y1) {
            pts = [p0, [...p1, 4]];
          } else if (dx > 1) {
            const mx = b && b.x != null ? Math.min(Math.max(b.x, x0 + 1), x1 - 1) : Math.floor((x0 + x1) / 2);
            pts = [p0, [mx, y0, 2], [mx, y1, 3], [...p1, 4]];
          } else {
            const my = b && b.y != null ? b.y : Math.floor((y0 + y1) / 2);
            const lx = b && b.lx != null ? b.lx : x0 + o0, rx = b && b.rx != null ? b.rx : x1 - o1;
            pts = [p0, [lx, y0], [lx, my], [rx, my], [rx, y1], [...p1, 4]];
          }
        } else {
          const my = b && b.y != null ? b.y : Math.abs(dy) <= 1 ? y0 > y1 ? y1 - 2 : y0 - 2 : Math.floor((y0 + y1) / 2);
          const lx = b && b.lx != null ? b.lx : x0 + o0, rx = b && b.rx != null ? b.rx : x1 - o1;
          pts = [p0, [lx, y0], [lx, my], [rx, my], [rx, y1], [...p1, 4]];
        }
      } else {
        if (y0 < y1) {
          if (x0 === x1) {
            pts = [p0, p1];
          } else if (dy > 1) {
            const my = b && b.y != null ? Math.min(Math.max(b.y, y0 + 1), y1 - 1) : Math.floor((y0 + y1) / 2);
            pts = [p0, [x0, my], [x1, my], p1];
          } else {
            const mx = b && b.x != null ? b.x : Math.floor((x0 + x1) / 2);
            const ty = b && b.ty != null ? b.ty : y0 + o0, by = b && b.by != null ? b.by : y1 - o1;
            pts = [p0, [x0, ty], [mx, ty], [mx, by], [x1, by], [...p1, 4]];
          }
        } else {
          const mx = b && b.x != null ? b.x : Math.abs(dx) <= 1 ? x0 > x1 ? x1 - 2 : x0 - 2 : Math.floor((x0 + x1) / 2);
          const ty = b && b.ty != null ? b.ty : y0 + o0, by = b && b.by != null ? b.by : y1 - o1;
          pts = [p0, [x0, ty], [mx, ty], [mx, by], [x1, by], [...p1, 4]];
        }
      }
      link_pts[id] = pts;
      return line_build(pts);
    }
    function wire_mid_axis(lid) {
      const pts = link_pts[lid];
      if (!pts) return "x";
      const mid = Math.floor((pts.length - 1) / 2);
      return Math.abs(pts[mid][1] - pts[mid + 1][1]) < 0.1 ? "y" : "x";
    }
    function seg_drag_info(lid, idx) {
      const pts = link_pts[lid];
      if (!pts || pts.length < 4) return null;
      const [type] = links[lid];
      const n = pts.length;
      if (n === 4) {
        if (idx !== 1) return null;
        const axis = wire_mid_axis(lid);
        const val = axis === "x" ? pts[1][0] : pts[1][1];
        return { axis, prop: axis, val };
      }
      const dv = links[lid][3] || {};
      if (dv.v1) return idx === 1 ? { axis: "x", prop: "lx", val: pts[1][0] } : idx === 2 ? { axis: "y", prop: "y", val: pts[2][1] } : null;
      if (dv.v0) return idx === 1 ? { axis: "y", prop: "y", val: pts[1][1] } : idx === 2 ? { axis: "x", prop: "rx", val: pts[2][0] } : null;
      if (type === "H") {
        if (idx === 1) return { axis: "x", prop: "lx", val: pts[1][0] };
        if (idx === 2) return { axis: "y", prop: "y", val: pts[2][1] };
        if (idx === 3) return { axis: "x", prop: "rx", val: pts[3][0] };
      } else {
        if (idx === 1) return { axis: "y", prop: "ty", val: pts[1][1] };
        if (idx === 2) return { axis: "x", prop: "x", val: pts[2][0] };
        if (idx === 3) return { axis: "y", prop: "by", val: pts[3][1] };
      }
      return null;
    }
    function find_wire_segment(id, mx, my) {
      const pts = link_pts[id];
      if (!pts || pts.length < 3) return null;
      const gx = mx / G, gy = my / G, tol = 1;
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        if (Math.abs(ay - by) < 0.1) {
          const x1 = Math.min(ax, bx), x2 = Math.max(ax, bx);
          if (Math.abs(gy - ay) < tol && gx > x1 - tol && gx < x2 + tol) return { idx: i, axis: "y", val: ay };
        } else {
          const y1 = Math.min(ay, by), y2 = Math.max(ay, by);
          if (Math.abs(gx - ax) < tol && gy > y1 - tol && gy < y2 + tol) return { idx: i, axis: "x", val: ax };
        }
      }
      return null;
    }
    function line_build(pts) {
      const r = 3;
      let d = "", mask = "";
      const n = pts.length;
      pts.forEach((pt, i) => {
        const x = pt[0] * G, y = pt[1] * G;
        if (i === 0) {
          d = `M${x},${y}`;
          mask = d;
        } else if (i === n - 1) {
          d += ` L${x},${y}`;
          mask += ` L${x},${y}`;
        } else {
          mask += ` L${x},${y}`;
          const px = pts[i - 1][0] * G, py = pts[i - 1][1] * G;
          const nx = pts[i + 1][0] * G, ny = pts[i + 1][1] * G;
          if (y > ny && x > px) d += ` L${x - r},${y} S${x},${y} ${x},${y - r}`;
          else if (y > ny && x < px) d += ` L${x + r},${y} S${x},${y} ${x},${y - r}`;
          else if (y < ny && x > px) d += ` L${x - r},${y} S${x},${y} ${x},${y + r}`;
          else if (y < ny && x < px) d += ` L${x + r},${y} S${x},${y} ${x},${y + r}`;
          else if (y < py && x > nx) d += ` L${x},${y + r} S${x},${y} ${x - r},${y}`;
          else if (y < py && x < nx) d += ` L${x},${y + r} S${x},${y} ${x + r},${y}`;
          else if (y > py && x > nx) d += ` L${x},${y - r} S${x},${y} ${x - r},${y}`;
          else if (y > py && x < nx) d += ` L${x},${y - r} S${x},${y} ${x + r},${y}`;
          else d += ` L${x},${y}`;
        }
      });
      return [d, mask];
    }
    const isFree = (id) => !!_S()?.conf?.(_grpOf(targetGroup)[id]?.type)?.free;
    function frame_min_size(id) {
      const f = nodes[id];
      let min_w = 8, min_h = 8;
      Object.entries(nodes).forEach(([nid, n]) => {
        if (n.frame || isFree(nid)) return;
        min_w = Math.max(min_w, n.pos[0] + n.l + 2 - f.pos[0]);
        min_h = Math.max(min_h, n.pos[1] + n.h + 2 - f.pos[1]);
      });
      return [min_w, min_h];
    }
    function applyFrameSize(id, new_w, new_h) {
      const n = nodes[id];
      if (!n) return;
      n.l = new_w;
      n.h = new_h;
      const [fx, fy] = n.pos;
      document.getElementById(id + "_body").setAttribute("width", String(G * (new_w + 1)));
      document.getElementById(id + "_body").setAttribute("height", String(G * (new_h + 1)));
      { const bk = document.getElementById(id)?.querySelector(":scope > rect.sota-node-back"); if (bk) { bk.setAttribute("width", String(G * (new_w + 1))); bk.setAttribute("height", String(G * (new_h + 1))); } }
      document.getElementById(id + "_hit").setAttribute("width", String(G * (new_w + 3)));
      document.getElementById(id + "_hit").setAttribute("height", String(G * (new_h + 4)));
      document.getElementById(id + "_resize").setAttribute(
        "transform",
        `translate(${6 + G * (new_w + 1) - 3},${4 + G * (new_h + 1) - 3})`
      );
      document.getElementById(`${id}_side_B`).setAttribute("transform", `translate(0,${14 + new_h * G}) scale(1,-1)`);
      document.getElementById(`${id}_side_R`).setAttribute("transform", `translate(${16 + new_w * G},-2) rotate(90)`);
      Object.entries(n.p0_ports).forEach(([lid, { side, idx }]) => link_edit(lid, { p0: phys_ep(n, side, idx, fx, fy) }));
      Object.entries(n.p1_ports).forEach(([lid, { side, idx }]) => link_edit(lid, { p1: phys_ep(n, side, idx, fx, fy) }));
    }
    function frame_resize(id, new_w, new_h) {
      applyFrameSize(id, new_w, new_h);
      _S()?.setEditor?.(targetGroup, id, { size: [new_w, new_h] });
    }
    function applyNodePos(id, pos) {
      const n = nodes[id];
      if (!n) return;
      if (!n.frame && frame_id && nodes[frame_id] && !isFree(id)) {
        const f = nodes[frame_id];
        pos[0] = Math.max(f.pos[0] + 2, Math.min(f.pos[0] + f.l - n.l - 1, pos[0]));
        pos[1] = Math.max(f.pos[1] + 2, Math.min(f.pos[1] + f.h - n.h - 1, pos[1]));
      }
      nodes[id].pos = [...pos];
      const [x, y] = pos;
      Object.entries(n.p0_ports).forEach(([lid, { side, idx }]) => link_edit(lid, { p0: phys_ep(n, side, idx, x, y) }));
      Object.entries(n.p1_ports).forEach(([lid, { side, idx }]) => link_edit(lid, { p1: phys_ep(n, side, idx, x, y) }));
      document.getElementById(id).setAttribute(
        "transform",
        `translate(${(pos[0] - 1) * G}, ${(pos[1] - 1) * G + 2})`
      );
    }
    function node_move(id, pos) {
      applyNodePos(id, pos);
      _S()?.setEditor?.(targetGroup, id, { pos: [...nodes[id].pos] });
    }
    svg.addEventListener("mousemove", (e) => {
      const r = svg.getBoundingClientRect();
      const mx = (e.clientX - r.left - view_x) / currentZoom;
      const my = (e.clientY - r.top - view_y) / currentZoom;
      if (drag_pending && drag_id) {
        if (Math.abs(mx - drag_origin[0]) > 3 || Math.abs(my - drag_origin[1]) > 3) {
          drag_pending = false;
          mouse_mode = "drag";
          drag_origin_pos = [...nodes[drag_id].pos];
          if (selection.has(drag_id) && selection.size > 1) {
            drag_group_origins = {};
            selection.forEach((id) => {
              drag_group_origins[id] = [...nodes[id].pos];
            });
          } else {
            drag_group_origins = {};
            if (!selection.has(drag_id)) clear_selection();
          }
          if (hovered_wire_id) {
            document.getElementById(hovered_wire_id)?.setAttribute("stroke-width", "1.5");
            hovered_wire_id = null;
            svg.style.cursor = "";
          }
        }
      }
      if (mouse_mode === "drag" && drag_id) {
        const nx = Math.floor((mx - drag_shift[0]) / G) + 1;
        const ny = Math.floor((my - drag_shift[1] - 2) / G) + 1;
        if (Object.keys(drag_group_origins).length > 1) {
          const dx = nx - drag_origin_pos[0];
          const dy = ny - drag_origin_pos[1];
          selection.forEach((id) => {
            const o2 = drag_group_origins[id];
            node_move(id, [o2[0] + dx, o2[1] + dy]);
          });
        } else {
          node_move(drag_id, [nx, ny]);
        }
      }
      if (mouse_mode === "resize" && resize_id) {
        const dx = Math.round((mx - resize_start.mx) / G);
        const dy = Math.round((my - resize_start.my) / G);
        const rn = nodes[resize_id];
        if (rn && !rn.frame) {
          const mn = _S()?.conf?.(_grpOf(targetGroup)[resize_id]?.type)?.minsize || [1, 1], f = frame_id && !isFree(resize_id) && nodes[frame_id];
          let nw = resize_start.w + dx, nh = resize_start.h + dy;
          if (f && rn.pos[0] + rn.l <= f.pos[0] + f.l - 1) nw = Math.min(nw, f.pos[0] + f.l - 1 - rn.pos[0]);
          if (f && rn.pos[1] + rn.h <= f.pos[1] + f.h - 1) nh = Math.min(nh, f.pos[1] + f.h - 1 - rn.pos[1]);
          nw = Math.max(mn[0] | 0, 1, nw); nh = Math.max(mn[1] | 0, 1, nh);
          if (nw !== rn.l || nh !== rn.h) _S()?.setEditor?.(targetGroup, resize_id, { size: [nw, nh] });
        } else {
        const [min_w, min_h] = frame_min_size(resize_id);
        frame_resize(
          resize_id,
          Math.max(min_w, resize_start.w + dx),
          Math.max(min_h, resize_start.h + dy)
        );
        }
      }
      if (mouse_mode === "wire_seg" && wire_seg_id) {
        const b = link_bend[wire_seg_id] || {};
        const delta = wire_seg_axis === "y" ? Math.round((my - wire_seg_start.my) / G) : Math.round((mx - wire_seg_start.mx) / G);
        link_bend[wire_seg_id] = { ...b, [wire_seg_prop]: wire_seg_start.val + delta };
        document.getElementById(wire_seg_id)?.setAttribute("d", link_tracing(wire_seg_id)[0]);
      }
      if (mouse_mode === "box" && box_start) {
        const bx = Math.min(mx, box_start.mx), by = Math.min(my, box_start.my);
        box_rect.setAttribute("x", String(bx));
        box_rect.setAttribute("y", String(by));
        box_rect.setAttribute("width", String(Math.abs(mx - box_start.mx)));
        box_rect.setAttribute("height", String(Math.abs(my - box_start.my)));
      }
      if (mouse_mode === "wire" && wire_src) {
        pend_show(wire_src.ep[0] * G, wire_src.ep[1] * G, mx, my);
        reachTo(mx / G, my / G);
        aimShow(wireAim(mx / G, my / G));
        kontur_drop_hint(
          !!frame_id && !!nodes[frame_id] && wire_src.comp !== frame_id && nearFrameBorder(nodes[frame_id], wire_src.side, mx / G, my / G)
        );
      }
      if (!mouse_mode && !drag_pending) {
        let found = null, found_seg = null;
        for (const lid of Object.keys(links)) {
          const seg = find_wire_segment(lid, mx, my);
          const pts = link_pts[lid];
          const drag_info = seg ? seg_drag_info(lid, seg.idx) : null;
          if (drag_info && pts && pts.length >= 4) {
            found = lid;
            found_seg = seg;
            break;
          }
        }
        if (found !== hovered_wire_id) {
          if (hovered_wire_id) {
            document.getElementById(hovered_wire_id)?.setAttribute("stroke-width", "1.5");
          }
          hovered_wire_id = found;
          if (found) document.getElementById(found)?.setAttribute("stroke-width", "2.5");
        }
        if (found && found_seg) {
          const info = seg_drag_info(found, found_seg.idx);
          svg.style.cursor = info ? info.axis === "y" ? "ns-resize" : "ew-resize" : "";
        } else if (!found) {
          svg.style.cursor = "";
        }
      }
    });
    svg.addEventListener("mousedown", (e) => {
      if (mouse_mode || drag_pending) return;
      const r = svg.getBoundingClientRect();
      const mx = (e.clientX - r.left - view_x) / currentZoom;
      const my = (e.clientY - r.top - view_y) / currentZoom;
      if (hovered_wire_id) {
        const seg = find_wire_segment(hovered_wire_id, mx, my);
        const pts = link_pts[hovered_wire_id];
        if (seg && pts && pts.length >= 4) {
          const info = seg_drag_info(hovered_wire_id, seg.idx);
          if (!info) return;
          clear_selection();
          mouse_mode = "wire_seg";
          wire_seg_id = hovered_wire_id;
          wire_seg_axis = info.axis;
          wire_seg_prop = info.prop;
          wire_seg_start = { mx, my, val: info.val };
          svg.style.cursor = wire_seg_axis === "y" ? "ns-resize" : "ew-resize";
          return;
        }
        document.getElementById(hovered_wire_id)?.setAttribute("stroke-width", "1.5");
        hovered_wire_id = null;
        svg.style.cursor = "";
      }
      mouse_mode = "box";
      box_start = { mx, my };
      box_rect.setAttribute("x", String(mx));
      box_rect.setAttribute("y", String(my));
      box_rect.setAttribute("width", "0");
      box_rect.setAttribute("height", "0");
      box_rect.setAttribute("display", "");
    });
    function onWindowMouseUp(e) {
      if (!svg.isConnected) return;
      if (mouse_mode === "wire") {
        if (!wire_done && wire_src) {
          const under = document.elementsFromPoint(e.clientX, e.clientY);
          const hg = under.map((x) => x.closest?.("g[data-widget-id]")).find((g) => g?.querySelector(".sota-node-flat"));
          if (hg && hg.dataset.widgetId !== wire_src.comp) hubDrop(hg.dataset.widgetId, wire_src, under.some((x) => all_ports.includes(x) && x.dataset.comp === hg.dataset.widgetId));
        }
        if (!wire_done && wire_src) {
          const r = svg.getBoundingClientRect(), a = wireAim((e.clientX - r.left - view_x) / currentZoom / G, (e.clientY - r.top - view_y) / currentZoom / G);
          if (a?.why) { window.__plcIde?.note?.(a.why, true); if (wire_was) { const w = wire_was; if (w.bend) _S().setEditor(targetGroup, w.lid, { bend: w.bend }); _addLink(targetGroup, w.id, w.name, w.to); } }
          else if (a) wire_done = wireSplit(a);
        }
        aimShow(null);
        reach = null;
        scheduleHydrateLinks();
        if (!wire_done) wire_cancel();
        else {
          pend_hide();
          all_ports.forEach((p) => port_style(p, "normal", +p.dataset.lp, +p.dataset.tp, +p.dataset.rot));
          wire_src = null;
          mouse_mode = null;
          kontur_drop_hint(false);
        }
        wire_done = false;
      } else if (mouse_mode === "box") {
        box_rect.setAttribute("display", "none");
        const r = svg.getBoundingClientRect();
        const mx = (e.clientX - r.left - view_x) / currentZoom, my = (e.clientY - r.top - view_y) / currentZoom;
        const bx1 = Math.min(mx, box_start.mx), by1 = Math.min(my, box_start.my);
        const bx2 = Math.max(mx, box_start.mx), by2 = Math.max(my, box_start.my);
        if (!e.shiftKey) clear_selection();
        if (bx2 - bx1 > 4 || by2 - by1 > 4) {
          Object.entries(nodes).forEach(([nid, n]) => {
            if (n.frame) return;
            const cx1 = (n.pos[0] - 1) * G + 6, cy1 = (n.pos[1] - 1) * G + 6;
            const cx2 = cx1 + G * (n.l + 1), cy2 = cy1 + G * (n.h + 1);
            if (cx1 < bx2 && cx2 > bx1 && cy1 < by2 && cy2 > by1) node_select(nid, true);
          });
        }
        mouse_mode = null;
        box_start = null;
      } else if (mouse_mode === "wire_seg") {
        const segLid = wire_seg_id;
        document.getElementById(segLid)?.setAttribute("stroke-width", "1.5");
        hovered_wire_id = null;
        svg.style.cursor = "";
        mouse_mode = null;
        wire_seg_id = null;
        wire_seg_axis = null;
        wire_seg_prop = null;
        wire_seg_start = null;
        _S()?.setEditor?.(targetGroup, segLid, { bend: { ...link_bend[segLid] || {} } });
        publishChange();
      } else if (mouse_mode === "resize") {
        mouse_mode = null;
        resize_id = null;
        resize_start = null;
        publishChange();
      } else {
        if (drag_pending && drag_id) {
          if (!e.shiftKey) clear_selection();
          node_select(drag_id, true);
          drag_pending = false;
        }
        if (mouse_mode === "drag") {
          if (e && drag_id && outside(e)) {
            const back = Object.keys(drag_group_origins).length > 1 ? drag_group_origins : { [drag_id]: drag_origin_pos };
            for (const [nid, p] of Object.entries(back)) if (p && nodes[nid]) node_move(nid, [...p]);
            ctx.fire("dragout", { id: drag_id, x: e.clientX, y: e.clientY });
          } else publishChange();
          drag_out = false;
        }
        mouse_mode = null;
        drag_id = null;
        drag_group_origins = {};
        drag_origin_pos = null;
      }
    }
    window.addEventListener("mouseup", onWindowMouseUp);
    let drag_out = false;
    const outside = (e) => { const r = wrap.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    function onWindowMouseMove(e) {
      if (mouse_mode !== "drag" || !drag_id) return;
      const out = outside(e);
      if (out || drag_out) ctx.fire("dragover", { id: drag_id, x: e.clientX, y: e.clientY, out });
      drag_out = out;
    }
    window.addEventListener("mousemove", onWindowMouseMove);
    function onKeyDown(e) {
      if (!svg.isConnected) return;
      const t = e.target;
      if (t && t.matches('input,textarea,select,[contenteditable="true"]')) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selection.size > 0) {
        e.preventDefault();
        delete_selected();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    wrap.addEventListener("dragover", (ev) => {
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = "copy";
    });
    wrap.addEventListener("drop", (ev) => {
      ev.preventDefault();
      const type = ev.dataTransfer?.getData("application/x-sota-widget") || ev.dataTransfer?.getData("text/plain") || "";
      if (!type) return;
      const r = svg.getBoundingClientRect();
      const mx = ev.clientX - r.left - view_x;
      const my = ev.clientY - r.top - view_y;
      const gx = Math.max(1, Math.round((mx / currentZoom - 18) / G));
      const gy = Math.max(1, Math.round((my / currentZoom - 16) / G));
      const existing2 = Object.keys(_grpOf(targetGroup));
      const base = type.charAt(0).toUpperCase() + type.slice(1);
      let n = 1, name = `${base} ${n}`, id = `${type}${n}`;
      while (existing2.includes(id)) {
        n++;
        name = `${base} ${n}`;
        id = `${type}${n}`;
      }
      pendingDropPos[id] = [gx, gy];
      _spawn(targetGroup, id, type, { main_id: `${ctx.group}-${ctx.id}-hidden` });
      _S()?.setEditor?.(targetGroup, id, { pos: [gx, gy], name });
      ctx.fire("drop", { id, type, x: gx, y: gy });
    });
    const pendingDropPos = {};
    const platformPointsCache = {};
    async function platformPoints(_type) {
      if (platformPointsCache["web"]) return platformPointsCache["web"];
      platformPointsCache["web"] = _S()?.conf?.("main")?.points || { L: [], R: [], T: [], B: [] };
      return platformPointsCache["web"];
    }
    let autoPlaceIdx = 0;
    function autoGridPos() {
      const KX = 2, KY = 2, M = 5, COLS = 4, COLW = 16, ROWH = 11;
      const i = autoPlaceIdx++;
      return [KX + M + i % COLS * COLW, KY + M + Math.floor(i / COLS) * ROWH];
    }
    async function addNode(dnaId, dnaType) {
      if (nodes[dnaId]) return;
      if (dnaType === "main" || dnaType === "palette" || dnaType === "editor" || dnaType === "inspector" || dnaType === "canvasgrid" || dnaType === "logiceditor" || dnaType === "toolbar") return;
      const conf = _S()?.conf?.(dnaType);
      if (!conf) return;
      const saved = _S()?.getEditor?.(targetGroup, dnaId);
      const pos = saved?.pos || pendingDropPos[dnaId] || autoGridPos();
      delete pendingDropPos[dnaId];
      const base = conf.category === "Platform" ? await platformPoints(dnaType) : conf.points || { L: [], R: [], T: [], B: [] };
      if (nodes[dnaId]) return;
      const points = _S()?.pointsOf?.(targetGroup, dnaId) || base;
      comp_add(dnaId, { name: dnaType, points, frame: false }, pos);
      scheduleHydrateLinks();
    }
    function removeNode(dnaId) {
      if (!nodes[dnaId]) return;
      busSel = busSel.filter((x) => x !== dnaId);
      const n = nodes[dnaId];
      const lids = [...Object.keys(n.p0_ports), ...Object.keys(n.p1_ports)];
      lids.forEach((lid) => {
        Object.values(nodes).forEach((nd) => {
          delete nd.p0_ports[lid];
          delete nd.p1_ports[lid];
        });
        delete links[lid];
        dotMarks();
        delete link_pts[lid];
        delete link_bend[lid];
        if (!keepBend && Object.keys(_S()?.getEditor?.(targetGroup, lid)?.bend || {}).length) _S().setEditor(targetGroup, lid, { bend: {} });
        document.getElementById(lid)?.remove();
      });
      for (let i = all_ports.length - 1; i >= 0; i--)
        if (all_ports[i].dataset.comp === dnaId) all_ports.splice(i, 1);
      document.getElementById(dnaId)?.remove();
      selection.delete(dnaId);
      delete nodes[dnaId];
    }
    const TYPE_BY_SIDE = { L: "fn", R: "rlink", T: "var", B: "val" };
    function baseFor(dnaId) {
      if (dnaId === "main") return konturPoints;
      const t = _grpOf(targetGroup)[dnaId]?.type;
      if (t && _S()?.conf?.(t)?.category === "Platform") return platformPointsCache["web"];
      return void 0;
    }
    function authEntryPoints(dnaId) {
      return _grpOf(targetGroup)[dnaId]?.entry?.[2]?.points || {};
    }
    function writePoints(dnaId, side, patchSide) {
      const cur = authEntryPoints(dnaId);
      _setOption(targetGroup, dnaId, { points: { ...cur, [side]: patchSide } });
    }
    function addPoint(domId, side, baseName, type, soft) {
      const dnaId = dnaIdFor(domId);
      if (!_grpOf(targetGroup)[dnaId]) return null;
      const merged = _S()?.pointsOf?.(targetGroup, dnaId) || baseFor(dnaId) || {};
      const taken = new Set(["L", "R", "T", "B"].flatMap((s) => (merged[s] || []).map((p) => p.name)));
      const t = type || TYPE_BY_SIDE[side] || "fn";
      const stem = baseName || t;
      let nm = stem, k = 1;
      while (taken.has(nm)) {
        k++;
        nm = `${stem}${k}`;
      }
      const cur = authEntryPoints(dnaId);
      const sideArr = Array.isArray(cur[side]) ? cur[side].map((p) => ({ ...p })) : [];
      sideArr.push(soft ? { name: nm, type: t } : { name: nm, type: t, visible: true });
      writePoints(dnaId, side, sideArr);
      return nm;
    }
    function connectWireToPoint(domId, name, src, tries = 0) {
      if (!src) return;
      const pe = findPortDom(domId, name);
      if (pe) {
        wire_finish(pe, src);
        pend_hide();
        all_ports.forEach((p) => port_style(p, "normal", +p.dataset.lp, +p.dataset.tp, +p.dataset.rot));
        wire_src = null;
        mouse_mode = null;
        kontur_drop_hint(false);
        return;
      }
      if (tries < 25) setTimeout(() => connectWireToPoint(domId, name, src, tries + 1), 16);
    }
    function nearFrameBorder(n, side, gx, gy) {
      const BAND = 6;
      const x = n.pos[0], y = n.pos[1], l = n.l, h = n.h;
      const inY = gy >= y - BAND && gy <= y + h + 1 + BAND;
      const inX = gx >= x - BAND && gx <= x + l + 1 + BAND;
      if (side === "R") return inY && Math.abs(gx - (x + l + 1)) <= BAND;
      if (side === "L") return inY && Math.abs(gx - x) <= BAND;
      if (side === "B") return inX && Math.abs(gy - (y + h + 1)) <= BAND;
      if (side === "T") return inX && Math.abs(gy - y) <= BAND;
      return false;
    }
    function hubDrop(domId, src, onPort) {
      const mine = all_ports.filter((p) => p.dataset.comp === domId && COMPAT[src.side] === p.dataset.side).sort((a, b) => +a.dataset.idx - +b.dataset.idx);
      const free = mine.find((p) => !port_used(p.dataset.comp, p.dataset.phys, +p.dataset.idx));
      const n = mine.length, ins = (mine[0]?.dataset.side || COMPAT[src.side]) === "L";
      if (onPort && free || n >= 8) {
        if (free) { wire_done = true; wire_finish(free, src); }
        return;
      }
      wire_done = true;
      _setOption(targetGroup, dnaIdFor(domId), { [ins ? "ins" : "outs"]: n + 1 });
      connectWireToPoint(domId, (ins ? "in" : "out") + (n + 1), src, -40);
    }
    let aimed = null;
    const aim_dot = se("circle", { r: 4, fill: "#4f8ef7", display: "none", "pointer-events": "none", class: "sota-aim-dot" });
    layer_pend.appendChild(aim_dot);
    function wireAim(gx, gy) {
      const S = window.__plcIde, src = wire_src, inNode = ([id, n]) => id !== frame_id && gx > n.pos[0] && gx < n.pos[0] + n.l + 1 && gy > n.pos[1] && gy < n.pos[1] + n.h + 1;
      if (!src || S?.ro?.(targetGroup) || S?.viewBad?.(targetGroup, "hub") || !_S()?.conf?.("hub") || Object.entries(nodes).some(inNode)) return null;
      if (frame_id && nodes[frame_id] && src.comp !== frame_id && nearFrameBorder(nodes[frame_id], src.side, gx, gy)) return null;
      let best = null;
      for (const lid of Object.keys(links)) (link_pts[lid] || []).forEach(([bx, by], i, pts) => {
        if (!i) return;
        const [ax, ay] = pts[i - 1], nx = Math.min(Math.max(gx, Math.min(ax, bx)), Math.max(ax, bx)), ny = Math.min(Math.max(gy, Math.min(ay, by)), Math.max(ay, by));
        const d = Math.hypot(gx - nx, gy - ny), w = d + (links[lid][0] === src.type ? 0 : 0.5);
        if (d <= 1.5 && (!best || w < best.w)) best = { lid, w };
      });
      if (!best) return null;
      if (src.type !== "H" || links[best.lid][0] !== "H") return { lid: best.lid, why: "дріт змінної на інший дріт не лягає: ведіть його до точки вузла" };
      let c = null;
      link_pts[best.lid].forEach(([bx, by], i, pts) => {
        if (!i || pts[i - 1][1] !== by || bx - pts[i - 1][0] < 4) return;
        const x = Math.min(Math.max(Math.round(gx), pts[i - 1][0] + 2), bx - 2), d = Math.hypot(gx - x, gy - by);
        if (!c || d < c.d) c = { x, y: by, i, d };
      });
      return c ? { lid: best.lid, c } : { lid: best.lid, why: "на цій лінії замало місця для з’єднання: розсуньте вузли" };
    }
    function aimShow(a) {
      const lid = a?.c ? a.lid : null;
      if (aimed !== lid) { document.getElementById(aimed)?.setAttribute("stroke-width", "1.5"); document.getElementById(lid)?.setAttribute("stroke-width", "3"); aimed = lid; }
      aim_dot.setAttribute("display", lid ? "" : "none");
      if (lid) { aim_dot.setAttribute("cx", String(a.c.x * G)); aim_dot.setAttribute("cy", String(a.c.y * G)); }
    }
    function wireBends(lid, i) {
      const p = link_pts[lid], n = p.length, v = links[lid][3] || {}, x = (k) => p[k][0], y = (k) => p[k][1];
      if (v.v1 && !v.v0 && n === 5) return i === 1 ? [null, { lx: x(1), y: y(2) }] : [{ x: x(1) }, null];
      if (v.v0 && !v.v1 && n === 5) return i === 4 ? [{ y: y(1), rx: x(2) }, null] : [null, { x: x(2) }];
      if (v.v0 || v.v1 || n < 4) return [null, null];
      if (n === 4) return i === 1 ? [null, { x: x(1) }] : [{ x: x(1) }, null];
      const all = { lx: x(1), y: y(2), rx: x(3) };
      return i === 1 ? [null, all] : i === n - 1 ? [all, null] : [{ x: x(1) }, { x: x(3) }];
    }
    function wireSplit({ lid, c }) {
      const end = (k) => { for (const [id, n] of Object.entries(nodes)) if (n[k][lid]) return [dnaIdFor(id), n[k][lid].label]; }, a = end("p0_ports"), b = end("p1_ports"), src = wire_src;
      if (!a || !b) return false;
      const taken = _grpOf(targetGroup), join = src.side === "R", me = dnaIdFor(src.comp), S = _S();
      let k = 1;
      while (taken["hub" + k]) k++;
      const id = "hub" + k, [b1, b2] = wireBends(lid, c.i), link = {};
      removeDnaLink(a[0], a[1]);
      S.setEditor(targetGroup, id, { pos: [c.x - 1, c.y - 1], icon: src.ep[1] < c.y ? "dot-up" : "dot-down" });
      if (b1) S.setEditor(targetGroup, lid, { bend: b1 });
      if (b2) S.setEditor(targetGroup, `wh_${id}__out1`.replace(/[^\w]/g, "_"), { bend: b2 });
      link[a[0]] = { [a[1]]: [id, "in1", {}] };
      if (join) link[me] = { ...link[me], [src.label]: [id, "in2", {}] };
      const { mkNode, mkLinks } = window.__plcIde, pack = { [id]: mkNode("hub", { main_id: `${ctx.group}-${ctx.id}-hidden`, ins: join ? 2 : 1, outs: join ? 1 : 2 }, { out1: [b[0], b[1], {}], ...(join ? {} : { out2: [me, src.label, {}] }) }) };
      for (const [n, l] of Object.entries(link)) pack[n] = mkLinks(l);
      void S.dna({ [targetGroup]: pack });
      scheduleHydrateLinks();
      publishChange();
      return true;
    }
    function wireDropOnNode(domId, gx, gy) {
      if (mouse_mode !== "wire" || !wire_src) return;
      const n = nodes[domId];
      if (!n) return;
      if (wire_src.comp === domId) return;
      if (svg.querySelector(`g[data-widget-id="${domId}"] .sota-node-flat`)) return hubDrop(domId, wire_src, false);
      const src = wire_src;
      const isFrame = !!n.frame;
      const tgtPhys = isFrame ? src.side : COMPAT[src.side];
      if (isFrame && gx != null && gy != null && !nearFrameBorder(n, tgtPhys, gx, gy)) return;
      const free = !isFrame && reachPort(domId);
      if (free) { wire_done = true; return wire_finish(free); }
      const soft = !isFrame && window.__plcIde?.softNode?.(targetGroup, domId);
      const nm = addPoint(domId, tgtPhys, void 0, void 0, soft);
      if (nm && (soft || !isFrame && window.__plcIde?.isBox?.(targetGroup, domId))) {
        wire_done = true;
        connectNamed(domId, nm, src);
      } else if (nm) {
        wire_done = true;
        connectWireToPoint(domId, nm, src);
      }
    }
    function rebuildForPoints(dnaId) {
      const domId = dnaId === "main" ? konturDomId : dnaId;
      const n = nodes[domId];
      if (!n) return;
      const pos = [...n.pos];
      const w = n.l, h = n.h, isFrame = !!n.frame;
      const wasSel = selection.has(domId);
      const type = _grpOf(targetGroup)[dnaId]?.type;
      removeNode(domId);
      if (isFrame) {
        frame_id = null;
        buildKontur(pos, w, h);
      } else if (type) {
        pendingDropPos[domId] = pos;
        addNode(domId, type);
        if (nodes[domId]) applyNodePos(domId, [...nodes[domId].pos]);
      }
      if (wasSel) node_select(domId, true);
      scheduleHydrateLinks();
    }
    function findPortDom(compId, label, prefer) {
      let fallback = null;
      for (const pe of all_ports) {
        const d = pe.dataset;
        if (d.comp !== compId || d.label !== label) continue;
        if (!prefer || prefer.indexOf(d.phys) >= 0) return pe;
        if (!fallback) fallback = pe;
      }
      return fallback;
    }
    function linkExistsFor(srcNodeId, linkName) {
      const n = nodes[srcNodeId];
      if (!n) return false;
      for (const lid of Object.keys(n.p0_ports)) if (n.p0_ports[lid].label === linkName) return true;
      return false;
    }
    function drawDnaLink(srcId, linkName, tgtId, tgtFn) {
      const involvesKontur = srcId === "main" || tgtId === "main";
      const srcNodeId = srcId === "main" ? frame_id : srcId;
      const tgtNodeId = tgtId === "main" ? frame_id : tgtId;
      if (!srcNodeId || !tgtNodeId || !nodes[srcNodeId] || !nodes[tgtNodeId]) return;
      if (linkExistsFor(srcNodeId, linkName)) return;
      const sp = findPortDom(srcNodeId, linkName, ["R", "B"]);
      const want = sp && !involvesKontur ? COMPAT[sp.dataset.side] : null;
      const tp = (want && all_ports.find((pe) => pe.dataset.comp === tgtNodeId && pe.dataset.label === tgtFn && pe.dataset.side === want)) || findPortDom(tgtNodeId, tgtFn, ["L", "T"]);
      if (!sp || !tp) return;
      if (!involvesKontur) {
        if (sp.dataset.vector !== "p0" || tp.dataset.vector !== "p1") return;
        if (COMPAT[sp.dataset.side] !== tp.dataset.side) return;
      }
      const sN = nodes[srcNodeId], tN = nodes[tgtNodeId];
      const sPhys = sp.dataset.phys, tPhys = tp.dataset.phys;
      const sIdx = +sp.dataset.idx, tIdx = +tp.dataset.idx;
      const p0 = phys_ep(sN, sPhys, sIdx, sN.pos[0], sN.pos[1]);
      const p1 = phys_ep(tN, tPhys, tIdx, tN.pos[0], tN.pos[1]);
      const lid = ("wh_" + srcId + "__" + linkName).replace(/[^\w]/g, "_");
      sN.p0_ports[lid] = { side: sPhys, idx: sIdx, label: linkName };
      tN.p1_ports[lid] = { side: tPhys, idx: tIdx, label: tgtFn };
      link_add(lid, [sp.dataset.type, p0, p1, { ...dotEnds(srcNodeId, sPhys, tgtNodeId, tPhys), s: srcId === "main" && (sPhys === "R" || sPhys === "B"), t: tgtId === "main" && (tPhys === "L" || tPhys === "T") }]);
    }
    function removeDnaLink(srcId, linkName) {
      const srcNodeId = srcId === "main" ? frame_id : srcId;
      const n = srcNodeId ? nodes[srcNodeId] : null;
      if (!n) return;
      for (const lid of Object.keys(n.p0_ports)) {
        if (n.p0_ports[lid].label !== linkName) continue;
        Object.values(nodes).forEach((nd) => {
          delete nd.p0_ports[lid];
          delete nd.p1_ports[lid];
        });
        delete links[lid];
        dotMarks();
        delete link_pts[lid];
        delete link_bend[lid];
        if (Object.keys(_S()?.getEditor?.(targetGroup, lid)?.bend || {}).length) _S().setEditor(targetGroup, lid, { bend: {} });
        document.getElementById(lid)?.remove();
      }
    }
    function hydrateLinks() {
      const grp = _grpOf(targetGroup);
      if (!Object.keys(grp).length) return;
      for (const srcId of Object.keys(grp)) {
        const entry = grp[srcId]?.entry;
        const rlinks = entry && entry[3];
        if (!rlinks || typeof rlinks !== "object") continue;
        for (const linkName of Object.keys(rlinks)) {
          const t = rlinks[linkName];
          if (Array.isArray(t) && t.length >= 2) drawDnaLink(srcId, linkName, t[0], t[1]);
        }
      }
    }
    let _hydrTimer = null;
    function scheduleHydrateLinks() {
      if (_hydrTimer) return;
      _hydrTimer = setTimeout(() => {
        _hydrTimer = null;
        const busy = softSync();
        hydrateLinks();
        if (busy) scheduleHydrateLinks();
      }, 80);
    }
    ctx.state.scheduleHydrateLinks = scheduleHydrateLinks;
    let mouse_at = null;
    svg.addEventListener("mousemove", (e) => { const r = svg.getBoundingClientRect(); mouse_at = [Math.round((e.clientX - r.left - view_x) / currentZoom / G), Math.round((e.clientY - r.top - view_y) / currentZoom / G)]; });
    svg.addEventListener("mouseleave", () => { mouse_at = null; });
    ctx.state.sel = {
      ids: () => [...selection].filter((id) => nodes[id] && !nodes[id].frame),
      all: () => Object.keys(nodes).filter((id) => !nodes[id].frame),
      set: (ids) => { clear_selection(); for (const id of ids) node_select(id, true); },
      pos: (id) => (nodes[id] ? [...nodes[id].pos] : null),
      at: () => mouse_at,
      cell: G
    };
    ctx.state.frameMin = () => (frame_id && nodes[frame_id] ? frame_min_size(frame_id) : null);
    ctx.sub(`${targetGroup}.@c`, (env) => {
      if (!svg.isConnected || !env) return;
      for (const _id of Object.keys(env)) {
        if (_id === "editor") {
          const e = env.editor;
          if (e && e["@f"] === "select") {
            busId = e.id != null ? String(e.id) : null;
            const group = !Array.isArray(e.ids) && selection.has(busId) && selOwn().length > 1;
            busSel = (Array.isArray(e.ids) ? e.ids.map(String) : busId && busId !== "main" ? [busId] : []).filter((id) => nodes[id] && !nodes[id].frame);
            if (group) selTell();
            else for (const nid of Object.keys(nodes)) if (!nodes[nid].frame && selection.has(nid) !== busSel.includes(nid)) node_select(nid, busSel.includes(nid));
          }
          if (e && e["@c"] === "u" && e.nodes) for (const nid of Object.keys(e.nodes)) applyEditorPatch(nid, e.nodes[nid]);
          continue;
        }
        const data = _cartToKind(_id, env[_id]);
        if (!data) continue;
        if (data.kind === "spawn") {
          addNode(data.id, data.type);
          scheduleHydrateLinks();
        }
        if (data.kind === "despawn") removeNode(data.id);
        if (data.kind === "link-add") scheduleHydrateLinks();
        if (data.kind === "link-del") { removeDnaLink(data.srcId, data.linkName); scheduleHydrateLinks(); }
        if (data.kind === "option" && data.patch && (data.patch.points || "ins" in data.patch || "outs" in data.patch || "icon" in data.patch)) rebuildForPoints(data.id);
        const by = env[_id] && env[_id]["@by"];
        if (by) flashPeer(_id, by);
      }
    });
    function flashPeer(id, by) {
      const el = document.getElementById(id);
      if (!el) return;
      for (const x of el.querySelectorAll(":scope > .sota-peer-box, :scope > .sota-peer-px")) x.remove();
      const r0 = document.getElementById(id + "_body") || el.querySelector(":scope > rect")
       , b = (r0 || el).getBBox(), m = r0 && el.getCTM() && r0.getCTM() ? el.getCTM().inverse().multiply(r0.getCTM()) : null;
      const q = (x, y) => (m ? [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f] : [x, y]), [ax, ay] = q(b.x, b.y), [ex, ey] = q(b.x + b.width, b.y + b.height);
      const P = 3, x0 = ax - P, y0 = ay - P, x1 = ex + P, y1 = ey + P, L = Math.min(7, (x1 - x0) / 3, (y1 - y0) / 3);
      const box = se("path", { class: "sota-peer-box", d: `M${x0} ${y0 + L}V${y0}H${x0 + L}M${x1 - L} ${y0}H${x1}V${y0 + L}M${x1} ${y1 - L}V${y1}H${x1 - L}M${x0 + L} ${y1}H${x0}V${y1 - L}`, "pointer-events": "none" });
      const kind = String(by).split(":")[0], px = se("g", { class: "sota-peer-px", transform: `translate(${x0},${y0 - 11})`, "pointer-events": "none" });
      px.appendChild(se("title", {})).textContent = kind === "mcp" ? (window.sota.pal?.peer || "MCP") : kind === "node" ? "node" : "web";
      px.insertAdjacentHTML("beforeend", (window.__sotaPixels?.() || "").replace("<svg ", "<svg width=\"8\" height=\"8\" "));
      px.appendChild(se("text", { x: 11, y: 7 })).textContent = kind === "mcp" ? "\u0420\u0415\u0414\u0410\u0413\u0423\u042E" : "\u0420\u0415\u0414\u0410\u0413\u0423\u0404 " + (kind === "node" ? "NODE" : "WEB");
      el.append(box, px);
      setTimeout(() => { box.remove(); px.remove(); }, 2600);
    }
    function applyEditorPatch(id, p) {
      if (!p) return;
      if (p.bend && links[id]) {
        if (JSON.stringify(link_bend[id] || {}) !== JSON.stringify(p.bend)) {
          link_bend[id] = { ...p.bend };
          document.getElementById(id)?.setAttribute("d", link_tracing(id)[0]);
        }
        return;
      }
      if (typeof p.name === "string") {
        const lblEl = document.getElementById(id + "_lbl");
        if (lblEl) {
          const tp = _grpOf(targetGroup)[id]?.type || String(id).split("_")[0];
          lblEl.textContent = p.name.trim() || tp;
        }
      }
      const n = nodes[id];
      if (!n) return;
      if ("icon" in p) rebuildForPoints(id);
      if ("shown" in p) scheduleHydrateLinks();
      if (Array.isArray(p.pos) && (n.pos[0] !== p.pos[0] || n.pos[1] !== p.pos[1])) applyNodePos(id, [p.pos[0], p.pos[1]]);
      if (Array.isArray(p.size) && (n.l !== p.size[0] || n.h !== p.size[1])) {
        if (n.frame) applyFrameSize(id, p.size[0], p.size[1]);
        else {
          const keep = {};
          for (const lid of [...Object.keys(n.p0_ports), ...Object.keys(n.p1_ports)]) { const b = _S()?.getEditor?.(targetGroup, lid)?.bend; if (b && Object.keys(b).length) keep[lid] = { ...b }; }
          rebuildForPoints(id);
          for (const lid of Object.keys(keep)) _S().setEditor(targetGroup, lid, { bend: keep[lid] });
        }
      }
    }
    const existing = _grpOf(targetGroup);
    if (Object.keys(existing).length) {
      for (const id of Object.keys(existing)) addNode(id, existing[id].type);
      scheduleHydrateLinks();
    }
    {
      const dtools = _S()?.getEditor?.(targetGroup)?.tools;
      if (dtools && typeof dtools === "object") {
        for (const tid of Object.keys(dtools)) {
          if (_grpOf(targetGroup)[tid]) continue;
          const cart = dtools[tid];
          const ttype = cart?.["@k"];
          if (!ttype) continue;
          const env = { "@k": ttype, main_id: `${ctx.group}-${ctx.id}-hidden` };
          for (const k of Object.keys(cart)) {
            if (["@k", "@f", "_cell", "_cellId", "main_id"].includes(k)) continue;
            env[k] = cart[k];
          }
          try {
            _spawnEnv(targetGroup, tid, env);
          } catch (e) {
            console.warn("[logiceditor] debug-tool hydrate", tid, e);
          }
        }
      }
    }
    function publishChange() {
      ctx.fire("change", {
        nodes: JSON.parse(JSON.stringify(nodes)),
        links: JSON.parse(JSON.stringify(links))
      });
    }
    const konturDomId = `${ctx.group}-${ctx.id}-kontur`;
    const dnaIdFor = (domId) => domId === konturDomId ? "main" : domId;
    const savedKontur = _S()?.getEditor?.(targetGroup, konturDomId);
    const konturPos = savedKontur?.pos || [2, 2];
    const savedSize = savedKontur?.size;
    let kw = savedSize?.[0];
    let kh = savedSize?.[1];
    if (kw == null || kh == null) {
      let maxX = 0, maxY = 0;
      for (const id of Object.keys(nodes)) {
        const n = nodes[id];
        if (n.frame) continue;
        maxX = Math.max(maxX, n.pos[0] + n.l);
        maxY = Math.max(maxY, n.pos[1] + n.h);
      }
      kw = Math.max(80, maxX > 0 ? maxX - konturPos[0] + 6 : 0);
      kh = Math.max(60, maxY > 0 ? maxY - konturPos[1] + 6 : 0);
    }
    function buildKontur(pos, w, h) {
      kontur_hinted = false;
      const merged = _S()?.pointsOf?.(targetGroup, "main") || konturPoints;
      const klinked = linkedNames("main");
      const visN = (s) => (merged[s] || []).filter((p) => p && (p.visible !== false || klinked.has(p.name))).length;
      const wNeed = Math.max(visN("T"), visN("B")) + 1;
      const hNeed = Math.max(visN("L"), visN("R")) + 1;
      const fw = w != null ? Math.max(w, wNeed) : w;
      const fh = h != null ? Math.max(h, hNeed) : h;
      comp_add(konturDomId, { name: "\u041A\u043E\u043D\u0442\u0443\u0440", frame: true, points: merged }, pos, fw, fh);
    }
    buildKontur(konturPos, kw, kh);
    ctx.state.cleanup = () => {
      window.removeEventListener("mouseup", onWindowMouseUp);
      window.removeEventListener("mousemove", onWindowMouseMove);
      window.removeEventListener("keydown", onKeyDown);
    };
  },
  update(_ctx, _args) {
  }
};
export {};
