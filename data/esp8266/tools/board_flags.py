# Board description to compiler flags; called by CMake.
import re
import sys
from pathlib import Path

try:
    Import("env")
except NameError:
    env = None
TABLE = Path(env.subst("$PROJECT_DIR")).resolve().parent / "table" if env is not None else Path(__file__).resolve().parents[2] / "table"
sys.path.insert(0, str(TABLE))
import desc
import table as sota_table

CHIP_PINS = {"esp32": (39, 6, 11), "esp32c3": (21, 12, 17)}

def flags(b, chip=None):
    mask = 0
    top, lo, hi = CHIP_PINS.get(chip or "esp32", CHIP_PINS["esp32"]) if b.get("platform") == "esp32" else (16, 6, 11)
    for p in b.get("ports", []):
        pin = p.get("pin")
        if isinstance(pin, int) and 0 <= pin <= top and not lo <= pin <= hi:
            mask |= 1 << pin
    m = b.get("memory", {})
    return mask, int(m.get("heap", 0)), int(m.get("block", 0))

ROOM = ("esp8266/src/dna.cpp", r"static const int NLINKED = (\d+);|static const sd_class \*classes\[(\d+)\]")

def built_from(name, tab):
    import json
    data = TABLE.parent
    try:
        ents = json.loads((data / "index" / "index.json").read_text(encoding="utf-8"))["entities"]
    except (OSError, ValueError, KeyError):
        return []
    home = next((data / e["path"][5:].rstrip("/") for e in ents if e.get("name") == name and str(e.get("path", "")).startswith("data/")), None)
    if home is None or not (home / f"{name}.c").is_file() or not any((home / f).is_file() for f in ("scheme.sa", "scheme.sp")):
        return []
    out = []
    for c in re.findall(r"^extern const sd_class CG_KERNEL_CLASS\((\w+)\);", (home / f"{name}.c").read_text(encoding="utf-8", errors="replace"), re.M):
        if c in tab and c not in out:
            out.append(c)
    return out

def kit_parts(b, room=None):
    if b.get("platform") != "esp32":
        return []
    tab = {c["name"]: c for c in sota_table.load()["class"] if c.get("platform", "esp8266") == "esp8266"}
    names = list((b.get("kit") or {}).get("plugs", []))
    who = f"плата {b.get('board')}, набір деталей (board.sa, записи kit)"
    out = []
    for n in names:
        c = tab.get(n)
        if c is None:
            raise ValueError(f"{who}: деталі «{n}» немає в таблиці класів")
        if c.get("builtin"):
            raise ValueError(f"{who}: «{n}» — вбудований клас, він уже в ядрі; з набору його прибрати")
        if "esp32" not in (c.get("on") or []):
            raise ValueError(f"{who}: ядро esp32 деталі «{n}» не вміє — у її рядку таблиці класів немає esp32 у полі on")
        if c.get("base") and c["base"] not in names:
            raise ValueError(f"{who}: «{n}» — псевдонім класу «{c['base']}», а бази «{c['base']}» у наборі немає")
        if names.count(n) > 1:
            raise ValueError(f"{who}: деталь «{n}» названо двічі")
        for child in built_from(n, tab):
            cc = tab.get(child) or {}
            if not cc.get("builtin") and child not in names:
                raise ValueError(f"{who}: «{n}» зібрано з групи, і в ядрі це лише виклики до класів її вузлів — класу «{child}» у ядрі цієї плати немає: додати «{child}» у набір")
        out.append((n, c["id"]))
    if room is None:
        f = TABLE.parent / ROOM[0]
        m = re.search(ROOM[1], f.read_text(encoding="utf-8", errors="replace")) if f.is_file() else None
        room = int(m[1] or m[2]) if m else None
    if room is not None and len(out) > room:
        raise ValueError(f"{who}: місць під деталі в ядрі {room}, а в наборі {len(out)} — зайві ядро мовчки не підніме")
    return sorted(out, key=lambda x: (x[1], x[0]))

def mono_parts(name, tab=None):
    import json
    tab = tab or {c["name"]: c for c in sota_table.load()["class"] if c.get("platform", "esp8266") == "esp8266"}
    data = TABLE.parent
    ents = json.loads((data / "index" / "index.json").read_text(encoding="utf-8"))["entities"]

    def home(n):
        return next((e["path"][5:].rstrip("/") for e in ents if e.get("name") == n and str(e.get("path", "")).startswith("data/")), None)

    c = tab.get(name)
    if c is None:
        raise ValueError(f"компонента «{name}» немає в таблиці класів — моноядро esp8266 не збирається")
    out = []
    for n in [*built_from(name, tab), name]:
        cc = tab.get(n) or {}
        if n != name and cc.get("builtin"):
            continue
        if cc.get("builtin"):
            raise ValueError(f"{n} — вбудований клас, він уже в ядрі esp8266: вшивати нічого")
        if "esp8266" not in (cc.get("on") or []):
            raise ValueError(f"клас {n}: у полі on немає esp8266 — ядро esp8266 його не збирає")
        d = home(n)
        if not d or not (data / d / f"{n}.c").is_file():
            raise ValueError(f"клас {n}: сирця {n}.c у теці компонента немає — вшивати нічого")
        out.append((n, cc["id"], d))
    return [(n, d) for n, _, d in sorted(out, key=lambda x: (x[1], x[0]))]

