root.console = {
  insert(ctx) {
    if (ctx.state.hooked) return;
    ctx.state.hooked = true;
    const o = ctx.args || {};
    const mailbox = String(o.address || "console");
    const buf = [];
    ctx.state.pending = () => buf.length;
    const send = () => {
      const b = window.__sotaBridge;
      if (!b || typeof b.send !== "function") return;
      while (buf.length) {
        try {
          b.send({ cmd: "publish", topic: mailbox, data: buf.shift() });
        } catch {
        }
      }
    };
    const emit = (level, parts) => {
      let msg = "";
      try {
        msg = parts.map(
          (a) => typeof a === "string" ? a : a && a.stack ? String(a.stack) : (() => {
            try {
              return JSON.stringify(a);
            } catch {
              return String(a);
            }
          })()
        ).join(" ").slice(0, 4e3);
      } catch {
        msg = "[unserializable]";
      }
      buf.push({ level, msg, ts: Date.now(), url: typeof location !== "undefined" && location.href || "" });
      if (buf.length > 300) buf.shift();
      send();
    };
    const c = window.console;
    const oErr = c.error, oWarn = c.warn;
    c.error = (...a) => {
      emit("error", a);
      try {
        oErr.apply(c, a);
      } catch {
      }
    };
    c.warn = (...a) => {
      emit("warn", a);
      try {
        oWarn.apply(c, a);
      } catch {
      }
    };
    const onErr = (e) => emit("uncaught", [(e?.message || "error") + " @ " + (e?.filename || "") + ":" + (e?.lineno || 0)]);
    const onRej = (e) => emit("rejection", [String(e?.reason?.stack || e?.reason || "rejection")]);
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    ctx.state.flush = setInterval(send, 1500);
    ctx.state.cleanup = () => {
      clearInterval(ctx.state.flush);
      c.error = oErr;
      c.warn = oWarn;
      window.removeEventListener("error", onErr);
      window.removeEventListener("unhandledrejection", onRej);
    };
  }
};
export {};
