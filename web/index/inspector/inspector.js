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
function _setOption(group, id, patch) {
  if (!_grpOf(group)[id]) return;
  void _S()?.dna?.({ [group]: { [id]: { "@c": "u", ...patch || {} } } });
}
function _spawn(group, id, type, args) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "c", "@k": type, ...args || {} } } });
}
function _despawn(group, id) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "d" } } });
}
function _delLink(group, id, name) {
  void _S()?.dna?.({ [group]: { [id]: { "@c": "u", "@l": { [name]: null } } } });
}
function _cartToKind(id, slot) {
  if (!slot || typeof slot !== "object") return null;
  const cmd = slot["@c"];
  if (cmd === "d") return { kind: "despawn", id };
  if (cmd === "c") return { kind: "spawn", id, type: slot["@k"] };
  if (cmd === "u") {
    const patch = {};
    for (const k of Object.keys(slot)) {
      if (k.charCodeAt(0) === 64) continue;
      patch[k] = slot[k];
    }
    return { kind: "option", id, patch };
  }
  return null;
}
const SIDE_LABELS = { L: "\u0424\u0443\u043D\u043A\u0446\u0456\u0457", R: "\u041B\u0456\u043D\u043A\u0438", T: "\u0417\u043C\u0456\u043D\u043D\u0456", B: "\u0414\u0430\u043D\u043D\u0456" };
function detectType(v) {
  if (typeof v === "boolean") return "boolean";
  if (typeof v === "number") return "number";
  if (v && typeof v === "object") return "object";
  return "string";
}
const inspMainPointsCache = {};
async function loadMainPoints(_handler) {
  const handler = "web";
  if (handler in inspMainPointsCache) return inspMainPointsCache[handler];
  inspMainPointsCache[handler] = null;
  try {
    await _S()?.resolve?.("main");
    inspMainPointsCache[handler] = _S()?.conf?.("main")?.points || null;
  } catch {
  }
  return inspMainPointsCache[handler];
}
const inspectorEditCache = {};
async function loadEdit(type) {
  if (type in inspectorEditCache) return inspectorEditCache[type];
  try {
    const idx = await _S()?.loadRegistry?.();
    const ent = idx?.entities?.find((e) => e.type === "component" && e.name === type && (e.platform === "web" || !e.platform));
    if (!ent) {
      inspectorEditCache[type] = null;
      return null;
    }
    const r = await fetch(new URL(ent.path + "edit.json", new URL("/", location.href)));
    if (!r.ok) {
      inspectorEditCache[type] = null;
      return null;
    }
    inspectorEditCache[type] = await r.json();
    return inspectorEditCache[type];
  } catch {
    inspectorEditCache[type] = null;
    return null;
  }
}
function platformTargets(reg, handler, asAddress) {
  const out = [{ value: "", label: "\u2014 \u0432\u0438\u0431\u0435\u0440\u0456\u0442\u044C \u2014" }];
  const groups = reg?.groups || {};
  for (const g of Object.keys(groups)) {
    const plats = groups[g].platforms || {};
    for (const id of Object.keys(plats)) {
      const p = plats[id] || {};
      const ok = handler === "web" ? !!(p.connection && p.connection.webdav) : p.type === handler;
      if (!ok) continue;
      const value = asAddress ? p.connection && (p.connection.topicPrefix || p.connection.url) || id : id;
      out.push({ value, label: `${p.title || id}${p.current ? " (\u043F\u043E\u0442\u043E\u0447\u043D\u0430)" : ""}` });
    }
  }
  return out;
}
function deviceAddress(reg, platformId) {
  const groups = reg?.groups || {};
  for (const g of Object.keys(groups)) {
    const p = groups[g].platforms?.[platformId];
    if (p) return String(p.connection && (p.connection.topicPrefix || p.connection.url) || "");
  }
  return "";
}
function deviceBroker(reg, platformId) {
  const groups = reg?.groups || {};
  for (const g of Object.keys(groups)) {
    const p = groups[g].platforms?.[platformId];
    if (p) return String(p.connection && p.connection.broker || "");
  }
  return "";
}
function getPath(obj, key) {
  if (obj == null) return void 0;
  if (key.indexOf(".") < 0) return obj[key];
  return key.split(".").reduce((o, k) => o == null ? void 0 : o[k], obj);
}
function currentPlatformId(reg) {
  if (!reg || !reg.groups) return "";
  if (reg.current) return reg.current;
  const host = window.location?.host || "";
  for (const g of Object.keys(reg.groups)) {
    const plats = reg.groups[g].platforms || {};
    for (const id of Object.keys(plats)) {
      const c = plats[id].connection || {};
      const ep = c.url || c.webdav || "";
      try {
        if (ep && new URL(ep).host === host) return id;
      } catch {
      }
    }
  }
  return "";
}
root.inspector = {
  insert(ctx) {
    const o = ctx.args;
    if (ctx.state.render) {
      if (o.platforms !== void 0) {
        ctx.state.platformsReg = o.platforms;
        const tg = ctx.state.targetGroup;
        if (tg) for (const iid of Object.keys(_grpOf(tg))) {
          const child = _grpOf(iid)["main"];
          const a = child?.entry?.[2];
          if (a && a.publish && a.publish.target && !a.address) {
            const addr = deviceAddress(o.platforms, a.publish.target);
            const brk = deviceBroker(o.platforms, a.publish.target);
            const patch = {};
            if (addr) patch.address = addr;
            if (brk && !a.broker) patch.broker = brk;
            if (Object.keys(patch).length) _setOption(iid, "main", patch);
          }
        }
      }
      ctx.state.render(ctx.state.selectedId ?? null);
      return;
    }
    ctx.state.platformsReg = o.platforms;
    const parent = o.main_id ? document.getElementById(o.main_id) : document.body;
    if (!parent) {
      if (!window.sota?.design) console.warn(`[inspector] parent #${o.main_id} not found`);
      return;
    }
    const targetGroup = o.target_group || ctx.group;
    ctx.state.targetGroup = targetGroup;
    const wrap = document.createElement("div");
    wrap.id = `${ctx.group}-${ctx.id}`;
    wrap.className = "sota-inspector";
    wrap.innerHTML = `
      <div class="sota-inspector-body">
        <div class="sota-inspector-empty">\u041A\u043B\u0430\u0446\u043D\u0456\u0442\u044C \u043D\u0430 \u043A\u043E\u043C\u043F\u043E\u043D\u0435\u043D\u0442<br/>\u0449\u043E\u0431 \u0440\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438</div>
      </div>
    `;
    parent.appendChild(wrap);
    ctx.dom = wrap;
    const bodyEl = wrap.querySelector(".sota-inspector-body");
    async function render(selId) {
      ctx.state.selectedId = selId;
      pickClose();
      if (!selId) {
        bodyEl.innerHTML = `<div class="sota-inspector-empty">\u041A\u043B\u0430\u0446\u043D\u0456\u0442\u044C \u043D\u0430 \u043A\u043E\u043C\u043F\u043E\u043D\u0435\u043D\u0442<br/>\u0449\u043E\u0431 \u0440\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438</div>`;
        return;
      }
      const dna = _grpOf(targetGroup);
      let inst = dna?.[selId];
      if (!inst && selId === "main" && dna) {
        const mid = Object.keys(dna).find((k) => dna[k]?.type === "main");
        if (mid) {
          selId = mid;
          ctx.state.selectedId = mid;
          inst = dna[mid];
        }
      }
      if (!inst) {
        const ids = dna ? Object.keys(dna).join(", ") || "\u2205" : "\u2014 \u0433\u0440\u0443\u043F\u0438 \u043D\u0435\u043C\u0430";
        bodyEl.innerHTML = `<div class="sota-inspector-empty">\u041D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E \xAB${selId}\xBB<br/>\u0433\u0440\u0443\u043F\u0430: ${targetGroup}<br/>\u0454: ${ids}</div>`;
        return;
      }
      const rawConf = _S()?.conf?.(inst.type);
      const isPlatform = rawConf?.category === "Platform" && !!_grpOf(selId)["main"];
      const eInst = isPlatform ? _grpOf(selId)["main"] : inst;
      const eType = isPlatform ? "main" : inst.type;
      const conf = isPlatform ? _S()?.conf?.("main") : rawConf;
      const defaults = conf?.option || {};
      const current = eInst.args || {};
      const edit = window.__sotaEditHook ? await window.__sotaEditHook(eType, isPlatform ? selId : targetGroup, await loadEdit(eType), selId) : await loadEdit(eType);
      const fmeta = edit?.fields || {};
      const activeTab = ctx.state.activeTab || "settings";
      const tabsHtml = `<div class="sota-inspector-tabs">
        <button class="sota-inspector-tab${activeTab === "settings" ? " active" : ""}" data-tab="settings">\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F</button>
        <button class="sota-inspector-tab${activeTab === "points" ? " active" : ""}" data-tab="points">\u0422\u043E\u0447\u043A\u0438</button>
      </div>`;
      const settingsRows = [];
      const hasEditMeta = edit !== null;
      const keys = hasEditMeta ? Object.keys(fmeta) : Object.keys(defaults);
      const handler = "web";
      const isKontur = inst.type === "main";
      const pointsBase = isKontur ? await loadMainPoints(handler || "web") : isPlatform ? await loadMainPoints(inst.type) : void 0;
      let reg = null;
      if (Object.values(fmeta).some((m) => m && m.source === "platforms")) {
        reg = ctx.state.platformsReg;
      }
      for (const key of keys) {
        if (key === "main_id") continue;
        const meta = fmeta[key] || {};
        const def = getPath(defaults, key);
        const val = meta.source === "platforms" ? getPath(current, key) || currentPlatformId(reg) || def : getPath(current, key) ?? def;
        const t = meta.type || detectType(def ?? val);
        const filterType = isPlatform ? inst.type : handler;
        const options = meta.source === "platforms" ? platformTargets(reg, filterType) : meta.options || [];
        settingsRows.push(renderField(key, val, t, meta.label || key, meta.description || "", options, meta));
      }
      const dynCfg = isKontur || isPlatform ? true : edit?.dynamic ?? false;
      const dynSides = dynCfg === true ? ["L", "R", "T", "B"] : Array.isArray(dynCfg) ? dynCfg : [];
      let dynHtml = "";
      const dynAdd = {};
      if (dynSides.length) {
        const basePts = pointsBase || conf?.points || {};
        const ovPts = eInst.entry?.[2]?.points || {};
        const blocks = dynSides.map((side) => {
          const baseNames = new Set((basePts[side] || []).map((p) => p.name));
          const added = (ovPts[side] || []).filter((p) => p && p.name && !baseNames.has(p.name));
          dynAdd[side] = new Set(added.map((p) => p.name));
          const rows = added.length ? added.map((p) => `<div class="sota-inspector-dynrow">
                <span class="sota-inspector-point-name">${p.name}</span>
                <span class="sota-inspector-point-type">${p.type || ""}</span>
                <button class="sota-inspector-delpoint" data-delpoint-side="${side}" data-delpoint-name="${p.name}" title="\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0442\u043E\u0447\u043A\u0443">\xD7</button></div>`).join("") : `<div class="sota-inspector-points-empty">\u2014</div>`;
          return `<div class="sota-inspector-dyngroup">
            <div class="sota-inspector-points-title">${SIDE_LABELS[side]}
              <button class="sota-inspector-addpoint" data-addpoint-side="${side}" title="\u0414\u043E\u0434\u0430\u0442\u0438 \u0442\u043E\u0447\u043A\u0443">+</button></div>
            ${rows}
          </div>`;
        }).join("");
        dynHtml = `<div class="sota-inspector-dynpoints"><div class="sota-inspector-dyntitle">\u0414\u0438\u043D\u0430\u043C\u0456\u0447\u043D\u0456 \u0442\u043E\u0447\u043A\u0438</div>${blocks}</div>`;
      }
      const curName = String(_S()?.getEditor?.(targetGroup, selId)?.name || "");
      const nameRow = selId === "main" ? "" : `<div class="sota-inspector-field"><span class="sota-inspector-key">\u041D\u0430\u0437\u0432\u0430</span><input class="sota-input" type="text" data-name="1" value="${curName.replace(/"/g, "&quot;")}" placeholder="${selId}"/></div>`;
      const settingsInner = settingsRows.join("");
      const settingsHtml = `<div class="sota-inspector-pane" data-pane="settings"${activeTab !== "settings" ? " hidden" : ""}>
        ${nameRow}${settingsInner || '<div class="sota-inspector-empty">\u041D\u0435\u043C\u0430\u0454 \u043F\u043E\u043B\u0456\u0432</div>'}
      </div>`;
      const points = _S()?.pointsOf?.(targetGroup, selId) || pointsBase || conf?.points || { L: [], R: [], T: [], B: [] };
      const groupHtml = (side) => {
        const arr = points[side] || [];
        if (arr.length === 0) {
          return `<div class="sota-inspector-points-group">
            <div class="sota-inspector-points-title">${SIDE_LABELS[side]}${dynSides.includes(side) ? `<button class="sota-inspector-addpoint" data-addpoint-side="${side}" title="\u0414\u043E\u0434\u0430\u0442\u0438 \u0442\u043E\u0447\u043A\u0443">+</button>` : ""}</div>
            <div class="sota-inspector-points-empty">\u2014</div>
          </div>`;
        }
        const rows = arr.map((p) => {
          const checked = p.visible !== false ? " checked" : "";
          return `<label class="sota-inspector-point">
            <input type="checkbox" data-point-side="${side}" data-point-name="${p.name}"${checked}/>
            <span class="sota-inspector-point-name">${p.name}</span>
            <span class="sota-inspector-point-type">${p.type || ""}</span>
            ${dynAdd[side]?.has(p.name) ? `<button class="sota-inspector-delpoint" data-delpoint-side="${side}" data-delpoint-name="${p.name}" title="\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0442\u043E\u0447\u043A\u0443">×</button>` : ""}
          </label>`;
        }).join("");
        return `<div class="sota-inspector-points-group">
          <div class="sota-inspector-points-title">${SIDE_LABELS[side]}${dynSides.includes(side) ? `<button class="sota-inspector-addpoint" data-addpoint-side="${side}" title="\u0414\u043E\u0434\u0430\u0442\u0438 \u0442\u043E\u0447\u043A\u0443">+</button>` : ""}</div>
          ${rows}
        </div>`;
      };
      const pointsHtml = `<div class="sota-inspector-pane" data-pane="points"${activeTab !== "points" ? " hidden" : ""}>
        ${groupHtml("L")}${groupHtml("R")}${groupHtml("T")}${groupHtml("B")}
      </div>`;
      bodyEl.innerHTML = tabsHtml + settingsHtml + pointsHtml;
      bodyEl.querySelectorAll(".sota-inspector-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          ctx.state.activeTab = btn.dataset.tab;
          render(selId);
        });
      });
      bodyEl.querySelectorAll("button[data-addplat]").forEach((btn) => {
        btn.addEventListener("click", () => openAddPlatform(isPlatform ? inst.type : handler, reg));
      });
      if (bodyEl.querySelector(".sota-pick") && !document.getElementById("sota-pick-css")) { const st = document.head.appendChild(document.createElement("style")); st.id = "sota-pick-css"; st.textContent = ".sota-pick-src{display:none}button.sota-input.sota-pick{display:flex;align-items:center;gap:8px;width:100%;padding:3px 8px;text-align:left;cursor:pointer}.sota-pick span,.sota-pick-row span{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sota-pick::after{content:'';flex:none;border:4px solid transparent;border-top-color:currentColor;margin:4px 2px 0;opacity:.55}.sota-pick-pic{flex:none;width:20px;height:20px;box-sizing:border-box;border-radius:3px;border:1px solid var(--border-2);background:var(--bg) center/cover no-repeat}.sota-pick-list{position:fixed;z-index:10000;box-sizing:border-box;display:flex;flex-direction:column;gap:1px;overflow:auto;padding:4px;border-radius:6px;background:var(--surface-2);border:1px solid var(--border-2);box-shadow:0 8px 28px rgba(0,0,0,.28)}.sota-pick-row{display:flex;align-items:center;gap:10px;flex:none;padding:4px 8px;border:0;border-radius:4px;background:none;color:var(--text);font:13px/1.4 system-ui,sans-serif;text-align:left;cursor:pointer;outline:0}.sota-pick-row .sota-pick-pic{width:36px;height:36px;border-radius:4px}.sota-pick-row:hover,.sota-pick-row:focus{background:color-mix(in srgb,var(--accent) 14%,transparent)}.sota-pick-row.on{box-shadow:inset 0 0 0 1.5px var(--accent)}"; }
      bodyEl.querySelectorAll(".sota-pick").forEach((b) => {
        const sel = b.previousElementSibling, cur = sel.selectedOptions[0] || sel.options[0];
        pickPic(b.firstElementChild, cur?.dataset.image); b.lastElementChild.textContent = cur?.textContent || "";
        b.addEventListener("click", () => pickOpen(sel, b));
      });
      bodyEl.querySelectorAll("input[data-key],select[data-key],textarea[data-key]").forEach((inp) => {
        inp.addEventListener("change", () => commit(selId, inp));
      });
      bodyEl.querySelectorAll(".sota-inspector-icopick").forEach((b) => b.addEventListener("click", () => { const g = b.nextElementSibling; g.hidden = !g.hidden; b.classList.toggle("open", !g.hidden); }));
      bodyEl.querySelectorAll(".sota-inspector-devpick").forEach((b) => b.addEventListener("click", () => { const g = b.nextElementSibling; g.hidden = !g.hidden; b.classList.toggle("open", !g.hidden); }));
      bodyEl.querySelectorAll(".sota-inspector-dev").forEach((r) => r.addEventListener("click", (e) => {
        const pen = e.target.closest(".sota-inspector-devedit");
        if (pen) { e.stopPropagation(); window.__sotaDevEdit?.(pen.dataset.edit); return; }
        const del = e.target.closest(".sota-inspector-devdel");
        if (del) { e.stopPropagation(); window.__sotaDevDel?.(del.dataset.del); return; }
        const f = r.closest(".sota-inspector-field"), inp = f.querySelector("input[data-key]"), pick = f.querySelector(".sota-inspector-devpick");
        inp.value = r.dataset.dev; r.parentElement.hidden = true; pick.classList.remove("open"); pick.querySelector("span").textContent = r.querySelector("span").textContent;
        commit(selId, inp);
      }));
      bodyEl.querySelectorAll(".sota-inspector-ico").forEach((b) => b.addEventListener("click", () => {
        const inp = b.closest(".sota-inspector-field").querySelector("input[data-key]");
        inp.value = b.dataset.ico;
        b.parentElement.querySelectorAll(".on").forEach((x) => x.classList.remove("on"));
        b.classList.add("on");
        const pick = b.parentElement.previousElementSibling; b.parentElement.hidden = true; pick.classList.remove("open");
        pick.querySelector("i").innerHTML = b.dataset.ico ? b.innerHTML : "A"; pick.querySelector("span").textContent = b.dataset.ico || b.title;
        commit(selId, inp);
      }));
      const nameInp = bodyEl.querySelector("input[data-name]");
      if (nameInp) nameInp.addEventListener("change", () => {
        _S()?.setEditor?.(targetGroup, selId, { name: nameInp.value.trim() });
      });
      bodyEl.querySelectorAll("input[data-point-name]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const side = inp.dataset.pointSide, name = inp.dataset.pointName;
          if (!inp.checked && pointLinked(selId, name)) {
            inp.checked = true;
            return;
          }
          setPointVisible(selId, side, name, inp.checked);
        });
      });
      bodyEl.querySelectorAll("button[data-addpoint-side]").forEach((btn) => {
        btn.addEventListener("click", () => addPoint(selId, btn.dataset.addpointSide));
      });
      bodyEl.querySelectorAll("button[data-delpoint-name]").forEach((btn) => {
        btn.addEventListener("click", () => deletePoint(selId, btn.dataset.delpointSide, btn.dataset.delpointName));
      });
    }
    const TYPE_BY_SIDE = { L: "fn", R: "rlink", T: "var", B: "val" };
    function pointLinked(id, name) {
      if (window.__plcIde?.pointWired?.(targetGroup, id, name)) return true;
      const has = (groupKey, selfKeys) => {
        const grp = _grpOf(groupKey);
        if (!Object.keys(grp).length) return false;
        for (const sk of selfKeys) {
          const rl = grp[sk]?.entry?.[3];
          if (rl && rl[name]) return true;
        }
        for (const k of Object.keys(grp)) {
          const rl = grp[k]?.entry?.[3];
          if (!rl) continue;
          for (const ln of Object.keys(rl)) {
            const t = rl[ln];
            if (Array.isArray(t) && selfKeys.has(t[0]) && t[1] === name) return true;
          }
        }
        return false;
      };
      const inst = _grpOf(targetGroup)[id];
      const pk =   new Set([id]);
      if (inst?.type === "main") pk.add("main");
      if (has(targetGroup, pk)) return true;
      if (inst && _S()?.conf?.(inst.type)?.category === "Platform" && Object.keys(_grpOf(id)).length) {
        if (has(id,   new Set(["main"]))) return true;
      }
      return false;
    }
    function authInst(id) {
      return _grpOf(targetGroup)[id];
    }
    function inspBase(id) {
      const inst = _grpOf(targetGroup)[id];
      if (!inst) return void 0;
      if (inst.type === "main") return inspMainPointsCache["web"];
      if (_S()?.conf?.(inst.type)?.category === "Platform") return inspMainPointsCache["web"];
      return void 0;
    }
    function setPointVisible(id, side, name, vis) {
      const inst = authInst(id);
      if (!inst) return;
      if (window.__plcIde?.softNode?.(targetGroup, id)) return window.__plcIde.showPoint(targetGroup, id, side, name, vis);
      const cur = inst.entry[2] && inst.entry[2].points || {};
      const arr = Array.isArray(cur[side]) ? cur[side].map((p) => ({ ...p })) : [];
      const i = arr.findIndex((p) => p.name === name);
      if (i >= 0) arr[i] = { ...arr[i], visible: vis };
      else arr.push({ name, visible: vis });
      _setOption(targetGroup, id, { points: { ...cur, [side]: arr } });
    }
    function addPoint(id, side) {
      const inst = authInst(id);
      if (!inst) return;
      const merged = _S()?.pointsOf?.(targetGroup, id) || {};
      const taken = new Set(["L", "R", "T", "B"].flatMap((s) => (merged[s] || []).map((p) => p.name)));
      const t = TYPE_BY_SIDE[side] || "fn";
      let nm = t, k = 1;
      while (taken.has(nm)) {
        k++;
        nm = `${t}${k}`;
      }
      const cur = inst.entry[2] && inst.entry[2].points || {};
      const arr = Array.isArray(cur[side]) ? cur[side].map((p) => ({ ...p })) : [];
      arr.push({ name: nm, type: t, visible: true });
      _setOption(targetGroup, id, { points: { ...cur, [side]: arr } });
      if (window.__plcIde?.softNode?.(targetGroup, id)) window.__plcIde.showPoint(targetGroup, id, side, nm, true);
    }
    function removePointLinks(id, name) {
      if (window.__plcIde?.rimOf?.(targetGroup, id)) return;
      const grp = _grpOf(targetGroup);
      if (!Object.keys(grp).length) return;
      const scan = (gk, aliases) => {
        const g = _grpOf(gk);
        if (!Object.keys(g).length) return;
        for (const sk of aliases) {
          if (g[sk]?.entry?.[3]?.[name]) _delLink(gk, sk, name);
        }
        for (const k of Object.keys(g)) {
          const rl = g[k]?.entry?.[3];
          if (!rl) continue;
          for (const ln of Object.keys(rl)) {
            const tt = rl[ln];
            if (Array.isArray(tt) && aliases.has(tt[0]) && tt[1] === name) _delLink(gk, k, ln);
          }
        }
      };
      const pk =   new Set([id]);
      if (grp[id]?.type === "main") pk.add("main");
      scan(targetGroup, pk);
      if (grp[id] && _S()?.conf?.(grp[id].type)?.category === "Platform" && Object.keys(_grpOf(id)).length) {
        scan(id,   new Set(["main"]));
      }
    }
    function deletePoint(id, side, name) {
      const inst = authInst(id);
      if (!inst) return;
      const cur = inst.entry[2] && inst.entry[2].points || {};
      const arr = (cur[side] || []).filter((p) => p.name !== name);
      removePointLinks(id, name);
      _setOption(targetGroup, id, { points: { ...cur, [side]: arr } });
    }
    let pickList = null;
    const pickPic = (el, img) => { el.style.backgroundImage = img ? "url(" + JSON.stringify(String(img)) + ")" : ""; };
    const pickKey = (e) => {
      if (e.key === "Escape") { const b = pickList.for; pickClose(); b?.focus?.(); return; }
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const rows = [...pickList.children], i = rows.indexOf(document.activeElement);
      rows[Math.max(0, Math.min(rows.length - 1, i < 0 ? 0 : i + step))]?.focus();
    };
    const pickOut = (e) => { if (pickList && !pickList.contains(e.target) && !(e.type === "pointerdown" && e.target.closest?.(".sota-pick"))) pickClose(); };
    function pickClose() {
      if (!pickList) return;
      pickList.remove(); pickList = null;
      for (const ev of ["pointerdown", "keydown", "scroll"]) document.removeEventListener(ev, ev === "keydown" ? pickKey : pickOut, true);
    }
    function pickOpen(sel, b) {
      const again = pickList && pickList.for === b;
      pickClose();
      if (again) return;
      pickList = document.body.appendChild(document.createElement("div"));
      pickList.className = "sota-pick-list"; pickList.setAttribute("role", "listbox"); pickList.for = b;
      for (const o of sel.options) {
        const row = pickList.appendChild(document.createElement("button"));
        row.type = "button"; row.className = "sota-pick-row" + (o.value === sel.value ? " on" : ""); row.dataset.value = o.value; row.setAttribute("role", "option");
        const pic = row.appendChild(document.createElement("i")); pic.className = "sota-pick-pic"; pickPic(pic, o.dataset.image);
        row.appendChild(document.createElement("span")).textContent = o.textContent;
        row.addEventListener("click", () => { pickClose(); if (sel.isConnected && sel.value !== o.value) { sel.value = o.value; sel.dispatchEvent(new Event("change", { bubbles: true })); } });
      }
      const r = b.getBoundingClientRect(), W = Math.max(r.width, 240), below = innerHeight - r.bottom - 12, up = below < 220 && r.top > below;
      Object.assign(pickList.style, { width: W + "px", left: Math.max(8, Math.min(r.left, innerWidth - W - 8)) + "px", maxHeight: Math.max(120, Math.min(380, up ? r.top - 12 : below)) + "px", ...(up ? { bottom: innerHeight - r.top + 4 + "px" } : { top: r.bottom + 4 + "px" }) });
      const on = pickList.querySelector(".on") || pickList.firstElementChild;
      on?.scrollIntoView({ block: "nearest" }); on?.focus({ preventScroll: true });
      for (const ev of ["pointerdown", "keydown", "scroll"]) document.addEventListener(ev, ev === "keydown" ? pickKey : pickOut, true);
    }
    function renderField(key, val, t, label, desc, options, meta) {
      const safe = (val ?? "").toString().replace(/"/g, "&quot;");
      const descAttr = (desc || "").replace(/"/g, "&quot;");
      const tip = descAttr ? ` title="${descAttr}"` : "";
      const head = `<span class="sota-inspector-key">${label}</span>`;
      if (t === "select") {
        const opts = options.map((o2) => {
          const v = typeof o2 === "string" ? o2 : o2.value;
          const lab = typeof o2 === "string" ? o2 : o2.label;
          const sv = String(v).replace(/"/g, "&quot;");
          return `<option value="${sv}"${String(v) === String(val ?? "") ? " selected" : ""}${o2 && o2.image ? ` data-image="${String(o2.image).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"` : ""}>${lab}</option>`;
        }).join("");
        const addBtn = key === "publish.target" ? `<button class="sota-inspector-addpoint" data-addplat="1" title="\u0414\u043E\u0434\u0430\u0442\u0438 \u043D\u043E\u0432\u0438\u0439 \u043F\u0440\u0438\u0441\u0442\u0440\u0456\u0439 \u0443 \u0440\u0435\u0454\u0441\u0442\u0440">+</button>` : "";
        const pics = options.some((o2) => o2 && o2.image);
        const selectEl = `<select class="sota-input${pics ? " sota-pick-src" : ""}" data-key="${key}" data-type="string">${opts}</select>`
          + (pics ? `<button type="button" class="sota-input sota-pick" aria-haspopup="listbox"><i class="sota-pick-pic"></i><span></span></button>` : "");
        const inner = addBtn ? `<div class="sota-inspector-inrow">${selectEl}${addBtn}</div>` : selectEl;
        return `<div class="sota-inspector-field"${tip}>
          ${head}
          ${inner}
        </div>`;
      }
      if (t === "password") return `<div class="sota-inspector-field"${tip}>${head}<input class="sota-input" type="password" autocomplete="new-password" data-key="${key}" data-type="string" value="${safe}"/></div>`;
      if (t === "textarea") return `<div class="sota-inspector-field sota-inspector-field-wide"${tip}>${head}<textarea class="sota-input" data-key="${key}" data-type="string" rows="3">${(val ?? "").toString().replace(/&/g, "&amp;").replace(/</g, "&lt;")}</textarea></div>`;
      if (t === "icon") {
        const cells = options.map((o2) => `<button type="button" class="sota-inspector-ico${o2 === (val || "") ? " on" : ""}" data-ico="${o2}" title="${o2 || "\u0411\u0435\u0437 \u0437\u043D\u0430\u0447\u043A\u0430"}">${o2 ? window.__sotaIcon?.(o2) || o2 : "A"}</button>`).join("");
        return `<div class="sota-inspector-field sota-inspector-field-wide"${tip}>
          ${head}
          <input type="hidden" data-key="${key}" data-type="string" value="${safe}"/>
          <button type="button" class="sota-input sota-inspector-icopick" title="\u0412\u0438\u0431\u0440\u0430\u0442\u0438 \u0437\u043D\u0430\u0447\u043E\u043A"><i>${val ? window.__sotaIcon?.(val) || "" : "A"}</i><span>${val || "\u0431\u0435\u0437 \u0437\u043D\u0430\u0447\u043A\u0430"}</span><b>\u25BE</b></button>
          <div class="sota-inspector-icos" hidden>${cells}</div>
        </div>`;
      }
      if (t === "device") {
        const cur = options.find((o2) => o2.value === (val ?? "")) || options[0] || { label: "" };
        const TRASH = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
        const rows = options.map((o2) => `<div class="sota-inspector-dev${o2.value === (val ?? "") ? " on" : ""}" data-dev="${String(o2.value).replace(/"/g, "&quot;")}"><span>${o2.label}</span>${o2.edit ? `<button type="button" class="sota-inspector-devdel sota-inspector-devedit" data-edit="${String(o2.value).replace(/"/g, "&quot;")}" title="\u0417\u043C\u0456\u043D\u0438\u0442\u0438"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg></button>` : ""}${o2.del ? `<button type="button" class="sota-inspector-devdel" data-del="${String(o2.value).replace(/"/g, "&quot;")}" title="\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438">${TRASH}</button>` : ""}</div>`).join("");
        return `<div class="sota-inspector-field sota-inspector-field-wide"${tip}>${head}<input type="hidden" data-key="${key}" data-type="string" value="${safe}"/><button type="button" class="sota-input sota-inspector-devpick"><span>${cur.label}</span><b>\u25BE</b></button><div class="sota-inspector-devs" hidden>${rows}</div></div>`;
      }
      if (t === "boolean") {
        return `<div class="sota-inspector-field"${tip}>
          ${head}
          <input class="sota-input" type="checkbox" data-key="${key}" data-type="boolean" ${val ? "checked" : ""}/>
        </div>`;
      }
      if (t === "number") {
        return `<div class="sota-inspector-field"${tip}>
          ${head}
          <input class="sota-input" type="number" data-key="${key}" data-type="number" value="${safe}"${meta && typeof meta.min === "number" ? ` min="${meta.min}"` : ""}${meta && typeof meta.max === "number" ? ` max="${meta.max}"` : ""}/>
        </div>`;
      }
      if (t === "object") {
        return `<div class="sota-inspector-field sota-inspector-field-wide"${tip}>
          ${head}
          <textarea class="sota-input" data-key="${key}" data-type="object" rows="3">${JSON.stringify(val ?? {}, null, 0)}</textarea>
        </div>`;
      }
      return `<div class="sota-inspector-field"${tip}>
        ${head}
        <input class="sota-input" type="text" data-key="${key}" data-type="string" value="${safe}"/>
      </div>`;
    }
    function commit(selId, inp) {
      const key = inp.dataset.key;
      const t = inp.dataset.type;
      let value = inp.value;
      if (t === "boolean") value = inp.checked;
      else if (t === "number") { value = Number(value); const lo = inp.min === "" ? -2147483647 : +inp.min, hi = inp.max === "" ? 2147483647 : +inp.max; if (!Number.isFinite(value)) value = 0; value = Math.max(lo, Math.min(hi, value)); if (String(value) !== inp.value) inp.value = value; }
      else if (t === "object") {
        try {
          value = JSON.parse(value);
        } catch {
          return;
        }
      }
      let patch;
      const dot = key.indexOf(".");
      if (dot >= 0) {
        const root2 = key.slice(0, dot), sub = key.slice(dot + 1);
        const inst = authInst(selId);
        const base = { ...inst && inst.args && inst.args[root2] || {} };
        base[sub] = value;
        patch = { [root2]: base };
      } else patch = { [key]: value };
      if (key === "publish.target" && value) {
        const addr = deviceAddress(ctx.state.platformsReg, value);
        if (addr) patch.address = addr;
        const brk = deviceBroker(ctx.state.platformsReg, value);
        if (brk) patch.broker = brk;
      }
      _setOption(targetGroup, selId, patch);
      ctx.fire("change", { id: selId, key, val: value });
    }
    async function openAddPlatform(devType, reg) {
      const grp = ctx.group;
      const winId = "__addplat";
      if (_grpOf(grp)[winId]) {
        _S()?.pub?.(`${grp}.${winId}.open`, null);
        return;
      }
      const groups = reg && reg.groups || {};
      const curId = currentPlatformId(reg);
      let account = Object.keys(groups)[0] || "";
      for (const g of Object.keys(groups)) if (groups[g]?.platforms && curId in groups[g].platforms) {
        account = g;
        break;
      }
      const roleDef = devType === "node" ? "server" : devType === "web" ? "client" : "device";
      const addrLabel = devType === "esp32" ? "\u0422\u043E\u043F\u0456\u043A (topicPrefix)" : devType === "web" ? "\u2014" : "URL";
      const html = `<div class="sota-wiz-hint">\u041D\u043E\u0432\u0438\u0439 \u043F\u0440\u0438\u0441\u0442\u0440\u0456\u0439 \u0442\u0438\u043F\u0443 <b>${devType}</b> \u2192 \u0443 \u0440\u0435\u0454\u0441\u0442\u0440 platforms.sa (\u0430\u043A\u0430\u0443\u043D\u0442 \xAB${account}\xBB)</div><div class="sota-wiz"><div class="sota-wiz-row"><label>ID</label><div class="sota-wiz-in"><input data-w="id" placeholder="\u043D\u0430\u043F\u0440. esp32-plc-2"></div></div><div class="sota-wiz-row"><label>\u041D\u0430\u0437\u0432\u0430</label><div class="sota-wiz-in"><input data-w="title" placeholder="\u043D\u0430\u043F\u0440. ESP32 \u21162"></div></div><div class="sota-wiz-row"><label>\u0420\u043E\u043B\u044C</label><div class="sota-wiz-in"><select data-w="role"><option value="device"${roleDef === "device" ? " selected" : ""}>device</option><option value="server"${roleDef === "server" ? " selected" : ""}>server</option><option value="client"${roleDef === "client" ? " selected" : ""}>client</option></select></div></div>` + (devType === "web" ? "" : `<div class="sota-wiz-row"><label>${addrLabel}</label><div class="sota-wiz-in"><input data-w="addr" placeholder="${devType === "esp32" ? "sota/esp32-plc-2" : "http://192.0.2.10"}"></div></div>`) + '</div><div class="sota-wiz-actions"><button class="sota-wiz-cancel">\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438</button><button class="sota-wiz-ok">\u0414\u043E\u0434\u0430\u0442\u0438</button></div>';
      await _S()?.dna?.({ [grp]: { [winId]: { "@c": "c", "@k": "window", main_id: null, title: "\u0414\u043E\u0434\u0430\u0442\u0438 \u043F\u0440\u0438\u0441\u0442\u0440\u0456\u0439", mode: "content", overlay: true, open: true } } });
      await new Promise((r) => setTimeout(r, 50));
      _S()?.pub?.(`${grp}.${winId}.setContent`, { html });
      const win = document.getElementById(`${grp}-${winId}`);
      if (!win) return;
      const close = () => {
        document.getElementById(`${grp}-${winId}`)?.remove();
        _despawn(grp, winId);
      };
      const q = (sel) => win.querySelector(sel);
      const wv = (n) => win.querySelector(`[data-w="${n}"]`)?.value?.trim() || "";
      win.querySelector(".sota-window-close")?.addEventListener("click", close);
      q(".sota-wiz-cancel")?.addEventListener("click", close);
      q(".sota-wiz-ok")?.addEventListener("click", () => {
        const id = wv("id");
        if (!id) {
          win.querySelector('[data-w="id"]')?.focus();
          return;
        }
        const addr = wv("addr");
        const connection = devType === "esp32" ? { transport: "mqtt", topicPrefix: addr || `sota/${id}` } : devType === "node" ? { transport: "ws", url: addr, webdav: addr } : { transport: "in-process" };
        const device = { type: devType, role: wv("role") || roleDef, title: wv("title") || id, connection };
        const val = JSON.parse(JSON.stringify(reg || { groups: {} }));
        if (!val.groups) val.groups = {};
        if (!val.groups[account]) val.groups[account] = { platforms: {} };
        if (!val.groups[account].platforms) val.groups[account].platforms = {};
        val.groups[account].platforms[id] = device;
        const bridge = window.__sotaBridge;
        if (bridge?.send) {
          bridge.send({ cmd: "publish", topic: "platforms", data: { platforms: { reg: { "@c": "u", value: val } } } });
          bridge.send({ cmd: "publish", topic: "main", data: { main: { files: { "@f": "save", group: "platforms" } } } });
        } else console.warn("[inspector] \u043D\u0435\u043C\u0430 __sotaBridge \u2014 \u043D\u0435 \u043C\u043E\u0436\u0443 \u0437\u0430\u043F\u0438\u0441\u0430\u0442\u0438 \u0432 \u0440\u0435\u0454\u0441\u0442\u0440");
        ctx.state.platformsReg = val;
        close();
        render(ctx.state.selectedId);
      });
    }
    ctx.state.render = render;
    ctx.sub(`${targetGroup}.@c`, (env) => {
      if (!env) return;
      for (const _id of Object.keys(env)) {
        if (_id === "editor") {
          const e = env.editor;
          if (e && e["@f"] === "select") {
            render(e.id != null ? String(e.id) : null);
            continue;
          }
          if (e && e["@c"] === "u" && e.nodes && ctx.state.selectedId in e.nodes) {
            const ae = document.activeElement;
            if (!(ae && bodyEl.contains(ae) && ae.matches('input[type="text"],input[type="number"],textarea,[contenteditable="true"]'))) render(ctx.state.selectedId);
          }
          continue;
        }
        const data = _cartToKind(_id, env[_id]);
        if (!data || !data.id || data.id !== ctx.state.selectedId) continue;
        if (data.kind === "despawn") {
          render(null);
          continue;
        }
        if (data.kind === "option") {
          const ae = document.activeElement;
          if (ae && bodyEl.contains(ae) && ae.matches('input[type="text"],input[type="number"],textarea,[contenteditable="true"]')) continue;
          render(ctx.state.selectedId);
        }
      }
    });
    ctx.state.refresh = () => render(ctx.state.selectedId || null);
  },
  setTab(ctx, args) {
    ctx.state.activeTab = args && args.key === "points" ? "points" : "settings";
    ctx.state.refresh?.();
  },
  refresh(ctx) {
    ctx.state.refresh?.();
  }
};
export {};
