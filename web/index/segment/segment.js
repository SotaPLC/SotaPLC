window.sota.define("segment", {
  insert(ctx) {
    const o = ctx.args;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[segment] parent #${o.main_id} not found`);
      return;
    }

    const wrap = document.createElement("div");
    wrap.id = `${ctx.group}-${ctx.id}`;
    wrap.className = "sota-segment";

    const items = Array.isArray(o.items) ? o.items : [];
    const active = o.active;

    for (const it of items) {
      const b = document.createElement("button");
      b.className = "sota-seg-btn";
      b.dataset.key = it.key;
      b.textContent = it.label != null ? it.label : it.key;
      if (it.key === active) b.classList.add("active");
      b.onclick = () => {
        if (b.classList.contains("active")) return;
        ctx.fire("change", { key: it.key });
      };
      wrap.appendChild(b);
    }

    parent.appendChild(wrap);
    ctx.dom = wrap;
  },

  setActive(ctx, args) {
    const wrap = ctx.dom;
    if (!wrap || !args || !args.key) return;
    wrap.querySelectorAll(".sota-seg-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.key === args.key)
    );
  },

  update(ctx, args) {
    if (!ctx.dom || !args) return;
    if ("active" in args) window.sota.root.segment.setActive(ctx, { key: args.active });
    if ("items" in args) {
      const parent = ctx.dom.parentElement;
      if (!parent) return;
      ctx.dom.remove();
      ctx.args = { ...ctx.args, ...args };
      window.sota.root.segment.insert(ctx);
    }
  },
});
