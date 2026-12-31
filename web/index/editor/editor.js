const editCache = {};
const _S = () => window.sota;
function _grpOf(group) {
  const out = {};
  for (const i of _S()?.list?.(group) || [])
    out[i.id] = { type: i.type, dom: i.dom, args: Object.assign({}, i.vars, i.args), entry: [i.type, "insert", Object.assign({}, i.vars, i.args), i.links] };
  return out;
}
function _spawn(group, id, type, args) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "c", "@k": type, ...args || {} } } });
}
function _despawn(group, id) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "d" } } });
}
function loadEdit(type) {
  if (type in editCache) return editCache[type];
  editCache[type] = (async () => {
    try {
      const idx = await _S()?.loadRegistry?.();
      const ent = idx?.entities?.find((e) => e.type === "component" && e.name === type && (e.platform === "web" || !e.platform));
      if (!ent) return null;
      const r = await fetch(new URL(ent.path + "edit.json", new URL("/", location.href)));
      if (!r.ok) return null;
      const meta = await r.json();
      return meta?.slots ? { slots: meta.slots } : null;
    } catch {
      return null;
    }
  })();
  return editCache[type];
}
root.editor = {
  async insert(ctx) {
    const o = ctx.args;
    if (ctx.dom?.isConnected) return;
    const targetGroup = o.target_group || ctx.group;
    const scopeSelector = o.scope_selector || ".sota-cg-widget-content";
    const overlay = document.createElement("div");
    overlay.className = "sota-editor-overlay";
    document.body.appendChild(overlay);
    ctx.dom = overlay;
    ctx.state.overlay = overlay;
    function makeMovable(dom, dnaId) {
      if (dom.dataset.sotaMovable) return;
      dom.dataset.sotaMovable = "1";
      dom.draggable = true;
      dom.addEventListener("dragstart", (ev) => {
        if (!ev.dataTransfer) return;
        ev.dataTransfer.setData("application/x-sota-move", dnaId);
        ev.dataTransfer.effectAllowed = "move";
      });
    }
    async function rebuild() {
      const dnaGroup = _grpOf(targetGroup);
      if (!Object.keys(dnaGroup).length) {
        overlay.innerHTML = "";
        return;
      }
      const scopes = Array.from(document.querySelectorAll(scopeSelector));
      const slots = [];
      for (const id of Object.keys(dnaGroup)) {
        const inst = dnaGroup[id];
        if (!inst.dom || !scopes.some((s) => s.contains(inst.dom))) continue;
        const meta = await loadEdit(inst.type);
        if (meta?.slots) {
          const slotNames = Object.keys(meta.slots);
          slotNames.forEach((slotName, idx) => {
            const def = meta.slots[slotName];
            const slotElId = inst.args[def.id_field];
            if (!slotElId) return;
            const slotEl = document.getElementById(slotElId);
            if (!slotEl) return;
            slots.push({
              parentId: id,
              slotName,
              slotElId,
              label: def.label || `${inst.type}.${slotName}`,
              isLast: idx === slotNames.length - 1
            });
          });
        } else {
          makeMovable(inst.dom, id);
        }
      }
      renderOverlays(slots);
    }
    function renderOverlays(slots) {
      overlay.innerHTML = "";
      for (const s of slots) {
        const slotEl = document.getElementById(s.slotElId);
        if (!slotEl) continue;
        const r = slotEl.getBoundingClientRect();
        const l = r.left, t = r.top, w = r.width, h = r.height;
        if (w < 4 || h < 4) continue;
        const drop = document.createElement("div");
        drop.className = "sota-editor-slot" + (s.isLast ? " last" : "");
        drop.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${h}px;`;
        drop.innerHTML = `<span class="sota-editor-slot-label">${s.label}</span>`;
        drop.addEventListener("dragover", (ev) => {
          ev.preventDefault();
          if (ev.dataTransfer) ev.dataTransfer.dropEffect = "copy";
          drop.classList.add("hover");
        });
        drop.addEventListener("dragleave", () => drop.classList.remove("hover"));
        drop.addEventListener("drop", (ev) => {
          ev.preventDefault();
          drop.classList.remove("hover");
          const moveId = ev.dataTransfer?.getData("application/x-sota-move");
          if (moveId) {
            const inst = _grpOf(targetGroup)[moveId];
            if (inst) {
              const oldArgs = { ...inst.entry?.[2] || {} };
              delete oldArgs.main_id;
              const type2 = inst.type;
              inst.dom?.remove();
              _despawn(targetGroup, moveId);
              _spawn(targetGroup, moveId, type2, { main_id: s.slotElId, ...oldArgs });
              setTimeout(rebuild, 150);
            }
            return;
          }
          const type = ev.dataTransfer?.getData("application/x-sota-widget") || ev.dataTransfer?.getData("text/plain") || "";
          if (!type) return;
          const newId = `${type}-${Date.now().toString(36).slice(-6)}`;
          _spawn(targetGroup, newId, type, { main_id: s.slotElId });
          setTimeout(() => {
            rebuild();
            const newDom = _grpOf(targetGroup)[newId]?.dom;
            const widgetEl = newDom?.closest("[data-widget-id]");
            widgetEl?.click();
          }, 150);
        });
        overlay.appendChild(drop);
      }
    }
    function onDragStart(ev) {
      const types = ev.dataTransfer?.types;
      if (types && (types.includes("application/x-sota-widget") || types.includes("text/plain"))) {
        rebuild().then(() => overlay.classList.add("active"));
      }
    }
    function onDragEnd() {
      overlay.classList.remove("active");
    }
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("dragend", onDragEnd);
    window.addEventListener("resize", () => {
      if (overlay.classList.contains("active")) rebuild();
    });
    ctx.state.rebuild = rebuild;
  },
  refresh(ctx) {
    ctx.state.rebuild?.();
  }
};
export {};
