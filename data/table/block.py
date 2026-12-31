# Records: text to bytes and back.
import hashlib
import hmac
import json
import os
import sys
import time
from pathlib import Path

def _u(n):
    out = bytearray()
    while n >= 0x80:
        out.append(n & 0x7F | 0x80)
        n >>= 7
    out.append(n)
    return bytes(out)

def _val(v):
    if v is None:
        return b"\x00"
    if isinstance(v, bool):
        return b"\x02" if v else b"\x01"
    if isinstance(v, int):
        return bytes([40 + v]) if 0 <= v <= 87 else b"\x03" + _u(((v << 1) ^ (v >> 31)) & 0xFFFFFFFF)
    if isinstance(v, str):
        v = v.encode()
    if isinstance(v, bytes):
        return b"\x04" + _u(len(v)) + v
    kind, n = v
    if kind == "x":
        return b"\x07" + _u(len(n)) + bytes(n)
    if kind == "f":
        return b"\x05" + n.to_bytes(4, "little")
    return bytes([8 + n]) if n <= 31 else b"\x06" + _u(n)

def _pairs(p):
    return _u(len(p)) + b"".join(_u(k) + _val(v) for k, v in p)

def _vals(p):
    return _u(len(p)) + b"".join(_val(v) for v in p)

EMPTY = ("main", None, None, 0)

def enc(*recs):
    out = bytearray()
    for r in recs:
        op = r[0]
        if op == "main":
            out += b"\x01" + _val(r[1]) + _val(r[2]) + _u(r[3])
        elif op == "CHANGE":
            out += b"\x02" + _u(r[1]) + _pairs(r[2])
        elif op == "UNMAKE":
            out += b"\x03" + _u(r[1])
        elif op == "QUERY":
            out += b"\x04" + _u(r[1]) + _vals(r[2])
        elif op == "INVOKE":
            out += b"\x05" + _u(r[1]) + _u(r[2]) + _pairs(r[3])
        elif op == "WIRE":
            out += b"\x06" + b"".join(_u(x) for x in r[1:6])
        elif op == "FAIL":
            out += b"\x07" + _u(r[1]) + _u(r[2]) + _vals(r[3])
        elif op == "CLASS":
            out += b"\x08" + _u(r[1]) + _pairs(r[2])
        else:
            raise ValueError(op)
    return bytes(out)

class Short(Exception):
    pass

class _Rd:
    def __init__(self, b, at=0):
        self.b, self.at = b, at

    def byte(self):
        if self.at >= len(self.b):
            raise Short()
        self.at += 1
        return self.b[self.at - 1]

    def u(self):
        n = 0
        for i in range(5):
            x = self.byte()
            if i == 4 and x > 0x0F:
                raise ValueError("varint")
            n |= (x & 0x7F) << (7 * i)
            if not x & 0x80:
                return n
        raise ValueError("varint")

    def take(self, n):
        if len(self.b) - self.at < n:
            raise Short()
        self.at += n
        return bytes(self.b[self.at - n:self.at])

    def val(self):
        t = self.byte()
        if t >= 40:
            return t - 40
        if t >= 8:
            return ("#", t - 8)
        if t == 0:
            return None
        if t in (1, 2):
            return t == 2
        if t == 3:
            z = self.u()
            n = (z >> 1) ^ -(z & 1)
            return n
        if t == 4:
            return self.take(self.u())
        if t == 5:
            return ("f", int.from_bytes(self.take(4), "little"))
        if t == 6:
            return ("#", self.u())
        if t == 7:
            return ("x", self.take(self.u()))
        raise ValueError("tag")

    def pairs(self):
        return [(self.u(), self.val()) for _ in range(self.u())]

    def vals(self):
        return [self.val() for _ in range(self.u())]

    def rec(self):
        op = self.byte()
        if op == 0:
            return EMPTY
        if op == 1:
            a, g = self.val(), self.val()
            p = self.u()
            if not all(x is None or isinstance(x, bytes) for x in (a, g)):
                raise ValueError("field")
            return ("main", a, g, p)
        if op == 2:
            return ("CHANGE", self.u(), self.pairs())
        if op == 3:
            return ("UNMAKE", self.u())
        if op == 4:
            return ("QUERY", self.u(), self.vals())
        if op == 5:
            return ("INVOKE", self.u(), self.u(), self.pairs())
        if op == 6:
            s = self.u()
            if s > 1:
                raise ValueError("sort")
            return ("WIRE", s, self.u(), self.u(), self.u(), self.u())
        if op == 7:
            return ("FAIL", self.u(), self.u(), self.vals())
        if op == 8:
            return ("CLASS", self.u(), self.pairs())
        raise ValueError("head")

