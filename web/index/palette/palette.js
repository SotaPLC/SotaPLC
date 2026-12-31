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
root.palette = {
  async insert(ctx) {
    const o = ctx.args;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[palette] parent #${o.main_id} not found`);
      return;
    }
    if (ctx.dom?.isConnected) return;
    try {
      await window.sota?.resolve?.("main");
    } catch {
    }
    ctx.state.items = o.items || null;
    ctx.state.source = o.source || null;
    ctx.state.filter = o.filter || null;
    ctx.state.exclude = o.exclude || [];
    ctx.state.debug = o.debug || null;
    const wrap = document.createElement("div");
    wrap.id = `${ctx.group}-${ctx.id}`;
    wrap.className = "sota-palette";
    wrap.innerHTML = `
      <div class="sota-palette-title">${window.sota.pal.text("Компоненти")}</div>
      <div class="sota-palette-search">
        <input type="text" placeholder="${window.sota.pal.text("Пошук...")}" class="sota-palette-search-input"/>
      </div>
      <div class="sota-palette-list"></div>
    `;
    parent.appendChild(wrap);
    ctx.dom = wrap;
    const listEl = wrap.querySelector(".sota-palette-list");
    const searchEl = wrap.querySelector(".sota-palette-search-input");
    ctx.state.searchQuery = "";
    ctx.state.allItems = [];
    searchEl.addEventListener("input", () => {
      ctx.state.searchQuery = searchEl.value.trim().toLowerCase();
      renderList(ctx.state.allItems);
    });
    async function loadIndexCatalog() {
      try {
        const idx = await window.sota?.loadRegistry?.();
        const comps = (idx?.entities || []).filter((e) => e.type === "component" && (e.platform === "web" || !e.platform));
        const entries = await Promise.all(comps.map(async (e) => {
          try {
            const conf = await window.sota.confAt(new URL(e.path, new URL("/", location.href)).pathname);
            return { type: e.name, category: conf?.category || "Other" };
          } catch {
            return { type: e.name };
          }
        }));
        return entries.sort((a, b) => a.type.localeCompare(b.type));
      } catch (e) {
        console.warn("[palette] INDEX catalog failed:", e);
        return [];
      }
    }
    async function loadDebugItems() {
      const dbg = ctx.state.debug;
      if (!Array.isArray(dbg) || !dbg.length || !ctx.state.source) return [];
      try {
        const r = await fetch(ctx.state.source);
        if (!r.ok) throw new Error(`debug catalog \u2192 ${r.status}`);
        const cat = await r.json();
        const want = new Set(dbg);
        return (cat.components || []).filter((c) => want.has(c.type)).map((c) => ({ ...c, category: "Debug" }));
      } catch (e) {
        console.warn("[palette] debug catalog load failed:", e);
        return [];
      }
    }
    async function loadAndRender() {
      let base = [];
      if (Array.isArray(ctx.state.items) && ctx.state.items.length) {
        base = ctx.state.items.map((t) => ({ type: t }));
      } else if (ctx.state.source) {
        try {
          const r = await fetch(ctx.state.source);
          if (!r.ok) throw new Error(`fetch ${ctx.state.source} \u2192 ${r.status}`);
          const cat = await r.json();
          base = cat.components || [];
        } catch (e) {
          console.error("[palette] failed to load catalog:", e);
          listEl.innerHTML = `<div class="sota-palette-error">Catalog load failed</div>`;
          return;
        }
      } else {
        base = await loadIndexCatalog();
        if (!base.length) {
          listEl.innerHTML = `<div class="sota-palette-error">Empty: INDEX \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u0456 \u043D\u0435 \u043F\u0435\u0440\u0435\u0434\u0430\u043D\u043E <code>items</code>/<code>source</code></div>`;
          return;
        }
      }
      const debugItems = await loadDebugItems();
      const have = new Set(base.map((c) => c.type));
      ctx.state.allItems = base.concat(debugItems.filter((c) => !have.has(c.type)));
      renderList(ctx.state.allItems);
    }
    function renderList(items) {
      const reg = window.__sotaTypeIconName;
      if (reg) {
        for (const c of items) if (c.icon) reg[c.type] = c.icon;
      }
      const filter = ctx.state.filter;
      const exclude = ctx.state.exclude;
      const query = ctx.state.searchQuery || "";
      const filtered = items.filter((c) => {
        if (filter && !filter.includes(c.type)) return false;
        if (exclude.includes(c.type)) return false;
        if (query) {
          const hay = `${c.type} ${c.label || ""} ${c.category || ""} ${window.sota.pal.all(c)}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      });
      const groups = {};
      for (const c of filtered) {
        const cat = c.category || "Other";
        if (!groups[cat]) groups[cat] = [];
        groups[cat].push(c);
      }
      const KNOWN_CATS = ["UI", "Layout", "Editor", "Debug", "System", "Other", "Platform"];
      const orderedCats = ["Відладка"].filter((c) => groups[c]).concat(KNOWN_CATS.filter((c) => groups[c]), Object.keys(groups).filter((c) => !KNOWN_CATS.includes(c) && c !== "Відладка"));
      listEl.innerHTML = "";
      if (filtered.length === 0) {
        listEl.innerHTML = `<div class="sota-palette-empty">${window.sota.pal.text("Нічого не знайдено")}</div>`;
        return;
      }
      for (const cat of orderedCats) {
        const group = document.createElement("div");
        group.className = "sota-palette-group";
        group.innerHTML = `<div class="sota-palette-group-title">${window.sota.pal.cat(cat)}</div>`;
        const grid = document.createElement("div");
        grid.className = "sota-palette-group-grid";
        for (const c of groups[cat]) {
          const item = document.createElement("div");
          item.className = "sota-palette-item";
          item.draggable = true;
          item.dataset.type = c.type;
          item.innerHTML = `<div class="sota-palette-icon"></div><div class="sota-palette-name">${window.sota.pal.name(c)}</div>`;
          const _ic = item.querySelector(".sota-palette-icon");
          window.__sotaTypeIcon(c.type).then((svg) => {
            if (_ic) _ic.innerHTML = svg;
          });
          item.addEventListener("dragstart", (ev) => {
            if (!ev.dataTransfer) return;
            ev.dataTransfer.setData("application/x-sota-widget", c.type);
            ev.dataTransfer.setData("text/plain", c.type);
            ev.dataTransfer.effectAllowed = "copy";
            item.classList.add("dragging");
            ctx.fire("dragstart", { type: c.type });
          });
          item.addEventListener("dragend", () => item.classList.remove("dragging"));
          item.addEventListener("click", () => ctx.fire("select", { type: c.type }));
          grid.appendChild(item);
        }
        group.appendChild(grid);
        listEl.appendChild(group);
      }
    }
    ctx.state.refresh = loadAndRender;
    await loadAndRender();
  },
  refresh(ctx) {
    ctx.state.refresh?.();
  }
};
export {};
