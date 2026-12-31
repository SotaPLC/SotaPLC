# Descriptions of boards and components as records.
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE.parent
sys.path.append(str(HERE))
import table as sota_table
sys.path.insert(0, str(HERE))
import block

_T = sota_table.load()["class"]
NAMES = ("desc", "file", "point", "option", "field", "variant", "item")
CL = {c["name"]: c for c in _T if c["platform"] == "web" and c["name"] in NAMES}
ID = {n: CL[n]["id"] for n in NAMES}
BY_ID = {v: k for k, v in ID.items()}
SLOT = {n: {s: k for k, s in enumerate(CL[n]["slots"])} for n in NAMES}
SIDES = ("L", "R", "T", "B")
OPEN = {dict: "{", list: "["}
BOARD = ("board", "port", "kit", "has", "proto", "chan")
BCL = {c["name"]: c for c in _T if c["platform"] == "web" and c["name"] in BOARD}
BSLOT = {n: {s: k for k, s in enumerate(BCL[n]["slots"])} for n in BOARD}
BBY_ID = {BCL[n]["id"]: n for n in BOARD}
CAN = ("out", "in", "pwm", "bus", "rgb", "adc", "epd")
KITS = ("plugs", "web", "without")

class Refuse(ValueError):
    pass

def _scalar(v):
    return v is None or isinstance(v, (bool, int, str))

def _check(v, at):
    if isinstance(v, float):
        raise Refuse(f"{at}: дробове")
    if isinstance(v, int) and not isinstance(v, bool) and not -2147483648 <= v <= 2147483647:
        raise Refuse(f"{at}: ціле поза межами")
    return v

def records(obj, where="опис", kind=None):
    if kind == "board":
        return board_records(obj, where)
    out, n = [], [0]

    def cls(name, pairs, parent=None):
        out.append(("CLASS", ID[name], [(SLOT[name][k], v) for k, v in pairs]))
        n[0] += 1
        if parent:
            out.append(("WIRE", 0, parent, 0, n[0], 0))
        return n[0]

    def item(key, v, parent, at):
        p = [] if key is None else [("key", key)]
        if _scalar(v) or isinstance(v, float):
            return cls("item", p + [("value", _check(v, at))], parent)
        me = cls("item", p + [("kind", OPEN[type(v)])], parent)
        for k, x in (v.items() if isinstance(v, dict) else enumerate(v)):
            item(k if isinstance(v, dict) else None, x, me, f"{at}.{k}" if isinstance(v, dict) else f"{at}[{k}]")
        return me

    if not isinstance(obj, dict):
        raise Refuse(f"{where}: опис — не словник")
    head = [(k, _check(v, f"{where}: {k}")) for k, v in obj.items() if k in SLOT["desc"] and (_scalar(v) or isinstance(v, float))]
    me = cls("desc", head)
    done = {k for k, _ in head}
    for lst in ("files", "lazy"):
        if isinstance(obj.get(lst), list) and all(isinstance(x, str) for x in obj[lst]):
            done.add(lst)
            for x in obj[lst]:
                cls("file", [("name", x)] + ([("list", lst)] if lst != "files" else []))
    if isinstance(obj.get("option"), dict):
        done.add("option")
        for k, v in obj["option"].items():
            at = f"{where}: option.{k}"
            if _scalar(v) or isinstance(v, float):
                cls("option", [("key", k), ("value", _check(v, at))])
            else:
                o = cls("option", [("key", k), ("kind", OPEN[type(v)])])
                for kk, x in (v.items() if isinstance(v, dict) else enumerate(v)):
                    item(kk if isinstance(v, dict) else None, x, o, f"{at}.{kk}" if isinstance(v, dict) else f"{at}[{kk}]")
    if isinstance(obj.get("points"), dict):
        done.add("points")
        bad = set(obj["points"]) - set(SIDES)
        if bad:
            raise Refuse(f"{where}: points: бік {sorted(bad)}")
        for s in SIDES:
            for i, p in enumerate(obj["points"].get(s) or []):
                at = f"{where}: points.{s}[{i}]"
                if not isinstance(p, dict) or set(p) - {"name", "type", "visible"} or "name" not in p:
                    raise Refuse(f"{at}: точка з чужим ключем чи без імені")
                cls("point", [("side", s)] + [(k, _check(p[k], at)) for k in ("name", "type", "visible") if k in p])
    if isinstance(obj.get("fields"), dict):
        done.add("fields")
        for k, f in obj["fields"].items():
            at = f"{where}: fields.{k}"
            if not isinstance(f, dict):
                raise Refuse(f"{at}: поле — не словник")
            slots = [(x, _check(v, f"{at}.{x}")) for x, v in f.items() if x in SLOT["field"] and x != "key" and (_scalar(v) or isinstance(v, float))]
            me_f = cls("field", [("key", k)] + slots)
            used = {x for x, _ in slots}
            opts = f.get("options")
            if isinstance(opts, list) and opts and all(isinstance(o, str) or isinstance(o, dict) for o in opts):
                used.add("options")
                for i, o in enumerate(opts):
                    if isinstance(o, str):
                        cls("variant", [("value", o)], me_f)
                    elif set(o) - {"value", "label"} or "value" not in o:
                        raise Refuse(f"{at}.options[{i}]: варіант з чужим ключем чи без значення")
                    else:
                        cls("variant", [(x, _check(o[x], f"{at}.options[{i}]")) for x in ("value", "label") if x in o], me_f)
            for x, v in f.items():
                if x not in used:
                    item(x, v, me_f, f"{at}.{x}")
    for k, v in obj.items():
        if k not in done:
            item(k, v, me, f"{where}: {k}")
    return out

