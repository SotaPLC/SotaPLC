#!/usr/bin/env python3
"""Build the Sota SK firmware images from this repository.

  python3 build.py                 build every board: out/<name>.bin and the update files out/release/; print the SHA-256 of each image
  python3 build.py --board <name>  only this board: nodemcu32s or wroom32
  python3 build.py --core <dir>    reuse the ESP-IDF build directories <dir>/<board>
  python3 build.py --files <dir>   only write the web files as the board stores them
  python3 build.py --out <dir>     write everything there instead of out/: this folder stays as it was

You need: ESP-IDF (IDF_PATH or ~/esp/esp-idf), a C compiler, Python 3, Node.js with esbuild
(NODE_MODULES=<dir> or ./node_modules), pigz. The exact versions are in README.md: with the same
versions the image is the same file, byte for byte.

The image is made of four parts:
  core     data/     compiled by ESP-IDF
  web      web/      pages, editor and widgets, minified and compressed, on a littlefs file system
  groups   groups/   the first circuit and the settings of a new board
  parts    an empty area for the parts installed later

A board updates itself over the network from release/<board>.rel, a list of what the release holds: the core, the web files, the
parts of the store and the system pages. The contents are in release/obj/, named by their CRC-32 and length.
"""
import gzip
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import zlib
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA, WEB, GROUPS, OUT = ROOT / "data", ROOT / "web", ROOT / "groups", ROOT / "out"
CORE = DATA / "0V2AS5Z0B5"
sys.dont_write_bytecode = True                              # the build leaves no __pycache__ among the sources
sys.path.insert(0, str(DATA / "table"))
import block  # noqa: E402  records: text <-> bytes
import table  # noqa: E402  names and numbers of the classes

LISTS = {"image": 1, "doc": 2, "cube": 3, "device": 4, "page": 5, "only": 6}
SECTOR = 4096


def stop(why):
    sys.exit("build.py: " + why)


def rows(path, names=LISTS):
    """Records of a .sa list: [(class name, {slot: value})]."""
    back = {v: k for k, v in names.items()}
    text = lambda v: v.decode() if isinstance(v, (bytes, bytearray)) else v
    return [(back[r[1]], {k: text(v) for k, v in r[2]}) for r in block.parse(path.read_text(encoding="utf-8"), path.name, names)]


def class_names(platform):
    return {c["name"]: c["id"] for c in table.load(DATA)["class"] if c.get("platform") == platform}


def records(path, platform):
    """A .sa file of records -> bytes."""
    names = class_names(platform) if platform else {}
    return block.enc(*block.parse(path.read_text(encoding="utf-8"), path.name, names))


@lru_cache(maxsize=None)                                   # one document goes to the image, to the update and to both boards
def gz(data, how=1):
    """gzip without a date: the same input gives the same file. how: 1 - pigz -11, 3-5 % tighter than zlib; 2 - zlib."""
    raw = None
    if how == 1 and shutil.which("pigz"):
        r = subprocess.run(["pigz", "-11", "-n", "-c"], input=data, capture_output=True)
        raw = r.stdout[10:-8] if r.returncode == 0 else None
    if raw is None:
        c = zlib.compressobj(9, zlib.DEFLATED, -15)
        raw = c.compress(data) + c.flush()
    return b"\x1f\x8b\x08\x00\0\0\0\0\x02\x03" + raw + struct.pack("<LL", zlib.crc32(data), len(data) & 0xFFFFFFFF)


def minify(files, *flags):
    items = [{"id": k, "code": t, "loader": "css" if k.endswith(".css") else "js"} for k, t in files.items()]
    r = subprocess.run(["node", str(ROOT / "tools" / "minify.mjs"), *flags], input=json.dumps(items), capture_output=True, text=True)
    if r.returncode:
        stop("minify failed (is esbuild installed? see README.md):\n" + r.stderr[-1500:])
    return json.loads(r.stdout)


