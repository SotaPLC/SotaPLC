window.__plcWidth ||= (() => { try { return JSON.parse(localStorage.getItem("plc-widths") || "{}") || {}; } catch (e) { return {}; } })();
const __plcSaveW = () => { try { localStorage.setItem("plc-widths", JSON.stringify(window.__plcWidth)); } catch (e) {   } };
const __plcSide = (i, n) => (i === 0 ? "left" : i === n - 1 ? "right" : "col" + i);
const __plcAll = () => { for (const w of window.__plcWraps || []) if (w.isConnected) w.__plcRelayout?.(); };
function __plcSplit(wrap, a, cb, H, els) {
  const Q = parseFloat(getComputedStyle(wrap).getPropertyValue("--sota-grid")) || 6, have = wrap.__plcSplits ||= {}, seen = new Set();
  a.cols.forEach((c, i) => {
    if (!c || !c.resize || !(cb[i + 1] - cb[i] > 0)) return;
    const id = Object.keys(a.cells).find((k) => (a.cells[k].col || 0) === i && (a.cells[k].colSpan || 1) === 1 && els[k] && els[k].style.display !== "none");
    if (!id) return;
    const last = i === a.cols.length - 1, key = __plcSide(i, a.cols.length);
    let h = have[key];
    if (!h || !h.isConnected) {
      h = have[key] = document.createElement("div");
      h.className = "sota-grid-split";
      h.title = "Тягни — ширина панелі (крок сітки); подвійний клац — типова";
      wrap.appendChild(h);
      h.onpointerdown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        h.setPointerCapture(e.pointerId);
        h.classList.add("drag");
        const x0 = e.clientX, w0 = h.__w;
        h.onpointermove = (m) => {
          const top = Math.floor(wrap.clientWidth * 0.6 / Q) * Q;
          const w = Math.max(Q * Math.ceil(120 / Q), Math.min(top, Math.round((w0 + (last ? x0 - m.clientX : m.clientX - x0)) / Q) * Q));
          if (w !== window.__plcWidth[key]) { window.__plcWidth[key] = w; __plcAll(); }
        };
        h.onpointerup = h.onpointercancel = () => { h.classList.remove("drag"); h.onpointermove = null; __plcSaveW(); };
      };
      h.ondblclick = () => { delete window.__plcWidth[key]; __plcSaveW(); __plcAll(); };
    }
    seen.add(key);
    h.__w = cb[i + 1] - cb[i];
    h.dataset.key = key;
    h.style.display = "";
    h.style.left = ((last ? cb[i] : cb[i + 1]) - 3) + "px";
    h.style.top = "0px";
    h.style.height = H + "px";
  });
  for (const [k, h] of Object.entries(have)) if (!seen.has(k)) h.style.display = "none";
}
const _ICONS = { "monitor": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M3 9a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -9" /><path d="M16 3l-4 4l-4 -4" /></svg>', "laptop": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>', "phone": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M6 5a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-14" /><path d="M11 4h2" /><path d="M12 17v.01" /></svg>', "grid": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M4 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M11 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M18 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M4 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M18 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /></svg>', "layout": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /></svg>', "eye": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" /><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6" /></svg>', "camera": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2" /><path d="M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" /></svg>', "close": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M18 6l-12 12" /><path d="M6 6l12 12" /></svg>', "arrow": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M5 12l14 0" /><path d="M13 18l6 -6" /><path d="M13 6l6 6" /></svg>', "undo": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M9 14l-4 -4l4 -4" /><path d="M5 10h11a4 4 0 1 1 0 8h-1" /></svg>', "redo": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M15 14l4 -4l-4 -4" /><path d="M19 10h-11a4 4 0 1 0 0 8h1" /></svg>', "menu": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M4 6l16 0" /><path d="M4 12l16 0" /><path d="M4 18l16 0" /></svg>', "search": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" /><path d="M21 21l-6 -6" /></svg>', "plus": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M12 5l0 14" /><path d="M5 12l14 0" /></svg>', "check": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M5 12l5 5l10 -10" /></svg>', "save": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M6 4h10l4 4v10a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2" /><path d="M10 14a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" /><path d="M14 4l0 4l-6 0l0 -4" /></svg>', "new": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" /><path d="M12 11l0 6" /><path d="M9 14l6 0" /></svg>', "open": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M5 19l2.757 -7.351a1 1 0 0 1 .936 -.649h12.307a1 1 0 0 1 .986 1.164l-.996 5.211a2 2 0 0 1 -1.964 1.625h-14.026a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v2" /></svg>', "folder": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2" /></svg>', "settings": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065" /><path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" /></svg>', "components": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M3 12l3 3l3 -3l-3 -3l-3 3" /><path d="M15 12l3 3l3 -3l-3 -3l-3 3" /><path d="M9 6l3 3l3 -3l-3 -3l-3 3" /><path d="M9 18l3 3l3 -3l-3 -3l-3 3" /></svg>', "terminal": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M8 9l3 3l-3 3" /><path d="M13 15l3 0" /><path d="M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -12" /></svg>', "keyboard": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M2 8a2 2 0 0 1 2 -2h16a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2l0 -8" /><path d="M6 10l0 .01" /><path d="M10 10l0 .01" /><path d="M14 10l0 .01" /><path d="M18 10l0 .01" /><path d="M6 14l0 .01" /><path d="M18 14l0 .01" /><path d="M10 14l4 .01" /></svg>', "logic": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M3 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2" /><path d="M15 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2" /><path d="M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2" /><path d="M6 15v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1" /><path d="M12 9l0 3" /></svg>', "box": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /></svg>', "output": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M7 12l5 5l-1.5 1.5a3.536 3.536 0 1 1 -5 -5l1.5 -1.5" /><path d="M17 12l-5 -5l1.5 -1.5a3.536 3.536 0 1 1 5 5l-1.5 1.5" /><path d="M3 21l2.5 -2.5" /><path d="M18.5 5.5l2.5 -2.5" /><path d="M10 11l-2 2" /><path d="M13 14l-2 2" /></svg>', "relay": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M3 17h2.397a5 5 0 0 0 4.096 -2.133l.177 -.253m3.66 -5.227l.177 -.254a5 5 0 0 1 4.096 -2.133h3.397" /><path d="M18 4l3 3l-3 3" /><path d="M3 7h2.397a5 5 0 0 1 4.096 2.133l4.014 5.734a5 5 0 0 0 4.096 2.133h3.397" /><path d="M18 20l3 -3l-3 -3" /></svg>', "led": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7" /><path d="M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3" /><path d="M9.7 17l4.6 0" /></svg>', "dimmer": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" /><path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7" /></svg>', "servo": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M12 16h4v4" /><path d="M19.458 11.042c.86 -2.366 .722 -4.58 -.6 -5.9c-2.272 -2.274 -7.185 -1.045 -10.973 2.743c-3.788 3.788 -5.017 8.701 -2.744 10.974c2.227 2.226 6.987 1.093 10.74 -2.515" /></svg>', "motion": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M12 4a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M7 21l3 -4" /><path d="M16 21l-2 -4l-3 -3l1 -6" /><path d="M6 12l2 -3l4 -1l3 3l3 1" /></svg>', "temperature": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M10 13.5a4 4 0 1 0 4 0v-8.5a2 2 0 0 0 -4 0v8.5" /><path d="M10 9l4 0" /></svg>', "browser": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M4 8h16" /><path d="M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12" /><path d="M8 4v4" /></svg>', "server": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>', "bell": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6" /><path d="M9 17v1a3 3 0 0 0 6 0v-1" /></svg>', "help": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" /><path d="M12 17l0 .01" /><path d="M12 13.5a1.5 1.5 0 0 1 1 -1.5a2.6 2.6 0 1 0 -3 -4" /></svg>', "user": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0" /><path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" /></svg>', "pencil": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4" /><path d="M13.5 6.5l4 4" /></svg>', "clock": '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ><path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" /><path d="M12 7v5l3 3" /></svg>' };
window.__sotaIcon = (name) => _ICONS[name] || "";
function _gridSolve(zones, total) {
  const n = zones.length;
  if (n === 0) return [];
  if (n === 1) return [Math.max(0, total)];
  const nats = zones.map((z) => z && z.nat != null ? z.nat : total / n);
  const sum = nats.reduce((a, b) => a + b, 0);
  const factor = sum > 0 ? total / sum : 1;
  const sizes = zones.map((z, i) => {
    const mn = z && z.min != null ? z.min : 0;
    const mx = z && z.max != null ? z.max : Infinity;
    return Math.max(mn, Math.min(mx, nats[i] * factor));
  });
  const diff = total - sizes.reduce((a, b) => a + b, 0);
  if (Math.abs(diff) > 0.5) {
    let fi = diff > 0 ? zones.findIndex((z) => !z || z.max == null) : zones.findIndex((z) => !z || z.min == null);
    if (fi < 0) fi = 0;
    sizes[fi] = Math.max(0, sizes[fi] + diff);
  }
  return sizes;
}
function _gridBounds(sizes) {
  const out = [0];
  let acc = 0;
  for (const s of sizes) {
    acc += s;
    out.push(acc);
  }
  return out;
}
function _buildGridLayout(wrap, grid) {
  wrap.classList.add("sota-grid-host");
  const baseCols = Array.isArray(grid.cols) ? grid.cols : [];
  const baseRows = Array.isArray(grid.rows) ? grid.rows : [];
  const baseCells = grid.cells && typeof grid.cells === "object" ? grid.cells : {};
  const snaps = Array.isArray(grid.snapshots) ? grid.snapshots.slice().filter((s) => s && typeof s.width === "number").sort((a, b) => a.width - b.width) : [];
  const slotIds = new Set(Object.keys(baseCells));
  for (const s of snaps) if (s.cells) for (const k of Object.keys(s.cells)) slotIds.add(k);
  const prev = wrap.__sotaCells || {};
  const els = {};
  for (const slotId of slotIds) {
    let el = prev[slotId];
    if (!el || !el.isConnected) {
      el = document.createElement("div");
      el.id = slotId;
      el.className = "sota-grid-cell";
      wrap.appendChild(el);
    }
    els[slotId] = el;
  }
  for (const id of Object.keys(prev)) if (!slotIds.has(id) && prev[id] && prev[id].isConnected) prev[id].remove();
  wrap.__sotaCells = els;
  function pick(W) {
    for (const s of snaps) if (s.width >= W) return { cols: s.cols || baseCols, rows: s.rows || baseRows, cells: s.cells || baseCells };
    return { cols: baseCols, rows: baseRows, cells: baseCells };
  }
  let _lw = -1, _lh = -1;
  function layout() {
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if (W === _lw && H === _lh) return;
    _lw = W;
    _lh = H;
    const a0 = pick(W), off = window.__plcSides || {};
    const gone = (id) => (off.left && /^app-left(-|$)/.test(id)) || (off.right && /^app-right(-|$)/.test(id));
    const a = { cols: a0.cols.slice(), rows: a0.rows, cells: a0.cells };
    const tab = (c) => (typeof c?.visible === 'string' && c.visible.includes('#') ? c.visible.split('#')[1] : ''), hid = (c) => tab(c) && tab(c) !== wrap.__plcTab, all = Object.values(a0.cells);
    wrap.__plcTabs = new Set(all.map(tab).filter(Boolean));
    if (wrap.__plcTabs.size) { let shut = false; a.rows = a0.rows.map((r, i) => {
      const at = all.filter((c) => (c.row || 0) <= i && i < (c.row || 0) + (c.rowSpan || 1));
      if (at.length) shut = at.every((c) => c.visible === false || hid(c)); else if (i === a0.rows.length - 1) shut = false;
      return shut ? { nat: 0, min: 0, max: 0 } : r; }); } else wrap.__plcTabs = null;
    for (const id of slotIds) if (gone(id) && a.cells[id]) a.cols[a.cells[id].col || 0] = { nat: 0, min: 0, max: 0 };
    for (const id of slotIds) { const c = a.cells[id], k = c && (c.col || 0), w = c && window.__plcWidth[__plcSide(k, a.cols.length)];
      if (w && c && (c.colSpan || 1) === 1 && !gone(id) && a.cols[k] && a.cols[k].resize) a.cols[k] = { ...a.cols[k], nat: w, min: w, max: w }; }
    const cb = _gridBounds(_gridSolve(a.cols, W));
    const lo = a.rows.map((r) => r?.max ?? r?.min ?? 0), free = Math.max(0, H - lo.reduce((x, y) => x + y, 0)), nat = a.rows.map((r) => (r?.max != null ? 0 : r?.nat || 1)), sum = nat.reduce((x, y) => x + y, 0) || 1;
    const rb = _gridBounds(wrap.__plcTabs ? lo.map((x, i) => x + free * nat[i] / sum) : _gridSolve(a.rows, H));
    for (const slotId of slotIds) {
      const c = a.cells[slotId], el = els[slotId], k = el.firstElementChild;
      if (!c || c.visible === false || hid(c) || k?.dataset.grow === undefined) continue;
      const col = c.col || 0, from = Math.min(c.row || 0, rb.length - 1), last = Math.min((c.row || 0) + Math.max(1, c.rowSpan || 1), rb.length - 1);
      const fixed = a.rows.slice(from, last).every((r) => r && r.max != null);
      el.toggleAttribute("data-grows", fixed);
      if (!fixed) continue;
      el.style.display = "";
      el.style.width = (cb[Math.min(col + Math.max(1, c.colSpan || 1), cb.length - 1)] - cb[Math.min(col, cb.length - 1)]) + "px";
      const was = el.style.height;
      el.style.height = "0";
      el.style.paddingBottom = was;
      const m = getComputedStyle(k), more = Math.ceil(k.scrollHeight + parseFloat(m.marginTop) + parseFloat(m.marginBottom)) - (rb[last] - rb[from]);
      el.style.height = was;
      el.style.paddingBottom = "";
      if (more > 0 || k.dataset.grow === "fit") for (let i = last; i < rb.length; i++) rb[i] += more;
      for (let i = last, left = more; left > 0 && i < rb.length - 1; i++) {
        if (a.rows[i]?.max != null || [...slotIds].some((s) => a.cells[s] && a.cells[s].visible !== false && !hid(a.cells[s]) && (a.cells[s].row || 0) === i)) continue;
        const cut = Math.min(left, rb[i + 1] - rb[i]);
        left -= cut;
        for (let k = i + 1; k < rb.length; k++) rb[k] -= cut;
      }
    }
    for (const slotId of slotIds) {
      const c = a.cells[slotId];
      const el = els[slotId];
      if (!c || c.visible === false || gone(slotId) || hid(c)) {
        el.style.display = "none";
        continue;
      }
      el.style.display = "";
      const col = c.col || 0, row = c.row || 0;
      const cs = Math.max(1, c.colSpan || 1), rs = Math.max(1, c.rowSpan || 1);
      const x = cb[Math.min(col, cb.length - 1)] || 0;
      const y = rb[Math.min(row, rb.length - 1)] || 0;
      const x2 = cb[Math.min(col + cs, cb.length - 1)];
      const y2 = rb[Math.min(row + rs, rb.length - 1)];
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.width = Math.max(0, (x2 != null ? x2 : W) - x) + "px";
      el.style.height = Math.max(0, (y2 != null ? y2 : H) - y) + "px";
    }
    __plcSplit(wrap, a, cb, H, els);
  }
  if (wrap.__sotaGridRO) {
    try {
      wrap.__sotaGridRO.disconnect();
    } catch {
    }
  }
  layout();
  (window.__plcWraps ||= new Set()).add(wrap);
  wrap.__plcRelayout = () => { _lw = -1; layout(); };
  const ro = new ResizeObserver(() => layout());
  ro.observe(wrap);
  wrap.__sotaGridRO = ro;
  if (!wrap.__sotaGrow) wrap.addEventListener("sota:size", wrap.__sotaGrow = () => wrap.__plcRelayout());
  return baseCells["app-content"] ? "app-content" : baseCells["content"] ? "content" : Object.keys(baseCells)[0] || `${wrap.id}-content`;
}
;
window.__sotaLayout = function _buildLayout(wrap, o) {
  wrap.classList.add("sota-wrap");
  if (o.z != null) {
    wrap.style.zIndex = String(o.z);
    if (!o.position || o.position === "static") {
      wrap.style.position = "absolute";
      wrap.style.inset = "0";
    }
  }
  if (o.position && o.position !== "static") {
    wrap.style.position = o.position;
    if (o.position === "absolute" || o.position === "fixed") {
      wrap.style.inset = "0";
    }
  }
  if (o.grid && o.grid.cells) return _buildGridLayout(wrap, o.grid);
  const contentId = o.content || `${wrap.id}-content`;
  const hasSides = o.left || o.right;
  if (o.header) {
    const h = document.createElement("div");
    h.id = o.header;
    h.className = "sota-header";
    wrap.appendChild(h);
  }
  if (hasSides) {
    const mid = document.createElement("div");
    mid.className = "sota-mid";
    wrap.appendChild(mid);
    if (o.left) {
      const l = document.createElement("div");
      l.id = o.left;
      l.className = "sota-cell sota-left";
      mid.appendChild(l);
    }
    const c = document.createElement("div");
    c.id = contentId;
    c.className = "sota-cell sota-content";
    mid.appendChild(c);
    if (o.right) {
      const r = document.createElement("div");
      r.id = o.right;
      r.className = "sota-cell sota-right";
      mid.appendChild(r);
    }
  } else {
    const c = document.createElement("div");
    c.id = contentId;
    c.className = "sota-content";
    wrap.appendChild(c);
  }
  if (o.footer) {
    const f = document.createElement("div");
    f.id = o.footer;
    f.className = "sota-footer";
    wrap.appendChild(f);
  }
  return contentId;
};
root.main = {
  insert(ctx) {
    const o = ctx.args;
    if (typeof document === "undefined") {
      ctx.state.address = o.address || "";
      return;
    }
    const wrapId = o.main_id;
    if (!wrapId) {
      ctx.state.address = o.address || "";
      return;
    }
    let wrap = document.getElementById(wrapId);
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = wrapId;
      document.body.appendChild(wrap);
      ctx.dom = wrap;
    }
    const contentId = window.__sotaLayout(wrap, o);
    ctx.state.address = o.address || "";
    ctx.state.contentId = contentId;
    if (o.debug) document.body.classList.add("sota-debug");
  },
  update(ctx, args) {
    if (!args || !("grid" in args)) return;
    const o = ctx.args;
    const wrap = ctx.dom || (o.main_id ? document.getElementById(o.main_id) : null);
    if (wrap && o.grid && o.grid.cells) window.__sotaLayout(wrap, o);
    const sota = window.sota;
    const grp = sota?.list?.(ctx.group) || [];
    for (const inst of grp) {
      if (inst.id === ctx.id) continue;
      const mid = inst.args?.main_id ?? inst.vars?.main_id;
      if (!mid) continue;
      const cell = document.getElementById(mid);
      if (cell && cell.childElementCount === 0) sota.pub(`${ctx.group}.${inst.id}.insert`, null);
    }
  },
  debug(_ctx, args) {
    const on = args?.on;
    if (on === true) document.body.classList.add("sota-debug");
    else if (on === false) document.body.classList.remove("sota-debug");
    else document.body.classList.toggle("sota-debug");
  },
  switchView(ctx, args) {
    const mode = args?.mode ?? args?.key;
    const showLogic = mode ? mode === "logic" : !!args?.checked;
    const sota = window.sota;
    const grid = ctx.args?.grid;
    if (!sota || !grid || !grid.cells) return;
    const next = JSON.parse(JSON.stringify(grid));
    for (const id of Object.keys(next.cells)) {
      if (/^app-(hud|content)-logic(-|$)/.test(id)) next.cells[id].visible = showLogic;
      if (/^app-(hud|content)-visual(-|$)/.test(id)) next.cells[id].visible = !showLogic;
    }
    void sota.dna({ [ctx.group]: { [ctx.id]: { "@c": "u", grid: next } } });
  },
  setLeftView(_ctx, args) {
    const key = args?.key;
    if (key) document.body.dataset.leftview = String(key);
  },
  toggleDrawer(ctx, args) {
    const sota = window.sota;
    const grid = ctx.args?.grid;
    if (!sota || !grid || !grid.cells || !Array.isArray(grid.rows)) return;
    const base = args?.cell || "app-hidden";
    const size = typeof args?.size === "number" ? args.size : 160;
    let cellId = null;
    for (const id of Object.keys(grid.cells)) {
      if (id === base || id.startsWith(base + "-")) {
        cellId = id;
        break;
      }
    }
    if (cellId == null) return;
    const row = grid.cells[cellId].row || 0;
    const next = JSON.parse(JSON.stringify(grid));
    const cur = next.rows[row] && typeof next.rows[row].nat === "number" ? next.rows[row].nat : 0;
    if (cur <= 0) {
      next.rows[row] = { nat: size, min: size, max: size };
      next.cells[cellId].visible = true;
    } else {
      next.rows[row] = { nat: 0, min: 0, max: 0 };
      next.cells[cellId].visible = false;
    }
    void sota.dna({ [ctx.group]: { [ctx.id]: { "@c": "u", grid: next } } });
  },
  openScope(_ctx, args) {
    const group = args?.group;
    if (group) void (window.__sotaOpenScope || _showLevel)(group);
  },
  closeScope() {
    _closeLevel();
  }
};
let CURRENT_LEVEL = null;
const LEVEL_STACK = [];
let _levelBusy = false;
function _syncUrlGroup() {
  try {
    if (typeof window === "undefined" || !window.history?.replaceState) return;
    const g = CURRENT_LEVEL?.dataGroup || "";
    const u = new URL(window.location.href);
    if (g && LEVEL_STACK.length) u.searchParams.set("group", g);
    else u.searchParams.delete("group");
    window.history.replaceState(null, "", u.toString());
  } catch {
  }
}
let _levelTpl = null;
async function _loadLevelTpl() {
  if (_levelTpl) return _levelTpl;
  const sota = window.sota;
  const idx = await sota?.loadRegistry?.();
  const ent = idx?.entities?.find((e) => e.type === "component" && e.name === "main" && (e.platform === "web" || !e.platform));
  if (!ent) throw new Error("main \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E \u0432 INDEX");
  const r = await fetch(new URL(ent.path + "editor.json", new URL("/", location.href)));
  if (!r.ok) throw new Error(`editor.json \u2192 ${r.status}`);
  _levelTpl = await r.json();
  return _levelTpl;
}
async function _showLevel(dataGroup, force = false) {
  const sota = window.sota;
  if (!sota?.list?.(dataGroup)?.length) {
    console.warn(`[main] showLevel: \u0433\u0440\u0443\u043F\u0430 "${dataGroup}" \u043F\u043E\u0440\u043E\u0436\u043D\u044F/\u043D\u0435\u0432\u0456\u0434\u043E\u043C\u0430`);
    return;
  }
  if (!force && CURRENT_LEVEL && CURRENT_LEVEL.dataGroup === dataGroup) return;
  if (_levelBusy) return;
  _levelBusy = true;
  const body = typeof document !== "undefined" ? document.body : null;
  if (body) body.style.visibility = "hidden";
  try {
    let cat;
    try {
      cat = await (window.__sotaLevelTpl ? window.__sotaLevelTpl(dataGroup) : _loadLevelTpl());
    } catch (e) {
      console.warn("[main] showLevel:", e);
      return;
    }
    const proto = cat?.level?.schema || cat?.default_schema?.schema;
    if (!proto || typeof proto !== "object") {
      console.warn("[main] showLevel: no level template");
      return;
    }
    const EDITOR_TYPES =   new Set(["palette", "canvasgrid", "logiceditor", "inspector", "editor"]);
    const SLOT_KEYS = ["main_id", "header", "left", "center", "right", "content", "footer", "anchor_id"];
    const suffix = (s) => `${s}-${dataGroup}`;
    const rebuilt = {};
    for (const oldGroupKey of Object.keys(proto)) {
      const oldG = proto[oldGroupKey];
      const newG = {};
      for (const id of Object.keys(oldG)) {
        if (id === "Sota" || id === "editor") continue;
        const inst = JSON.parse(JSON.stringify(oldG[id]));
        const type = inst["@k"];
        const a = inst;
        for (const k of SLOT_KEYS) if (typeof a[k] === "string" && /^[\w-]+$/.test(a[k])) a[k] = suffix(a[k]);
        const _suffixCells = (cells) => {
          const nc = {};
          for (const cellId of Object.keys(cells)) nc[suffix(cellId)] = cells[cellId];
          return nc;
        };
        if (a.grid && a.grid.cells && typeof a.grid.cells === "object") a.grid.cells = _suffixCells(a.grid.cells);
        if (a.grid && Array.isArray(a.grid.snapshots)) {
          for (const snap of a.grid.snapshots) {
            if (snap && snap.cells && typeof snap.cells === "object") snap.cells = _suffixCells(snap.cells);
          }
        }
        if (a["@l"] && typeof a["@l"] === "object") {
          for (const ln of Object.keys(a["@l"])) {
            const tgt = a["@l"][ln];
            if (Array.isArray(tgt) && tgt[2] && typeof tgt[2].cell === "string") tgt[2] = { ...tgt[2], cell: suffix(tgt[2].cell) };
          }
        }
        if (EDITOR_TYPES.has(type)) a.target_group = dataGroup;
        if (type === "main") {
          a.bridge = [`${dataGroup}.@c`];
          a.address = dataGroup;
        }
        newG[id] = inst;
      }
      rebuilt[`scope_${dataGroup}_${oldGroupKey}`] = newG;
    }
    const prev = CURRENT_LEVEL;
    if (prev) for (const gk of prev.viewGroupKeys) await sota?.unload?.(gk);
    for (const b of Array.from(document.querySelectorAll('[data-sota-scope="back"]'))) b.remove();
    try {
      for (const gk of Object.keys(rebuilt)) {
        const ids = Object.keys(rebuilt[gk]).sort((x, y) => x === "main" ? -1 : y === "main" ? 1 : 0);
        for (const iid of ids) await sota.dna({ [gk]: { [iid]: rebuilt[gk][iid] } });
      }
    } catch (err) {
      console.error("[main] showLevel: build failed", err);
      return;
    }
    if (prev && prev.dataGroup !== dataGroup && LEVEL_STACK[LEVEL_STACK.length - 1] !== prev.dataGroup && (!window.__sotaIsChild || window.__sotaIsChild(dataGroup, prev.dataGroup))) LEVEL_STACK.push(prev.dataGroup);
    CURRENT_LEVEL = { dataGroup, viewGroupKeys: Object.keys(rebuilt) };
    const parent = LEVEL_STACK[LEVEL_STACK.length - 1];
    if (parent) {
      for (const slot of ["tbL-left", "tbV-left", "tb-left"]) {
        const host = document.getElementById(suffix(slot));
        if (!host) continue;
        const back = document.createElement("button");
        back.dataset.sotaScope = "back";
        back.className = "sota-scope-back";
        back.title = `\u2190 ${parent}`;
        back.textContent = "\u2190";
        back.addEventListener("click", () => {
          _closeLevel();
        });
        host.insertBefore(back, host.firstChild);
      }
    }
    _syncUrlGroup();
  } finally {
    if (body) body.style.visibility = "";
    _levelBusy = false;
  }
}
function _closeLevel() {
  const parent = LEVEL_STACK.pop();
  if (parent) void _showLevel(parent);
}
;
window.__sotaOpenScope = _showLevel;
window.__sotaShowLevel = _showLevel;
window.__sotaCloseScope = _closeLevel;
export {};