_WEB = {c["id"]: c["name"] for c in _T if c["platform"] == "web"}
_WEB_ID = {v: k for k, v in _WEB.items()}

def _str(s):
    return '"' + "".join("\\" + c if c in '"\\' else "\\u%04x" % ord(c) if ord(c) < 0x20 or ord(c) == 0x7F else c for c in s) + '"'

def _tv(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, (bytes, str)):
        return _str(_v(v))
    if isinstance(v, tuple) and v[0] == "#":
        return "#" + str(v[1])
    raise Refuse(f"значення, якого текст опису не несе: {v!r}")

def text(recs):
    out = []
    for k, r in enumerate(recs):
        op = r[0]
        if op == "main":
            if k == 0 and r[2] is not None:
                continue
            out.append(f"main {_tv(r[1])} {_tv(r[2])} {r[3]}")
        elif op == "CLASS":
            out.append(f"CLASS {_WEB.get(r[1], r[1])}" + "".join(f" {s}={_tv(v)}" for s, v in r[2]))
        elif op == "CHANGE":
            out.append(f"CHANGE #{r[1]}" + "".join(f" {s}={_tv(v)}" for s, v in r[2]))
        elif op == "WIRE":
            out.append(f"WIRE {'v' if r[1] else 'l'} #{r[2]} .{r[3]} #{r[4]} .{r[5]}")
        elif op == "UNMAKE":
            out.append(f"UNMAKE #{r[1]}")
        else:
            raise Refuse(f"запис, якого текст опису не несе: {op}")
    return "\n".join(out) + "\n"

def parse(src, where="conf.sa", at=None):
    return block.parse(src, where, _WEB_ID, at, Refuse)

def pack(name, recs):
    return block.enc(("main", None, name, 1), *recs)

def _v(x):
    return x.decode() if isinstance(x, bytes) else x

def by_class(recs):
    out, cur = {}, None
    for r in recs:
        if r[0] == "main":
            cur = None
            if r[2] is not None:
                out[_v(r[2])] = cur = []
        elif cur is not None:
            cur.append(r)
    return out

