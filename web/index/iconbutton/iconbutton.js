const ICONS = {
  menu: "\u2261",
  play: "\u25B6",
  pause: "\u23F8",
  stop: "\u25A0",
  plus: "+",
  minus: "\u2212",
  close: "\u2715",
  up: "\u25B2"
};
const SIZES = ["sm", "md", "lg"];
const VARIANTS = ["default", "primary", "ghost", "danger"];
function glyphFor(icon) {
  if (icon && ICONS[icon]) return ICONS[icon];
  return icon || ICONS.menu;
}
function titleFor(icon) {
  if (!icon) return "";
  return icon.charAt(0).toUpperCase() + icon.slice(1);
}
function applyState(btn, o) {
  btn.dataset.variant = VARIANTS.includes(o.variant) ? o.variant : "default";
  btn.dataset.size = SIZES.includes(o.size) ? o.size : "md";
  btn.dataset.round = o.round ? "true" : "false";
  if (o.key) btn.dataset.key = o.key;
  else delete btn.dataset.key;
  const svg = o.icon && typeof window.__sotaIcon === "function" ? window.__sotaIcon(o.icon) : "";
  if (svg) {
    btn.innerHTML = svg;
  } else btn.textContent = glyphFor(o.icon);
  btn.title = o.title || titleFor(o.icon);
}
window.sota.define("iconbutton", {
  async insert(ctx) {
    const o = ctx.args;
    if (ctx.dom) {
      applyState(ctx.dom, o);
      return;
    }
    try {
      await window.sota?.resolve?.("main");
    } catch {
    }
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[iconbutton] parent #${o.main_id} not found`);
      return;
    }
    const btn = document.createElement("button");
    btn.id = `${ctx.group}-${ctx.id}`;
    btn.className = "sota-iconbutton";
    applyState(btn, o);
    ctx.state.active = false;
    btn.onclick = () => ctx.fire("click", { key: o.key });
    parent.appendChild(btn);
    ctx.dom = btn;
  },
  update(ctx, _args) {
    const btn = ctx.dom;
    if (!btn) return;
    applyState(btn, ctx.args);
  },
  setActive(ctx, args) {
    const btn = ctx.dom;
    if (!btn) return;
    const next = args && "active" in args ? !!args.active : !ctx.state.active;
    ctx.state.active = next;
    btn.classList.toggle("active", next);
  }
});