def mono_files(parts):
    data = TABLE.parent
    out = {}
    for n, d in parts:
        out[f"{n}.c"] = ("/* згенеровано board_flags.py (SOTA_MONO) — не правити: клас " + n + " вшито в ядро esp8266 */\n"
                         f"#define sota_plug sota_cls_{n}\n#define section(s) section(\".rodata.sota_hdr\")\n"
                         f'#include "{data / d / (n + ".c")}"\n')
    ext = "".join(f"extern const sd_class sota_cls_{n};\n" for n, _ in parts)
    stat = "".join(f"    &sota_cls_{n},  /* data/{d}/{n}.c */\n" for n, d in parts)
    out["classes.c"] = ("/* згенеровано board_flags.py (SOTA_MONO) — не правити: каталог класів, вшитих у ядро esp8266 (dna.cpp, scan) */\n"
                        '#include "disp.h"\n\n' + ext + "\nconst sd_class *const sota_static[] = {\n" + stat + "    0\n};\n"
                        "const unsigned sota_static_n = sizeof sota_static / sizeof sota_static[0] - 1;\n")
    return out

def header(b):
    recs = desc.board_flash(b)
    if b.get("platform") == "esp32":
        tab = sota_table.load()["class"]
        has = next(c["id"] for c in tab if c["name"] == "has")
        mine = {c["id"] for c in tab if c.get("platform") == "esp8266" and c.get("builtin") and "esp32" in (c.get("on") or [])} | {i for _, i in kit_parts(b)}
        recs += [("CLASS", has, [(0, c["id"])]) for c in tab if c.get("platform") == "esp8266" and c["id"] in mine]
    else:
        kit = next(c["id"] for c in sota_table.load()["class"] if c["name"] == "kit")
        recs = [r for r in recs if not (r[1] == kit and (1, desc.KITS.index("without")) in r[2])]
    data = desc.block.enc(*recs)
    rows = ",\n  ".join(", ".join("0x%02X" % c for c in data[i:i + 16]) for i in range(0, len(data), 16))
    return ("// згенеровано board_flags.py з board.sa — не правити\n#define SOTA_BOARD_DESC_N %du\n"
            "static const uint8_t SOTA_BOARD_DESC[] PROGMEM = {\n  %s\n};\n" % (len(data), rows or "0"))

if env is not None:
    b = desc.load(Path(env.subst("$PROJECT_DIR")), "board")
    if b is not None:
        mask, heap, block = flags(b)
        env.Append(CPPDEFINES=[("SOTA_PINS", "0x%XU" % mask), ("SOTA_HEAP_MIN", heap), ("SOTA_BLOCK_MIN", block)])
        gen = Path(env.subst("$BUILD_DIR")) / "gen"
        gen.mkdir(parents=True, exist_ok=True)
        body = header(b)
        out = gen / "board_desc.h"
        if not out.exists() or out.read_text() != body:
            out.write_text(body)
        env.Append(CPPPATH=[str(gen)])
        print("опис плати %s: піни 0x%X, памʼять heap %s, block %s" % (b.get("board"), mask, heap, block))
        import os
        mono = os.environ.get("SOTA_MONO", "").strip()
        if mono:
            try:
                parts = mono_parts(mono)
            except ValueError as x:
                sys.exit(f"моноядро esp8266: {x}")
            md = Path(env.subst("$BUILD_DIR")) / "mono_src"
            md.mkdir(parents=True, exist_ok=True)
            for f, body in mono_files(parts).items():
                if not (md / f).exists() or (md / f).read_text() != body:
                    (md / f).write_text(body)
            env.Append(CPPDEFINES=[("SOTA_MONO", 1)])
            env.BuildSources(str(Path(env.subst("$BUILD_DIR")) / "mono"), str(md))
            print("моноядро esp8266: вшито " + ", ".join(n for n, _ in parts))

if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--kit":
        b = desc.load(Path(sys.argv[2]), "board")
        if b is None:
            sys.exit(f"у {sys.argv[2]} немає board.sa")
        try:
            print(";".join(n for n, _ in kit_parts(b)), end="")
        except ValueError as x:
            sys.exit(str(x))
        sys.exit(0)
    if len(sys.argv) not in (4, 5) or sys.argv[1] != "--cmake":
        sys.exit("board_flags.py --cmake <тека плати> <тека gen> [<чип>] | --kit <тека плати>")
    b = desc.load(Path(sys.argv[2]), "board")
    if b is None:
        sys.exit(f"у {sys.argv[2]} немає board.sa")
    mask, heap, block = flags(b, sys.argv[4] if len(sys.argv) == 5 else None)
    gen = Path(sys.argv[3])
    gen.mkdir(parents=True, exist_ok=True)
    body, out = header(b), gen / "board_desc.h"
    if not out.exists() or out.read_text() != body:
        out.write_text(body)
    print("SOTA_PINS=0x%XULL;SOTA_HEAP_MIN=%d;SOTA_BLOCK_MIN=%d" % (mask, heap, block), end="")
