/* Reads version wording such as "XP to 11", "Vista and later" or "2000 and XP; NTFS volumes",
   so the text a reader sees is also what the version filter uses. */
import versions from "../data/versions.json";

const order = ["dos", "win3", "95", "nt", "98", "me", "2000", "xp", "vista", "7", "8", "10", "11"];
const WORDS: [RegExp, string][] = [
  [/\bServer 2025\b/g, "11"], [/\bServer 20(16|19|22)\b/g, "10"], [/\bServer 2012( R2)?\b/g, "8"], [/\bServer 2008 R2\b/g, "7"],
  [/\bServer 2008\b/g, "vista"], [/\bServer 2003\b/g, "xp"], [/\bServer 2000\b/g, "2000"],
  [/\b(10|11) (\d{4}|\d\dH\d)\b/g, "$1"], [/\b2[2-9]H\d\b/g, "11"], [/\bXP SP\d\b/g, "xp"], [/\bNT \d(\.\d+)?\b/g, "nt"],
  [/\bDOS( [\d.]+)?/g, "dos"], [/\bWindows [13]\.\w+/g, "win3"], [/\bWindows (?=\w)/g, ""],
];

/** The versions one phrase names, or null when it does not start with a version. */
function phrase(text: string): string[] | null {
  let t = text.trim();
  for (const [from, to] of WORDS) t = t.replace(from, to);
  t = t.toLowerCase();
  const v = `(${order.join("|")})`;
  const at = (id: string) => order.indexOf(id);
  let m;
  if ((m = t.match(new RegExp(`^${v}\\s+to\\s+${v}\\b`)))) return order.slice(at(m[1]), at(m[2]) + 1);
  if ((m = t.match(new RegExp(`^${v}\\s+and later\\b`)))) return order.slice(at(m[1]));
  if ((m = t.match(new RegExp(`^${v}\\s+and earlier\\b`)))) return order.slice(0, at(m[1]) + 1);
  if ((m = t.match(new RegExp(`^up to ${v}\\b`)))) return order.slice(0, at(m[1]) + 1);
  if ((m = t.match(new RegExp(`^${v}((?:\\s+and\\s+${v})*)(?![\\w.%])`)))) return [m[1], ...(m[2].match(/\w+/g) ?? []).filter((w) => w !== "and")];
  return null;
}
function range(text: string) {
  const found = text.split(/[;,]/).map((part) => phrase(part.replace(/^\s*and\s+/, ""))).filter(Boolean) as string[][];
  return found.length ? new Set(found.flat()) : null;
}

/* Folders, files and logs that first appeared in Vista */
const VISTA = /C:\\Users\\|C:\\ProgramData\\|\\AppData\\|%LOCALAPPDATA%|\\Documents\\|\\winevt\\|\.evtx\b|%4/;
const before = ["dos", "win3", "95", "nt", "98", "me", "2000", "xp"];

/** Versions of one artifact, and of each of its locations. Empty when the system has no version list. */
export function versionsOf(system: string, text: string, loc: string[], where: string) {
  const list = (versions as Record<string, { id: string }[]>)[system]?.map((v) => v.id);
  if (!list) return { on: [], at: [] };
  const fail = (why: string) => { throw new Error(`${where}: ${why}`); };
  const all = range(text.replace(/\([^)]*\)/g, " ").replace(/ +/g, " "));
  const on = list.filter((id) => all?.has(id));
  if (!on.length) fail(`cannot tell which versions "${text}" means; add runsOn, for example "XP to 11"`);
  const at = loc.map((l) => {
    /* Only a note after a space counts, so names such as "Program Files (x86)" are left alone. */
    const notes = [...l.matchAll(/ \(([^()]*)\)/g)].map((m) => range(m[1])).filter(Boolean) as Set<string>[];
    const ids = on.filter((id) => notes.every((n) => n.has(id)));
    if (!ids.length && !notes.some((n) => [...n].some((id) => !list.includes(id)))) fail(`versions of this location do not match the entry: ${l}`);
    if (VISTA.test(l) && ids.some((id) => before.includes(id))) fail(`this location needs "(Vista and later)" or similar: ${l}`);
    return ids;
  });
  for (const id of on) if (!at.some((ids) => ids.includes(id))) fail(`no location listed for version ${id}`);
  return { on, at };
}
