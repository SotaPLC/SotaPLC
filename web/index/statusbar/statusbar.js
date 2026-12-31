root.statusbar = {
  async insert(ctx) {
    const o = ctx.args;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[statusbar] parent #${o.main_id} not found`);
      return;
    }
    if (ctx.dom?.isConnected) return;
    try {
      await window.sota?.resolve?.("main");
    } catch {
    }
    const bar = document.createElement("div");
    bar.id = `${ctx.group}-${ctx.id}`;
    bar.className = "sota-statusbar";
    const zones = {
      left: Object.assign(document.createElement("div"), { className: "sota-sb-left" }),
      center: Object.assign(document.createElement("div"), { className: "sota-sb-center" }),
      right: Object.assign(document.createElement("div"), { className: "sota-sb-right" })
    };
    const buttons = Array.isArray(o.buttons) ? o.buttons : [];
    for (const bt of buttons) {
      const b = document.createElement("button");
      b.className = "sota-sb-btn";
      b.dataset.key = bt.key;
      if (bt.title) b.title = bt.title;
      const ico = bt.icon ? window.__sotaIcon?.(bt.icon) || "" : "";
      if (ico) b.insertAdjacentHTML("beforeend", ico);
      b.onclick = () => ctx.fire("click", { key: bt.key });
      zones.left.appendChild(b);
    }
    const txt = {};
    for (const r of ["left", "center", "right"]) {
      const s = document.createElement("span");
      s.className = "sota-sb-text";
      s.innerHTML = o[r] || "";
      zones[r].appendChild(s);
      txt[r] = s;
    }
    bar.append(zones.left, zones.center, zones.right);
    parent.appendChild(bar);
    ctx.dom = bar;
    ctx.state.txt = txt;
  },
  update(ctx, args) {
    const txt = ctx.state && ctx.state.txt;
    if (!txt || !args) return;
    for (const r of ["left", "center", "right"]) {
      if (r in args && txt[r]) txt[r].innerHTML = args[r] != null ? String(args[r]) : "";
    }
  }
};
export {};