def bundle(cubes, small):
    """All widgets in one document: the editor opens with one request instead of ninety."""
    one = lambda js, css: "{run:async()=>{" + js + "\n}" + (",css:" + json.dumps(css, ensure_ascii=False) if css else "") + "}"
    rows_ = [json.dumps(n) + ":" + one(small[f"index/{n}/{n}.js"], small.get(f"index/{n}/{n}.css", "")) for n in cubes]
    return "export default{" + ",\n".join(rows_) + "};"


def instead(lists, board):
    """Files this board has instead of the common ones: {file: file}."""
    return {r[1]: r[2] for k, r in lists if k == "only" and r[0] == board}


def documents(board, *flags):
    """The web part: ([(address on the board, kind, compressed, bytes before compression)], addresses only a new board gets)."""
    lists = rows(WEB / "files.sa")
    mine = instead(lists, board)
    docs = [r for k, r in lists if k == "doc"]
    cubes = [r[0] for k, r in lists if k == "cube"]
    code = {r[1]: (WEB / r[1]).read_text(encoding="utf-8") for r in docs if r.get(1, "").endswith((".js", ".css"))}
    small = minify(code, *flags)
    out = []
    for r in docs:
        address, name, kind, packed = r[0], mine.get(r.get(1, ""), r.get(1, "")), r[2], r[3]
        if address.endswith("/"):
            body = b""                                       # a folder for the files of the user
        elif not name:
            body = bundle(cubes, small).encode()
        elif name in small:
            body = small[name].encode()
        elif name.endswith(".sa"):
            body = records(WEB / name, "")
        elif name.endswith(".json"):
            body = json.dumps(json.loads((WEB / name).read_text(encoding="utf-8")), ensure_ascii=False, separators=(",", ":")).encode()
        else:
            body = (WEB / name).read_bytes()
        out.append((address, kind, packed, body))
    # Addresses carry a label: a browser keeps a file for a year and asks again only when the label changes.
    label, info = digest(out), next(r for k, r in lists if k == "image" and r[0] == board)
    if label == info.get(5):
        label = info[4]
    out = [(a, k, p, re.sub(rb"\?v=[0-9a-f]{8}", b"?v=" + label.encode(), b)) for a, k, p, b in out]
    with ThreadPoolExecutor(os.cpu_count()) as pool:         # compress all of them at once; later calls of gz() take the ready result
        list(pool.map(lambda d: gz(d[3], d[2]), [d for d in out if d[2] and not d[0].endswith("/")]))
    return out, {r[0] for r in docs if r.get(4)}


def digest(docs):
    """Eight digits that change when any document changes."""
    h = hashlib.sha1()
    for address, _, _, body in sorted(docs):
        h.update(address.encode() + b"\0" + re.sub(rb"\?v=[0-9a-f]{8}", b"?v=", body) + b"\0")
    return h.hexdigest()[:8]


def groups(board):
    """Groups of a new board: ([(name, bytes)] of the device, [(name, bytes)] of the pages, names of the pages of the first circuit)."""
    lists = rows(GROUPS / "files.sa")
    mine = instead(lists, board)
    file = lambda n: GROUPS / mine.get(n, n)
    read = lambda kind, sub: [(r[0], records(file(f"{sub}/{r[2]}"), r[1])) for k, r in lists if k == kind]
    return read("device", "device"), read("page", "pages"), {r[0] for k, r in lists if k == "page" and r.get(3)}


