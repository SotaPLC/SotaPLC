# Reader of the class table.
import importlib.util
import json
import pickle
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("sota_table_block", HERE / "block.py")
block = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(block)

FILE = "table.sa"
TOP = ("version", "format", "canon", "varint")
PACKET = ("open", "close", "before")
HEAD = TOP + PACKET
SCHEMA = {
    "part": ("part", ("name", "from", "to", "what", "note", "sota_top", "size"), ("reserve", "class", "block"),
             ("name", "from", "to", "what", "reserve", "class", "sota_top", "block", "size", "note")),
    "retired": ("retired", ("id", "name", "since", "read", "class"), (), None),
    "organ": ("kernel", ("id", "name"), ("fields",), None),
    "tag": ("value", ("tag", "name", "then", "from", "to", "value"), (), ("tag", "from", "to", "name", "then", "value")),
    "sort": ("sort", ("id", "name", "note"), (), None),
    "sel": ("sel", ("id", "name", "note"), (), None),
    "reason": ("reason", ("id", "name", "note"), (), None),
    "platform": ("platform", ("id", "name", "note"), (), None),
    "contour": ("contour", ("id", "name", "note", "carrier", "reply"), (), None),
    "cls": ("class", ("id", "new", "name", "platform", "why", "sota", "cfg", "builtin", "sub", "only", "module", "link", "data", "base"),
            ("on", "slots", "points", "events", "secret", "needs", "hiasm"),
            ("id", "new", "name", "platform", "on", "cfg", "only", "module", "why", "secret", "builtin", "link", "sub", "slots",
             "points", "events", "sota", "hiasm", "needs", "data", "base")),
}
ELEM = ("of", "value", "key")
NAMES = ("table", *SCHEMA, "elem")
SLOTS = {"table": HEAD, **{n: s[1] for n, s in SCHEMA.items()}, "elem": ELEM}
ORDER = ("part", "retired", "packet", "kernel", "value", "sort", "sel", "reason", "contour", "platform", "class")
_BY_SECTION = {s[0]: n for n, s in SCHEMA.items()}
_IDX = {n: -1 - k for k, n in enumerate(NAMES)}

class Refuse(ValueError):
    pass

def path(where=None):
    if where is None:
        return HERE / FILE
    own = Path(where) / FILE
    return own if own.is_file() else Path(where) / "table" / FILE

def _keys(name):
    _, slots, nested, order = SCHEMA[name]
    return order or slots + nested

def parse(src, where=FILE):
    at = []
    recs = block.parse(src, where, _IDX, at, Refuse)
    head, rows, row, rname = None, {s: [] for s in ORDER if s != "packet"}, None, None
    for n, r in zip(at, recs):
        def bad(why):
            raise Refuse(f"{where}:{n}: {why}")
        if r[0] != "CLASS":
            bad(f"у таблиці лише записи класів, а тут {r[0]}")
        if r[1] >= 0:
            bad(f"клас таблиці названо числом {r[1]}, а не іменем")
        name, vals = NAMES[-1 - r[1]], {}
        for k, v in r[2]:
            if k >= len(SLOTS[name]):
                bad(f"у класу {name} немає слота {k}")
            if SLOTS[name][k] in vals:
                bad(f"слот {k} класу {name} двічі")
            if v is None or not isinstance(v, (bool, int, str)):
                bad(f"значення слота {k} — не ціле, не рядок і не так/ні")
            vals[SLOTS[name][k]] = v
        if head is None:
            if name != "table":
                bad("таблиця починається записом table")
            head = vals
        elif name == "table":
            bad("запис table — один і перший")
        elif name == "elem":
            if row is None:
                bad("elem без рядка-власника")
            of = vals.get("of")
            if of not in SCHEMA[rname][2]:
                bad(f"elem: у класу {rname} немає переліку «{of}»")
            if "key" in vals:
                if "value" not in vals or not isinstance(row.setdefault(of, {}), dict):
                    bad(f"elem: «{of}» — перелік, а не словник, або key без value")
                if vals["key"] in row[of]:
                    bad(f"elem: ключ «{vals['key']}» у «{of}» двічі")
                row[of][vals["key"]] = vals["value"]
            elif not isinstance(row.setdefault(of, []), list):
                bad(f"elem: «{of}» — словник, елемент без key")
            elif "value" in vals:
                row[of].append(vals["value"])
        else:
            row, rname = vals, name
            rows[SCHEMA[name][0]].append(row)
    if head is None:
        raise Refuse(f"{where}: таблиця починається записом table, а записів немає")
    out = {k: head[k] for k in TOP if k in head}
    for s in ORDER:
        if s == "packet":
            if any(k in head for k in PACKET):
                out[s] = {k: head[k] for k in PACKET if k in head}
        else:
            keys = _keys(_BY_SECTION[s])
            out[s] = [{k: r[k] for k in keys if k in r} for r in rows[s]]
    return out

