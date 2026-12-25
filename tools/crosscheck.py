#!/usr/bin/env python3
"""Compare the artifact pages with the source code of open-source forensic tools.

Usage: npm run build, then python3 tools/crosscheck.py REFDIR
REFDIR holds one unpacked PyPI package per folder: artifacts, dissect.target, plaso, mvt, volatility3.
Nothing in REFDIR is imported or run; files are only read as text.

1. Lists Dissect functions, Volatility plugins, Plaso parsers and MVT commands that do not exist.
2. Writes src/data/crosscheck.json: for each entry, which projects mention the same file or key name.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

SOURCES = {"artifacts": "ForensicArtifacts", "plaso": "Plaso", "dissect.target": "Dissect", "mvt": "MVT"}
GENERIC = {"messages", "history", "preferences", "config", "files", "users", "system", "software", "data", "logs", "group",
           "library", "tasks", "properties", "default", "services", "cookies", "sessions", "security", "secure", "passwd",
           "shadow", "extensions", "applications", "events", "recent", "desktop", "memory", "store.db", "local.sqlite",
           "application support", "system32", "databases", "windows", "var", "database", "default.rdp", "documents", "startup",
           "config.json", "application.evtx", "backup.ab", "config.sys"}


def corpus(path):
    text = []
    for f in path.rglob("*"):
        if f.suffix in {".py", ".yaml", ".yml"} and "/tests/" not in str(f):
            text.append(f.read_text(encoding="utf-8", errors="ignore"))
    return re.sub(r"[\\/]+", "/", "\n".join(text)).lower()


def needles(loc):
    """Return the most specific file or key names in one location line."""
    loc = re.sub(r"\((?:[^)]*)\)", "", loc)
    out = []
    for part in re.split(r", | and | or ", loc):
        part = re.sub(r"[\\/]+", "/", part.strip().rstrip("\\/")).lower()
        bits = [b for b in part.split("/") if b and not re.search(r"[<>{}%*?]", b)]
        if len(bits) >= 2 and bits[-1] not in GENERIC and len("/".join(bits[-2:])) >= 10 and "/".join(bits[-2:]) in part:
            out.append("/".join(bits[-2:]))
        elif bits and len(bits[-1]) >= 8 and bits[-1] not in GENERIC and re.search(r"[._$-]", bits[-1]):
            out.append(bits[-1])
    return out


def main(ref):
    built = (ROOT / "dist/data.js").read_text(encoding="utf-8")
    entries = json.loads(built[built.index("{"):built.rindex("}") + 1])["entries"]
    text = {label: corpus(ref / name) for name, label in SOURCES.items()}
    dissect = "\n".join(f.read_text(errors="ignore") for f in (ref / "dissect.target").rglob("*.py"))
    funcs = set(re.findall(r"@export[^\n]*(?:\n[^\n]*){0,6}?\n\s+def (\w+)\(", dissect)) | set(re.findall(r'__namespace__ = "(\w+)"', dissect))
    funcs |= {"os", "users"}  # provided by every operating system plugin
    root = ref / "volatility3/volatility3"
    vol = {".".join(f.relative_to(b).with_suffix("").parts) for b in (root / "framework/plugins", root / "plugins") for f in b.rglob("*.py")}
    plaso = "\n".join(f.read_text(errors="ignore") for f in (ref / "plaso/plaso/parsers").rglob("*.py"))
    parsers = set(re.findall(r"""NAME = ['"](\w+)['"]""", plaso))
    mvt = "\n".join(f.read_text(errors="ignore") for f in (ref / "mvt").rglob("*.py"))
    bad, result = [], {}
    for e in entries:
        for label, cmd in e["cli"]:
            for fn in re.findall(r"target-query -f (\S+)", cmd):
                bad += [f"{e['id']}: Dissect has no {x}" for x in fn.split(",") if not all(p in funcs for p in x.split("."))]
            for pl in re.findall(r"\b((?:windows|linux|mac)\.[a-z_.]+)", cmd) if cmd.startswith("vol ") else []:
                if pl not in vol:
                    bad.append(f"{e['id']}: Volatility has no {pl}")
            for pa in re.findall(r"--parsers (\S+)", cmd):
                bad += [f"{e['id']}: Plaso has no {x}" for x in pa.split("/") if x not in parsers]
            for mc in re.findall(r"mvt-(?:ios|android) (\S+)", cmd):
                if f'"{mc}"' not in mvt:
                    bad.append(f"{e['id']}: MVT has no {mc}")
        names = [n for loc in e["loc"] for n in needles(loc)]
        if '-v' in sys.argv:
            print(e['id'], [n for n in names if any(n in t for t in text.values())])
        hits = [label for label, t in text.items() if any(n in t for n in names)]
        if hits:
            result[e["id"]] = hits
    (ROOT / "src/data/crosscheck.json").write_text(json.dumps(result, indent=0, sort_keys=True) + "\n")
    print(f"{len(result)} of {len(entries)} entries share a file or key name with at least one project")
    print("\n".join(bad) or "All checked commands exist")


if __name__ == "__main__":
    main(pathlib.Path(sys.argv[1]))