def release(board, version, core_, docs, pages, out):
    """The update of a board that already works: out/release/<board>.rel and the contents next to it, in obj/."""
    web, part = class_names("web"), class_names("esp8266")
    (out / "obj").mkdir(parents=True, exist_ok=True)
    list_ = [("CLASS", web["fw"], [(0, version), (6, board)])]

    def add(name, body, kind=0, packed=False):
        crc = f"{zlib.crc32(body):08x}"
        (out / "obj" / f"{crc}-{len(body)}").write_bytes(body)
        list_.append(("CLASS", web["entry"], [(0, name), (1, len(body)), (2, True), (3, kind), (4, packed), (5, crc)]))

    add("/~/fw", core_)
    for address, kind, packed, body in docs:
        add(address, gz(body, packed) if packed else body, kind, packed > 0)
    for number, f in sorted((part[f.name.split(".")[0]], f) for f in DATA.glob("*/*.esp32.plug")):
        add(f"/~/plug/{number}", f.read_bytes())
    for name, body in pages:
        add(f"/~/web/{name}", body)
    (out / f"{board}.rel").write_bytes(block.enc(*list_))
    return len(list_) - 1


def store(device):
    """The groups partition: two objects, two copies each; the first copy of the first object holds the groups."""
    copy = 0x2000
    mark = int(re.search(r"\bMAGIC = (0x[0-9A-Fa-f]+)", (DATA / "esp8266" / "src" / "store.cpp").read_text(encoding="utf-8")).group(1), 0)
    body = b"".join(bytes([len(n.encode())]) + n.encode() + struct.pack("<H", len(j)) + j for n, j in device)
    if len(body) > copy - 16:
        stop(f"the device groups take {len(body)} bytes, the limit is {copy - 16}")
    img = bytearray(b"\xff" * (4 * copy))
    img[0:16 + len(body)] = struct.pack("<4I", mark, 1, len(body), zlib.crc32(body)) + body
    return bytes(img)