def obj(recs, kind, where="опис"):
    if kind == "board":
        return board_obj(recs, where)
    nodes, kids, parent = [], {}, {}
    for r in recs:
        if r[0] == "CLASS":
            name = BY_ID.get(r[1])
            if name is None:
                raise Refuse(f"#{len(nodes) + 1}: клас {r[1]} — не клас-опис")
            nodes.append((name, {CL[name]["slots"][k]: _v(v) for k, v in r[2]}))
        elif r[0] == "WIRE":
            kids.setdefault(r[2], []).append(r[4])
            parent[r[4]] = r[2]
        elif r[0] != "main":
            raise Refuse(f"запис {r[0]} в описі")
    if not nodes or nodes[0][0] != "desc":
        raise Refuse("перший запис — не голова desc")

    def build(ref):
        name, s = nodes[ref - 1]
        if "kind" not in s:
            return s.get("value")
        ch = sorted(kids.get(ref, []))
        if s["kind"] == "[":
            return [build(c) for c in ch]
        return {nodes[c - 1][1]["key"]: build(c) for c in ch}

    out = dict(nodes[0][1])
    if kind == "conf":
        out.update(files=[], option={}, points={s: [] for s in SIDES})
    else:
        out["fields"] = {}
    for ref in range(2, len(nodes) + 1):
        if parent.get(ref, 1) != 1:
            continue
        name, s = nodes[ref - 1]
        if name == "file":
            out.setdefault(s.get("list", "files"), []).append(s["name"])
        elif name == "option":
            out.setdefault("option", {})[s["key"]] = build(ref) if "kind" in s else s.get("value")
        elif name == "point":
            p = {k: s[k] for k in ("name", "type", "visible") if k in s}
            out.setdefault("points", {}).setdefault(s["side"], []).append(p)
        elif name == "field":
            f = {k: v for k, v in s.items() if k != "key"}
            for c in sorted(kids.get(ref, [])):
                cn, cs = nodes[c - 1]
                if cn == "variant":
                    f.setdefault("options", []).append(cs["value"] if set(cs) == {"value"} else dict(cs))
                else:
                    f[cs["key"]] = build(c)
            out.setdefault("fields", {})[s["key"]] = f
        elif name == "item":
            out[s["key"]] = build(ref)
        else:
            raise Refuse(f"#{ref}: {name} без власника")
    return out

def _want(v, types, at, what):
    if isinstance(v, float):
        raise Refuse(f"{at}: дробове")
    if not isinstance(v, types) or (bool not in types and isinstance(v, bool)):
        raise Refuse(f"{at}: {what}")
    return _check(v, at)

def board_records(o, where="плата"):
    if not isinstance(o, dict):
        raise Refuse(f"{where}: опис плати — не словник")
    S = (str,)
    head = []
    for k in o:
        if k not in ("board", "title", "short", "brand", "platform", "about", "ports", "memory", "budget", "kit"):
            raise Refuse(f"{where}: {k} — ключ поза слотами")
    for k in ("board", "title", "short", "brand", "platform"):
        if k in o:
            head.append((k, _want(o[k], S, f"{where}: {k}", "не рядок")))
    m = o.get("memory")
    if m is not None:
        if not isinstance(m, dict):
            raise Refuse(f"{where}: memory — не словник")
        for k in m:
            if k not in ("heap", "block"):
                raise Refuse(f"{where}: memory.{k} — ключ поза слотами")
            head.append((k, _want(m[k], (int,), f"{where}: memory.{k}", "не ціле")))
    if "about" in o:
        head.append(("about", _want(o["about"], S, f"{where}: about", "не рядок")))
    bg = o.get("budget")
    if bg is not None:
        if not isinstance(bg, dict) or not bg:
            raise Refuse(f"{where}: budget — не словник чи порожній")
        for k in bg:
            if k not in ("docs", "core", "why"):
                raise Refuse(f"{where}: budget.{k} — ключ поза слотами")
            head.append((k, bg[k] if bg[k] is None and k != "why" else _want(bg[k], S if k == "why" else (int,), f"{where}: budget.{k}", "не того виду")))
    kit = o.get("kit")
    if kit is not None:
        if not isinstance(kit, dict):
            raise Refuse(f"{where}: kit — не словник")
        head.append(("kit", True))
    head.sort(key=lambda p: BSLOT["board"][p[0]])
    out = [("CLASS", BCL["board"]["id"], [(BSLOT["board"][k], v) for k, v in head])]
    ports = o.get("ports", [])
    if not isinstance(ports, list):
        raise Refuse(f"{where}: ports — не перелік")
    for i, pt in enumerate(ports):
        at = f"{where}: ports[{i}]"
        if not isinstance(pt, dict) or "name" not in pt:
            raise Refuse(f"{at}: порт — не словник чи без назви")
        pr = []
        for k, v in pt.items():
            if k == "can":
                if not isinstance(v, list):
                    raise Refuse(f"{at}.can: не перелік")
                bits = 0
                for c in v:
                    if c not in CAN:
                        raise Refuse(f"{at}.can: {c} — невідоме вміння")
                    bits |= 1 << CAN.index(c)
                pr.append(("can", bits))
            elif k in ("name", "about"):
                pr.append((k, _want(v, S, f"{at}.{k}", "не рядок")))
            elif k == "pin":
                pr.append((k, _want(v, (int,), f"{at}.pin", "не ціле")))
            elif k in ("inv", "share"):
                pr.append((k, _want(v, (bool,), f"{at}.{k}", "не так / ні")))
            else:
                raise Refuse(f"{at}.{k} — ключ поза слотами")
        pr.sort(key=lambda p: BSLOT["port"][p[0]])
        out.append(("CLASS", BCL["port"]["id"], [(BSLOT["port"][k], v) for k, v in pr]))
    for j, lst in enumerate(KITS):
        for x in (kit or {}).get(lst, []):
            out.append(("CLASS", BCL["kit"]["id"], [(0, _want(x, S, f"{where}: kit.{lst}", "не рядок"))] + ([(1, j)] if j else [])))
    for k in kit or {}:
        if k not in KITS or not isinstance(kit[k], list):
            raise Refuse(f"{where}: kit.{k} — ключ поза слотами чи не перелік")
    return out