ENV_TOPIC, ENV_TAG, ENV_TIME, ENV_COUNT, ENV_SIGN, ENV_BOOT, ENV_TICKET, ENV_READ = 251, 252, 253, 254, 255, 256, 257, 258

SIGN_PAIR = 36

def _mac(key, front, body):
    return hmac.new(key, b"SOTA" + front + body, hashlib.sha256).digest()[:16].hex().encode()

def frame(topic, body=b"", tag=0, way="i", head=EMPTY, more=(), key=None, t=None, n=None):
    slots = [(ENV_TOPIC, (topic + "/" + way).encode())] + ([(ENV_TAG, tag)] if tag else []) + list(more)
    body = bytes(body)
    if key is None:
        return enc(head, ("CHANGE", 0, slots)) + body
    i32 = lambda v: v - (1 << 32) if v >= 1 << 31 else v
    t = int(time.time()) if t is None else t
    n = int.from_bytes(os.urandom(4), "big") if n is None else n
    front = enc(head, ("CHANGE", 0, slots + [(ENV_TIME, i32(t)), (ENV_COUNT, i32(n)), (ENV_SIGN, b"0" * 32)]))
    return front[:-32] + _mac(key, front[:-SIGN_PAIR], body) + body

def signed(data, key):
    f = unframe(data)
    if not f or ENV_SIGN not in f[5] or ENV_TIME not in f[5] or ENV_COUNT not in f[5]:
        return False
    data = bytes(data)
    cut = len(data) - len(f[3])
    if cut < SIGN_PAIR or data[cut - SIGN_PAIR:cut - 32] != b"\xff\x01\x04\x20":
        return False
    return hmac.compare_digest(_mac(key, data[:cut - SIGN_PAIR], f[3]), data[cut - 32:cut])

def unframe(data):
    data = bytes(data)
    try:
        r = _Rd(data)
        head = r.rec()
        rec = r.rec() if head[0] == "main" else None
    except (ValueError, Short):
        return None
    if not rec or rec[0] != "CHANGE" or rec[1] != 0:
        return None
    slots = dict(rec[2])
    topic = slots.pop(ENV_TOPIC, None)
    if not isinstance(topic, bytes) or len(topic) < 3 or topic[-2:] not in (b"/i", b"/o") or any(not ENV_TAG <= k <= ENV_READ for k in slots):
        return None
    return topic[:-2].decode("utf-8", "replace"), chr(topic[-1]), slots.pop(ENV_TAG, 0), data[r.at:], head, slots

def dec(data):
    r, out = _Rd(data), []
    while r.at < len(data):
        out.append(r.rec())
    return out

def _pv(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, bytes):
        s = "".join('\\"' if c == 34 else "\\\\" if c == 92 else "\\u%04x" % c if c < 32 else chr(c) for c in v) if all(c < 128 for c in v) else None
        if s is None:
            s = v.decode("utf-8", "replace").replace("\\", "\\\\").replace('"', '\\"')
            s = "".join("\\u%04x" % ord(c) if ord(c) < 32 else c for c in s)
        return '"' + s + '"'
    if v[0] == "x":
        return "x:" + bytes(v[1]).hex()
    return ("f:%08x" % v[1]) if v[0] == "f" else "#%d" % v[1]