_READ = {}

def load(where=None):
    p = path(where)
    try:
        st = p.stat()
        mark = (st.st_mtime_ns, st.st_size, st.st_ino)
        hit = _READ.get(str(p))
        if hit and hit[0] == mark:
            return pickle.loads(hit[1])
        src = p.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as e:
        raise Refuse(f"таблиці немає: {p}") from e
    try:
        t = parse(src, str(p))
    except Refuse as e:
        raise Refuse(f"таблицю не розібрати: {e}") from e
    _READ[str(p)] = (mark, pickle.dumps(t))
    return t

def _v(v):
    return json.dumps(v, ensure_ascii=False)

def _line(name, vals):
    return f"CLASS {name}" + "".join(f" {k}={_v(vals[s])}" for k, s in enumerate(SLOTS[name]) if s in vals)

def _scalar(v, at):
    if isinstance(v, bool) or isinstance(v, str) or (isinstance(v, int) and -2147483648 <= v <= 2147483647):
        return v
    raise Refuse(f"{at}: значення — лише ціле, рядок чи так/ні, а тут {v!r}")

def text(table):
    if not isinstance(table, dict):
        raise Refuse("таблиця — не словник")
    for k in table:
        if k not in TOP and k not in ORDER:
            raise Refuse(f"ключа верху {k} немає серед розділів таблиці")
    packet = table.get("packet", {})
    if not isinstance(packet, dict) or any(k not in PACKET for k in packet):
        raise Refuse("packet: ключі — лише open, close, before")
    head = {**{k: _scalar(table[k], k) for k in TOP if k in table}, **{k: _scalar(v, f"packet.{k}") for k, v in packet.items()}}
    out = ["# Таблиця номерів блочного формату — текст записів.",
           "# Пише table.py save(); руками не правити. Читати — table.load() / load() з table.mjs; людині — table.py --json.",
           _line("table", head)]
    for s in ORDER:
        if s == "packet":
            continue
        name = _BY_SECTION[s]
        _, slots, nested, _ = SCHEMA[name]
        rows = table.get(s, [])
        if not isinstance(rows, list):
            raise Refuse(f"{s}: розділ — не перелік")
        out += ["", f"# {s}"]
        for i, r in enumerate(rows):
            at = f"{s}[{i}]"
            if not isinstance(r, dict):
                raise Refuse(f"{at}: рядок — не словник")
            for k, v in r.items():
                if k in slots:
                    _scalar(v, f"{at}.{k}")
                elif k not in nested:
                    raise Refuse(f"{at}: ключа {k} немає серед слотів класу {name}")
                elif not isinstance(v, (list, dict)) or (isinstance(v, dict) and not v):
                    raise Refuse(f"{at}.{k}: перелік чи непорожній словник, а тут {v!r}")
            if name == "cls" and i:
                out.append("")
            out.append(_line(name, r))
            for k in _keys(name):
                v = r.get(k) if k in nested else None
                if isinstance(v, dict):
                    out += [_line("elem", {"of": k, "value": _scalar(x, f"{at}.{k}.{key}"), "key": key}) for key, x in v.items()]
                elif isinstance(v, list):
                    out += [_line("elem", {"of": k, "value": _scalar(x, f"{at}.{k}[{j}]")}) for j, x in enumerate(v)] or [_line("elem", {"of": k})]
    return "\n".join(out) + "\n"

def save(table, where=None):
    src = text(table)
    p = path(where)
    back = parse(src, str(p))
    if back != {**{s: [] for s in ORDER if s != "packet"}, **table}:
        raise Refuse(f"{p}: записане читається не тим самим словником — таблицю не змінено")
    p.parent.mkdir(parents=True, exist_ok=True)
    _READ.pop(str(p), None)
    p.write_text(src, encoding="utf-8")
    return p

if __name__ == "__main__":
    a = sys.argv[1:]
    try:
        if a[:1] == ["--from-json"] and len(a) in (2, 3):
            print(f"записано {save(json.loads(Path(a[1]).read_text(encoding='utf-8')), a[2] if len(a) == 3 else None)}")
        elif a == ["--json"]:
            print(json.dumps(load(), ensure_ascii=False, indent=1))
        elif not a:
            t = load()
            print(f"таблиця {path()}: версія {t.get('version')}, розділів {len(t)}, класів {len(t.get('class', []))}")
        else:
            print(__doc__)
            sys.exit(3)
    except (Refuse, OSError, ValueError) as e:
        print(f"❌ {e}")
        sys.exit(1)
