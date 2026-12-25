#!/usr/bin/env python3
"""Compile data/*.txt into docs/data.js. Run from the repository root: python3 tools/build.py"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
KEYS = {"v": "ver", "e": "ev", "l": "loc", "t": "tool", "c": "cli", "g": "gui", "n": "note"}


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def rows(name):
    for line in (DATA / name).read_text(encoding="utf-8").splitlines():
        if line.strip() and not line.startswith("#"):
            yield line.strip()


def load():
    errors, tools, platforms, entries, seen = [], {}, [], [], set()
    for line in rows("tools.txt"):
        if line.startswith("builtin:"):
            for n in line[8:].split(","):
                tools[n.strip()] = {"lic": "Built in", "url": "", "use": ""}
            continue
        name, lic, url, use = [p.strip() for p in line.split(" | ")]
        tools[name] = {"lic": lic, "url": "" if url == "-" else url, "use": use}
    for line in rows("platforms.txt"):
        pid, name, first, last, group, note = [p.strip() for p in line.split(" | ")]
        platforms.append({"id": pid, "name": name, "from": int(first), "to": int(last), "group": group, "note": note})
    verified = {}
    vf = DATA / "crosscheck.json"
    if vf.exists():
        verified = json.loads(vf.read_text())
    for p in platforms:
        cat, cur = "", None
        for no, line in enumerate((DATA / f"{p['id']}.txt").read_text(encoding="utf-8").splitlines(), 1):
            where = f"{p['id']}.txt:{no}"
            line = line.rstrip()
            if not line:
                continue
            if line.startswith("### "):
                cur = {"id": slug(p["id"] + " " + line[4:]), "os": p["id"], "cat": cat, "name": line[4:],
                       "ver": "", "ev": "", "loc": [], "tool": [], "cli": [], "gui": "", "note": ""}
                if cur["id"] in seen:
                    # Same name under two headings (for example Unix logon records): add the heading.
                    cur["id"] = slug(p["id"] + " " + cat + " " + line[4:])
                if cur["id"] in seen:
                    errors.append(f"{where}: duplicate id {cur['id']}")
                seen.add(cur["id"])
                entries.append(cur)
            elif line.startswith("## "):
                cat, cur = line[3:], None
            else:
                m = re.match(r"([vetlcgn]): (.+)", line)
                if not m or cur is None:
                    errors.append(f"{where}: cannot read: {line[:60]}")
                    continue
                key, val = KEYS[m[1]], m[2].strip()
                if key == "loc":
                    cur["loc"].append(val)
                elif key == "tool":
                    cur["tool"] = [t.strip() for t in val.split(", ")]
                    errors += [f"{where}: tool not in tools.txt: {t}" for t in cur["tool"] if t not in tools]
                elif key == "cli":
                    if " | " not in val:
                        errors.append(f"{where}: command needs 'label | command'")
                        continue
                    cur["cli"].append(val.split(" | ", 1))
                else:
                    cur[key] = val
    for e in entries:
        for k in ("ver", "ev", "loc", "tool"):
            if not e[k]:
                errors.append(f"{e['id']}: missing {k}")
        if not e["cli"] and not e["gui"]:
            errors.append(f"{e['id']}: needs a command (c:) or a no-command note (g:)")
        e["src"] = verified.get(e["id"], [])
    used = {t for e in entries for t in e["tool"]}
    errors += [f"tools.txt: never used: {t}" for t in tools if t not in used]
    return errors, tools, platforms, entries


def main():
    errors, tools, platforms, entries = load()
    if errors:
        sys.exit("\n".join(errors))
    body = json.dumps({"platforms": platforms, "tools": tools, "entries": entries}, ensure_ascii=False, separators=(",", ":"))
    (ROOT / "docs" / "data.js").write_text("window.DF=" + body.replace("</", "<\\/") + ";\n", encoding="utf-8")
    print(f"{len(entries)} artifacts, {len(platforms)} platforms, {len(tools)} tools, "
          f"{sum(len(e['loc']) for e in entries)} locations, {sum(len(e['cli']) for e in entries)} commands")


if __name__ == "__main__":
    main()