def show(r):
    op = r[0]
    ps = lambda p: "".join(" %d=%s" % (k, _pv(v)) for k, v in p)
    vs = lambda p: "".join(" " + _pv(v) for v in p)
    if op == "main":
        return "main %s %s %d" % (_pv(r[1]), _pv(r[2]), r[3])
    if op == "CHANGE":
        return "CHANGE #%d%s" % (r[1], ps(r[2]))
    if op == "UNMAKE":
        return "UNMAKE #%d" % r[1]
    if op == "QUERY":
        return "QUERY %d%s" % (r[1], vs(r[2]))
    if op == "INVOKE":
        return "INVOKE #%d .%d%s" % (r[1], r[2], ps(r[3]))
    if op == "WIRE":
        return "WIRE %s #%d .%d #%d .%d" % ("v" if r[1] else "l", r[2], r[3], r[4], r[5])
    if op == "FAIL":
        return "FAIL #%d %d%s" % (r[1], r[2], vs(r[3]))
    return "CLASS %d%s" % (r[1], ps(r[2]))

def rows(data):
    b = data.encode() if isinstance(data, str) else bytes(data or b"")
    if not b or not 1 <= b[0] <= 8:
        return None
    r, out = _Rd(b), []
    while r.at < len(b):
        try:
            rec = r.rec()
        except (ValueError, Short):
            break
        if rec[0] == "CLASS":
            out.append((rec[1], {k: v.decode("utf-8", "replace") if isinstance(v, bytes) else v for k, v in rec[2]}))
    return out

def list_text(data):
    q = rows(data)
    if q is None:
        return data if isinstance(data, str) else bytes(data or b"").decode("utf-8", "replace")
    return "".join("%s%s\n" % (s[0], " live" if s.get(2) is True else " saved" if s.get(2) is False else "" if s.get(1) is None else " %s" % s[1])
                   for _, s in q if s.get(0) is not None)

def text(data):
    try:
        return "".join(show(r) + "; " for r in dec(data))
    except (ValueError, Short) as e:
        return "<зіпсований запис: %s>; " % (e.args[0] if e.args else "short")

def parse(src, where="group.sa", names=None, at=None, refuse=ValueError):
    import re
    import struct
    names = names or {}
    out = []
    for n, raw in enumerate(src.split("\n"), 1):
        s, i = raw, [0]

        def bad(why="не запис"):
            raise refuse(f"{where}:{n}: {why}: {raw.strip()}")

        def ws():
            while i[0] < len(s) and s[i[0]] in " \t\r":
                i[0] += 1

        def end():
            ws()
            return i[0] >= len(s) or (s[i[0]] == "#" and (i[0] + 1 >= len(s) or s[i[0] + 1] in " \t"))

        def word():
            ws()
            m = re.match(r"[^\s=]+", s[i[0]:])
            if not m:
                bad()
            i[0] += len(m[0])
            return m[0]

        def value():
            ws()
            if i[0] < len(s) and s[i[0]] == '"':
                j = i[0] + 1
                while j < len(s) and s[j] != '"':
                    j += 2 if s[j] == "\\" else 1
                if j >= len(s):
                    bad("незакрита лапка")
                t, i[0] = s[i[0]:j + 1], j + 1
                try:
                    return json.loads(t)
                except ValueError:
                    bad("рядок не читається")
            m = re.match(r"(#\d+|-?\d+\.\d*(?:e[+-]?\d+)?|-?\d+e[+-]?\d+|-?\d+|true|false|null)(?=\s|$)", s[i[0]:])
            if not m:
                bad("значення не читається")
            i[0] += len(m[1])
            t = m[1]
            if t[0] == "#":
                return ("#", int(t[1:]))
            if t in ("true", "false", "null"):
                return json.loads(t)
            if re.search(r"[.e]", t):
                return ("f", struct.unpack("<I", struct.pack("<f", float(t)))[0])
            k = int(t)
            if not -2147483648 <= k <= 2147483647:
                bad("ціле поза межами")
            return k

        def ref(c):
            ws()
            m = re.match(re.escape(c) + r"(\d+)(?=\s|$)", s[i[0]:])
            if not m:
                bad()
            i[0] += len(m[0])
            return int(m[1])

        def slots():
            p = []
            while not end():
                m = re.match(r"(\d+)=", s[i[0]:])
                if not m:
                    bad()
                i[0] += len(m[0])
                if end():
                    bad("слот без значення")
                p.append((int(m[1]), value()))
            return p

        if end():
            continue
        op = word()
        if op == "CLASS":
            c = word()
            cid = int(c) if c.isdigit() else names.get(c)
            if cid is None:
                bad(f"класу «{c}» у таблиці немає")
            r = ("CLASS", cid, slots())
        elif op == "CHANGE":
            r = ("CHANGE", ref("#"), slots())
        elif op == "UNMAKE":
            r = ("UNMAKE", ref("#"))
        elif op == "WIRE":
            k = word()
            if k not in ("l", "v"):
                bad()
            r = ("WIRE", 1 if k == "v" else 0, ref("#"), ref("."), ref("#"), ref("."))
        elif op == "main":
            a, g, p = value(), value(), value()
            if not isinstance(p, int) or isinstance(p, bool):
                bad()
            r = ("main", a, g, p)
        else:
            bad()
        if not end():
            bad()
        if at is not None:
            at.append(n)
        out.append(r)
    return out