def board_obj(recs, where="плата", device=False):
    rows = []
    for r in recs:
        if r[0] == "main":
            continue
        if r[0] == "WIRE":
            raise Refuse(f"{where}: дріт в описі плати")
        if r[0] != "CLASS" or r[1] not in BBY_ID:
            raise Refuse(f"{where}: клас {_WEB.get(r[1], r[1]) if r[0] == 'CLASS' else r[0]} — не з опису плати")
        n = BBY_ID[r[1]]
        rows.append((n, {BCL[n]["slots"][k]: _v(v) for k, v in r[2]}))
        if not device and (n in ("has", "proto", "chan") or "relay" in rows[-1][1]):
            raise Refuse(f"{where}: relay і has (і proto, chan) — лише у відповіді ядра (QUERY 2), не в описі плати")
    if not rows or rows[0][0] != "board" or any(n == "board" for n, _ in rows[1:]):
        raise Refuse(f"{where}: перший запис — не голова board (чи голів кілька)")
    h = rows[0][1]
    out = {k: h[k] for k in ("board", "title", "short", "brand", "platform", "about") if k in h}
    out["ports"] = []
    for n, s in rows[1:]:
        if n == "port":
            pt = {}
            for k in ("name", "pin", "can", "inv", "share", "about"):
                if k in s:
                    pt[k] = [c for i, c in enumerate(CAN) if s[k] >> i & 1] if k == "can" else s[k]
            out["ports"].append(pt)
    if "heap" in h or "block" in h:
        out["memory"] = {k: h[k] for k in ("heap", "block") if k in h}
    if any(k in h for k in ("docs", "core", "why")):
        out["budget"] = {k: h[k] for k in ("docs", "core", "why") if k in h}
    kits = [(s.get("list", 0), s["name"]) for n, s in rows[1:] if n == "kit"]
    if h.get("kit") or kits:
        kit = {"plugs": [], "web": []}
        for j, x in kits:
            kit.setdefault(KITS[j], []).append(x)
        out["kit"] = kit
    if "relay" in h:
        out["relay"] = h["relay"]
    cls = [s["class"] for n, s in rows if n == "has"]
    if cls:
        out["classes"] = cls
    for k in ("proto", "chan"):
        got = [s for n, s in rows if n == k]
        if got:
            out[k] = got
    return out

def board_flash(o):
    o = board_obj(board_records(o))
    o.pop("about", None)
    o.pop("budget", None)
    for pt in o.get("ports", []):
        pt.pop("about", None)
    return board_records(o)

def boards():
    return sorted({f.parent for f in DATA.glob("*/board.sa")} | {f.parent for f in DATA.glob("*/board.json")})

def load(folder, kind):
    folder = Path(folder)
    sa, js = folder / f"{kind}.sa", folder / f"{kind}.json"
    o = None
    if sa.is_file():
        o = obj(parse(sa.read_text(encoding="utf-8"), f"{folder.name}/{kind}.sa"), kind, f"{folder.name}/{kind}.sa")
    elif js.is_file():
        o = json.loads(js.read_text(encoding="utf-8"))
    if kind == "edit" and isinstance(o, dict):
        for k in BUILD:
            o.pop(k, None)
    return o

BUILD = ("level", "market", "scheme")

