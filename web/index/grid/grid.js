root.grid = {
  async insert(ctx) {
    try {
      await window.sota?.resolve?.("main");
    } catch {
      console.warn("[grid] main \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u2014 __sotaLayout \u0432\u0456\u0434\u0441\u0443\u0442\u043D\u0456\u0439");
      return;
    }
    if (typeof window.__sotaLayout !== "function") {
      console.warn("[grid] __sotaLayout \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E");
      return;
    }
    const o = ctx.args;
    const wrapId = o.main_id || `grid-${ctx.group}-${ctx.id}`;
    const parent = o.parent === "body" || !o.parent ? document.body : document.getElementById(o.parent) || document.body;
    let wrap = document.getElementById(wrapId);
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = wrapId;
      parent.appendChild(wrap);
      ctx.dom = wrap;
    }
    const opts = Object.assign({}, o);
    if (!opts.position) opts.position = "absolute";
    const contentId = window.__sotaLayout(wrap, opts);
    ctx.state.contentId = contentId;
  }
};
export {};
