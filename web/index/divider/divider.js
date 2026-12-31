window.sota.define("divider", {
  insert(ctx) {
    const o = ctx.args;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[divider] parent #${o.main_id} not found`);
      return;
    }
    const el = document.createElement("span");
    el.id = `${ctx.group}-${ctx.id}`;
    el.className = `sota-divider sota-divider-${o.direction || "vertical"}`;
    parent.appendChild(el);
    ctx.dom = el;
  }
});