if __name__ == "__main__":
    v = json.loads((Path(__file__).parent / "tests" / "vectors.json").read_text())
    bad = 0
    for g in v["good"]:
        b = bytes.fromhex(g["hex"])
        recs = dec(b)
        ok = len(recs) == 1 and show(recs[0]) == g["text"] and enc(*recs) == b
        bad += not ok
        if not ok:
            print("❌", g["text"], "→", [show(r) for r in recs], enc(*recs).hex(" "))
    for g in v["bad"]:
        b = bytes.fromhex(g["hex"])
        try:
            recs = dec(b)
            got = "ok"
        except Short:
            got = "short"
        except ValueError as e:
            got = e.args[0]
        if got != g["error"] and not (g["error"] == "tail" and got in ("ok", "short", "head", "tag")):
            bad += 1
            print("❌", g["hex"], "чекали", g["error"], "маємо", got)
    for g in v.get("old", []):
        recs = dec(bytes.fromhex(g["hex"]))
        ok = len(recs) == 1 and show(recs[0]) == g["text"] and enc(*recs) == bytes.fromhex(g["again"])
        bad += not ok
        if not ok:
            print("❌ стара форма", g["hex"], "→", [show(r) for r in recs])
    try:
        enc(("END",))
        bad += 1
        print("❌ END закодовано, а мав бути відмовою")
    except ValueError:
        pass
    two = enc(("CLASS", 99, [(0, "sota"), (1, 1200), (2, True)]), ("CLASS", 99, [(0, "ide"), (1, 0)]))
    want = [(99, {0: "sota", 1: 1200, 2: True}), (99, {0: "ide", 1: 0})]
    ok = (rows(two) == want and rows(enc(EMPTY) + two) == want and rows(two[:-2]) == want[:1] and rows(b"sota saved\n") is None
          and rows("sota saved") is None and rows(b"") is None and rows(None) is None
          and rows(enc(("CLASS", 99, [(0, "a")]), ("CHANGE", 1, [(0, 5)]), ("CLASS", 99, [(0, "b")]))) == [(99, {0: "a"}), (99, {0: "b"})])
    bad += not ok
    if not ok:
        print("❌ rows: перелік записами", rows(two), rows(enc(EMPTY) + two), rows(two[:-2]))
    dna = enc(("CLASS", 99, [(0, "sota"), (2, False)]), ("CLASS", 99, [(0, "zz"), (2, True)]))
    got = [list_text(dna), list_text(b"sota saved\nzz live\n"), list_text(enc(("CLASS", 99, [(0, "page1"), (1, 120)]))), list_text(b"page1 120\n"),
           list_text(enc(EMPTY) + dna), list_text(b""), list_text(None), list_text(enc(("CLASS", 99, [(1, 5)]), ("CLASS", 99, [(0, "a")])))]
    ok2 = got == ["sota saved\nzz live\n", "sota saved\nzz live\n", "page1 120\n", "page1 120\n", "sota saved\nzz live\n", "", "", "a\n"]
    bad += not ok2
    if not ok2:
        print("❌ list_text: перелік груп обома формами", got)
    print(f"кодек Python: векторів {len(v['good']) + len(v['bad']) + len(v.get('old', []))}, rows: перелік записами — {'гаразд' if ok else 'провал'}, "
          f"list_text: перелік груп обома формами — {'гаразд' if ok2 else 'провал'}, розбіжностей {bad}")
    sys.exit(1 if bad else 0)