def own(folder, key):
    if key not in BUILD:
        raise Refuse(f"own: ключ «{key}» — не ключ збирання ({', '.join(BUILD)}); звичайні ключі опису читає load")
    folder = Path(folder)
    sa = folder / "edit.sa"
    if not sa.is_file():
        return None
    return obj(parse(sa.read_text(encoding="utf-8"), f"{folder.name}/edit.sa"), "edit", f"{folder.name}/edit.sa").get(key)

def same(a, b, path=()):
    if isinstance(a, dict) and isinstance(b, dict):
        free = (len(path) == 0 or (len(path) >= 2 and path[-2] == "fields") or "points" in path
                or path[-2:] == ("options", "[]"))
        if not free and list(a) != list(b):
            return False
        return set(a) == set(b) and all(same(a[k], b[k], path + (k,)) for k in a)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(same(x, y, path + ("[]",)) for x, y in zip(a, b))
    return type(a) is type(b) and a == b

def canon(o, kind):
    if kind == "conf" and isinstance(o.get("points"), dict):
        o = dict(o, points={s: o["points"].get(s, []) for s in SIDES})
    return o

def files():
    out = []
    for k in ("conf", "edit"):
        sa = sorted(DATA.glob(f"*/{k}.sa"))
        out += sa + [f for f in sorted(DATA.glob(f"*/{k}.json")) if not (f.parent / f"{k}.sa").exists()]
    return out

def convert(f):
    kind, o = f.stem, json.loads(f.read_text(encoding="utf-8"))
    t = text(records(o, f"{f.parent.name}/{f.name}"))
    if not same(canon(o, kind), obj(parse(t, f"{f.parent.name}/{kind}.sa"), kind)):
        raise Refuse(f"{f.parent.name}/{f.name}: після тексту зміст інший")
    (f.parent / f"{kind}.sa").write_text(t, encoding="utf-8")
    f.unlink()

def main(a):
    if a[:1] == ["--check"]:
        bad = 0
        for f in files():
            kind = f.stem
            try:
                o = load(f.parent, kind) if f.suffix == ".sa" else json.loads(f.read_text(encoding="utf-8"))
                b = pack(f.parent.name, records(o, f"{f.parent.name}/{f.name}"))
                back = obj(block.dec(b), kind)
                ok = same(canon(o, kind), back)
            except Refuse as e:
                ok, back = False, str(e)
            if not ok:
                bad += 1
                print("❌", f.relative_to(DATA), str(back)[:300])
        print(f"описи записами: файлів {len(files())}, розбіжностей {bad}")
        return 1 if bad else 0
    if a[:1] == ["--convert"]:
        todo = [Path(x) for x in a[1:]] or [f for f in files() if f.suffix == ".json"]
        bad = 0
        for f in todo:
            try:
                convert(f)
            except Refuse as e:
                bad += 1
                print("❌", e)
        print(f"перетворено {len(todo) - bad} з {len(todo)}")
        return 1 if bad else 0
    if a[:1] in (["--json"], ["--flash"]) and len(a) == 2:
        o = load(Path(a[1]), "board")
        if o is None:
            print(f"у {a[1]} немає board.sa", file=sys.stderr)
            return 1
        print(block.enc(*board_flash(o)).hex() if a[0] == "--flash" else json.dumps(o, ensure_ascii=False, indent=1))
        return 0
    if a[:1] == ["--convert-board"]:
        bad = 0
        for d in [Path(x) for x in a[1:]] or boards():
            f = d / "board.json"
            if not f.is_file():
                continue
            try:
                o = json.loads(f.read_text(encoding="utf-8"))
                tx = text(board_records(o, f"{d.name}/board.json"))
                bk = board_obj(parse(tx, f"{d.name}/board.sa"), f"{d.name}/board.sa")
                want = json.loads(json.dumps(o))
                for pt in want.get("ports", []):
                    if "can" in pt:
                        pt["can"] = sorted(pt["can"], key=CAN.index)
                if bk != want or list(bk) != list(want):
                    raise Refuse(f"{d.name}: після тексту зміст інший")
                (d / "board.sa").write_text(tx, encoding="utf-8")
                f.unlink()
                print("✅", d.name, o.get("board"))
            except Refuse as e:
                bad += 1
                print("❌", e)
        return 1 if bad else 0
    if len(a) == 1:
        f = Path(a[0])
        sys.stdout.write(text(records(json.loads(f.read_text(encoding="utf-8")), f.name)))
        return 0
    print(__doc__)
    return 3

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