def file_system(docs, pages, size, stamp):
    """The littlefs image, written by the same code that runs on the board (port/files.c)."""
    lfs = CORE / "lib" / "littlefs"
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        tool = t / "mkfs"
        cmd = ["cc", "-std=c99", "-O2", "-DLFS_NO_MALLOC", "-DLFS_NO_DEBUG", "-DLFS_NO_WARN", "-DLFS_NO_ERROR", "-I", str(CORE / "port"), "-I", str(lfs),
               "-I", str(DATA / "esp8266" / "src"), "-o", str(tool), str(CORE / "tools" / "mkfs.c"), str(CORE / "port" / "files.c"), str(lfs / "lfs.c"), str(lfs / "lfs_util.c")]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode:
            stop("the file system tool does not compile:\n" + r.stderr[-1500:])
        lines = []
        for i, (address, kind, packed, body) in enumerate(docs):
            if address.endswith("/"):
                lines.append(f"M\t{address}")
                continue
            (t / f"d{i}").write_bytes(gz(body, packed) if packed else body)
            lines.append(f"D\t{kind}\t{int(packed > 0)}\t{address}\t{t / f'd{i}'}")
        for i, (name, body) in enumerate(pages):
            (t / f"w{i}").write_bytes(body)
            lines.append(f"W\t{name}\t{t / f'w{i}'}")
        (t / "list").write_text("".join(x + "\n" for x in lines), encoding="utf-8")
        r = subprocess.run([str(tool), str(t / "fs.bin"), str(size // SECTOR), str(stamp), str(t / "list")], capture_output=True, text=True)
        if r.returncode:
            stop("the file system does not fit or does not read back: " + (r.stdout + r.stderr).strip()[-600:])
        return (t / "fs.bin").read_bytes()


# ESP-IDF writes `git describe` of its own folder into the image. Git picks the length of the commit there from the number of objects in
# the clone, so a fresh clone would give another image: the length is fixed.
IDF_ENV = {"PYTHONDONTWRITEBYTECODE": "1", "GIT_CONFIG_COUNT": "1", "GIT_CONFIG_KEY_0": "core.abbrev", "GIT_CONFIG_VALUE_0": "10"}


def core(board, name, version, given, out):
    """Compile the firmware with ESP-IDF -> build directory."""
    if given:
        return Path(given).resolve() / name
    idf = Path(os.environ.get("IDF_PATH") or Path.home() / "esp" / "esp-idf")
    if not (idf / "export.sh").is_file():
        stop("ESP-IDF not found: set IDF_PATH (see README.md)")
    b = out / "core" / name
    b.mkdir(parents=True, exist_ok=True)
    args = ["idf.py", "-C", str(board), "-B", str(b), "-D", f"SDKCONFIG={b / 'sdkconfig'}", "-D", "IDF_TARGET=esp32", "-D", f"SOTA_VERSION={version}", "build"]
    print(f"{name}: compiling the firmware, a few minutes; log:", b / "build.log", flush=True)
    with open(b / "build.log", "w") as log:
        rc = subprocess.run(["bash", "-c", 'e="$1"; shift; . "$e" && "$@"', "build", str(idf / "export.sh"), *args], stdout=log, stderr=subprocess.STDOUT,
                            env={**os.environ, **IDF_ENV}).returncode
    if rc:
        stop("ESP-IDF build failed:\n" + "\n".join((b / "build.log").read_text(errors="replace").splitlines()[-25:]))
    return b


def partitions(path):
    out, raw = {}, path.read_bytes()
    for i in range(0, len(raw) - 31, 32):
        magic, _, _, off, size, label = struct.unpack_from("<HBBII16s", raw, i)
        if magic != 0x50AA:
            break
        out[label.split(b"\0")[0].decode()] = (off, size)
    return out


def merge(b, docs, store_):
    """One file for the whole flash except the last sector, 0xFF between the parts."""
    lines = (b / "flash_args").read_text().split("\n")
    size = int(re.search(r"--flash[-_]size (\d+)MB", lines[0]).group(1)) << 20
    tab = partitions(b / "partition_table" / "partition-table.bin")
    pairs = [(int(x.split()[0], 0), (b / x.split()[1]).read_bytes()) for x in lines[1:] if len(x.split()) == 2]
    pairs += [(tab["docs"][0], docs), (tab["store"][0], store_)]
    img, end = bytearray(b"\xff" * size), 0
    for off, body in sorted(pairs):
        if off < end or off + len(body) > size:
            stop(f"the part at {off:#x} overlaps its neighbour or does not fit")
        img[off:off + len(body)] = body
        end = off + len(body)
    if bytes(img[-SECTOR:]) != b"\xff" * SECTOR:
        stop("the last flash sector must stay empty")
    return bytes(img[:-SECTOR]), tab


def main(a):
    if "--help" in a or "-h" in a:
        print(__doc__)
        return 0
    val = lambda k: a[a.index(k) + 1] if k in a[:-1] else None
    boards = {r[0]: r for k, r in rows(WEB / "files.sa") if k == "image"}
    if val("--board") and val("--board") not in boards:
        stop(f"no such board; there are: {', '.join(boards)}")
    chosen = [val("--board")] if val("--board") else list(boards)
    if val("--files"):
        for address, _, packed, body in documents(chosen[0])[0]:
            if not address.endswith("/"):
                f = Path(val("--files")) / (address.strip("/") + (".gz" if packed else ""))
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_bytes(gz(body, packed) if packed else body)
        return 0
    place = Path(val("--out") or OUT).resolve()
    shutil.rmtree(place / "release", ignore_errors=True)
    for board in chosen:
        _, version, stamp, folder = (boards[board][i] for i in range(4))
        (docs, new), (device, pages, first) = documents(board), groups(board)
        b = core(DATA / folder, board, version, val("--core"), place)
        tab = partitions(b / "partition_table" / "partition-table.bin")
        img, _ = merge(b, file_system(docs, pages, tab["docs"][1], stamp), store(device))
        place.mkdir(parents=True, exist_ok=True)
        out = place / f"sota-sk-{board}-{version}.bin"
        out.write_bytes(img)
        n = release(board, version, (b / "sota.bin").read_bytes(), [d for d in docs if d[0] not in new], [p for p in pages if p[0] not in first], place / "release")
        print(f"{out.relative_to(ROOT) if ROOT in out.parents else out}  {len(img)} bytes, update: {n} entries\nsha256  {hashlib.sha256(img).hexdigest()}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
