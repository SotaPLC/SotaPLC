window.__sotaTypeIconName = window.__sotaTypeIconName || {};
window.__sotaTypeIcon = window.__sotaTypeIcon ||   (() => {
  const cache = {};
  return (type) => {
    if (!type) return Promise.resolve("");
    const nm = window.__sotaTypeIconName?.[type];
    if (nm) {
      const std = window.__sotaIcon?.(nm);
      if (std) return Promise.resolve(std);
    }
    if (cache[type]) return cache[type];
    cache[type] = (async () => {
      try {
        const idx = await window.sota?.loadRegistry?.();
        const ent = idx?.entities?.find((e) => e.type === "component" && e.name === type && (e.platform === "web" || !e.platform));
        if (!ent) return "";
        const r = await fetch(new URL(`${ent.path}${type}.svg`, new URL("/", location.href)));
        return r.ok ? await r.text() : "";
      } catch {
        return "";
      }
    })();
    return cache[type];
  };
})();
function _winRenderTiles(ctx, items) {
  const body = ctx.state.bodyEl;
  const countEl = ctx.state.countEl;
  if (!body) return;
  if (countEl) countEl.textContent = items.length ? String(items.length) : "";
  body.innerHTML = "";
  body.classList.add("sota-window-body-tiles");
  if (!items.length) {
    body.classList.remove("sota-window-body-tiles");
    const empty = document.createElement("div");
    empty.className = "sota-window-empty";
    empty.textContent = ctx.state.emptyText || "";
    body.appendChild(empty);
    return;
  }
  for (const it of items) {
    const tile = document.createElement("div");
    tile.className = "sota-window-tile";
    tile.draggable = true;
    tile.dataset.type = String(it.type || "");
    const iconEl = document.createElement("div");
    iconEl.className = "sota-window-tile-icon";
    if (it.icon) iconEl.innerHTML = window.__sotaIcon?.(it.icon) || "";
    else window.__sotaTypeIcon(String(it.type || "")).then((svg) => {
      iconEl.innerHTML = svg;
    });
    const label = document.createElement("div");
    label.className = "sota-window-tile-label";
    label.textContent = String(it.type || it.label || it.id || "");
    tile.append(iconEl, label);
    tile.title = label.textContent;
    tile.addEventListener("click", () => ctx.fire("pick", { id: it.id, type: it.type }));
    tile.addEventListener("dragstart", (ev) => {
      ev.dataTransfer?.setData("application/x-sota-hidden", String(it.id));
      ev.dataTransfer?.setData("text/plain", String(it.type || it.id));
    });
    body.appendChild(tile);
  }
}
const ANCHOR_MARGIN = 8;
const ANCHOR_GAP = 4;
function _winPositionAnchor(ctx) {
  const el = ctx.state.el;
  if (!el || el.classList.contains("sota-window-closed")) return;
  const anchor = ctx.state.anchorId ? document.getElementById(ctx.state.anchorId) : null;
  if (!anchor) {
    console.warn(`[window] anchor #${ctx.state.anchorId} not found`);
    return;
  }
  const ar = anchor.getBoundingClientRect();
  const ew = el.offsetWidth, eh = el.offsetHeight;
  const vw = window.innerWidth, vh = window.innerHeight;
  let left = ar.left;
  if (left + ew > vw - ANCHOR_MARGIN) left = vw - ew - ANCHOR_MARGIN;
  if (left < ANCHOR_MARGIN) left = ANCHOR_MARGIN;
  let top = ar.bottom + ANCHOR_GAP;
  if (top + eh > vh - ANCHOR_MARGIN && ar.top - eh - ANCHOR_GAP >= ANCHOR_MARGIN) {
    top = ar.top - eh - ANCHOR_GAP;
  }
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}
function _winDoClose(ctx) {
  _winSetClosed(ctx);
  ctx.fire("close", {});
}
function _winWireOutside(ctx) {
  const s = ctx.state;
  if (s._doc && s._doc.length) return;
  const el = s.el;
  const onDown = (ev) => {
    if (!el || !el.isConnected || el.contains(ev.target)) return;
    const anchor = s.anchorId ? document.getElementById(s.anchorId) : null;
    if (anchor && anchor.contains(ev.target)) return;
    _winDoClose(ctx);
  };
  const onKey = (ev) => {
    if (ev.key === "Escape") _winDoClose(ctx);
  };
  document.addEventListener("pointerdown", onDown);
  document.addEventListener("keydown", onKey);
  s._doc = [["pointerdown", onDown], ["keydown", onKey]];
}
function _winUnwireOutside(ctx) {
  const s = ctx.state;
  for (const [ev, fn] of s._doc || []) document.removeEventListener(ev, fn);
  s._doc = [];
}
function _winSetOpen(ctx) {
  const el = ctx.state.el;
  el?.classList.remove("sota-window-closed");
  if (ctx.state.anchorId) _winPositionAnchor(ctx);
  if (ctx.state.closeOutside) _winWireOutside(ctx);
}
function _winSetClosed(ctx) {
  ctx.state.el?.classList.add("sota-window-closed");
  _winUnwireOutside(ctx);
}
root.window = {
  async insert(ctx) {
    const o = ctx.args;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[window] parent #${o.main_id} not found`);
      return;
    }
    if (ctx.dom?.isConnected) return;
    try {
      await window.sota?.resolve?.("main");
    } catch {
    }
    const el = document.createElement("div");
    el.id = `${ctx.group}-${ctx.id}`;
    el.className = "sota-window";
    if (o.overlay) el.classList.add("sota-window-overlay");
    if (o.anchor_id) el.classList.add("sota-window-anchor");
    el.innerHTML = '<div class="sota-window-head"><span class="sota-window-title"></span><span class="sota-window-count"></span><span class="sota-window-close" title="\u0417\u0430\u043A\u0440\u0438\u0442\u0438">\xD7</span></div><div class="sota-window-body"></div>';
    parent.appendChild(el);
    ctx.dom = el;
    ctx.state.el = el;
    ctx.state.countEl = el.querySelector(".sota-window-count");
    ctx.state.bodyEl = el.querySelector(".sota-window-body");
    ctx.state.mode = o.mode || "tiles";
    ctx.state.emptyText = o.empty_text || "";
    ctx.state.anchorId = o.anchor_id || null;
    ctx.state.closeOutside = !!o.close_outside;
    ctx.state._doc = [];
    el.querySelector(".sota-window-title").textContent = o.title || "";
    el.querySelector(".sota-window-close").addEventListener("click", () => {
      ctx.fire("close", {});
    });
    if (ctx.state.anchorId) {
      const onResize = () => _winPositionAnchor(ctx);
      window.addEventListener("resize", onResize);
      ctx.state._onResize = onResize;
    }
    if (ctx.state.mode === "tiles") _winRenderTiles(ctx, []);
    if (o.open === false) {
      el.classList.add("sota-window-closed");
    } else {
      if (ctx.state.anchorId) _winPositionAnchor(ctx);
      if (ctx.state.closeOutside) _winWireOutside(ctx);
    }
  },
  setItems(ctx, args) {
    const items = args && Array.isArray(args.items) ? args.items : [];
    _winRenderTiles(ctx, items);
    if (ctx.state.anchorId) _winPositionAnchor(ctx);
  },
  setContent(ctx, args) {
    const body = ctx.state.bodyEl;
    if (!body) return;
    body.classList.remove("sota-window-body-tiles");
    if (typeof args?.html === "string") body.innerHTML = args.html;
    else if (typeof args?.text === "string") body.textContent = args.text;
    if (ctx.state.anchorId) _winPositionAnchor(ctx);
  },
  open(ctx) {
    _winSetOpen(ctx);
  },
  close(ctx) {
    _winSetClosed(ctx);
  },
  toggle(ctx) {
    const el = ctx.state.el;
    if (!el) return;
    if (el.classList.contains("sota-window-closed")) _winSetOpen(ctx);
    else _winSetClosed(ctx);
  },
  despawn(ctx) {
    _winUnwireOutside(ctx);
    if (ctx.state._onResize) {
      window.removeEventListener("resize", ctx.state._onResize);
      ctx.state._onResize = null;
    }
  }
};
export {};
