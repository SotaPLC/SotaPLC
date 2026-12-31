root.toolbar = {
  insert(ctx) {
    const o = ctx.args;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[toolbar] parent #${o.main_id} not found`);
      return;
    }
    if (ctx.dom?.isConnected) return;
    const bar = document.createElement("div");
    bar.id = `${ctx.group}-${ctx.id}`;
    bar.className = "sota-toolbar";
    const align = o.center_align || "between";
    const row = document.createElement("div");
    row.className = "sota-toolbar-row";
    const makeSlot = (region, id) => {
      const cell = document.createElement("div");
      cell.id = id;
      cell.className = `sota-toolbar-${region}`;
      return cell;
    };
    if (o.left) row.appendChild(makeSlot("left", o.left));
    if (o.center && align === "between")
      row.appendChild(makeSlot("center", o.center));
    if (o.right) row.appendChild(makeSlot("right", o.right));
    bar.appendChild(row);
    if (o.center && align === "absolute") {
      const c = makeSlot("center", o.center);
      c.classList.add("sota-toolbar-center-abs");
      bar.appendChild(c);
    }
    parent.appendChild(bar);
    ctx.dom = bar;
  }
};
export {};
