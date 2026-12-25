import { getCollection, type CollectionEntry } from "astro:content";
import systems from "../data/systems.json";
import tools from "../data/tools.json";
import crosscheck from "../data/crosscheck.json";
import { versionsOf } from "./versions";

const unescape = (s: string) => s.replace(/\\([\\`*_{}<>\[\]$~|])/g, "$1");

/** Read the locations, commands and caution of one MDX file, for search and the CSV download. */
function parts(entry: CollectionEntry<"artifacts">) {
  const fail = (why: string) => { throw new Error(`${entry.filePath}: ${why}`); };
  const sections = new Map<string, string>();
  for (const block of (entry.body ?? "").trim().split(/^## /m).filter(Boolean)) {
    const cut = block.indexOf("\n");
    sections.set(block.slice(0, cut).trim(), block.slice(cut + 1).trim());
  }
  for (const name of sections.keys()) {
    if (!["Where it is", "Commands", "Caution"].includes(name)) fail(`unknown heading "${name}"`);
  }
  const loc = (sections.get("Where it is") ?? "").split("\n").filter(Boolean).map((line) => {
    if (!line.startsWith("- ")) fail(`location is not a list item: ${line}`);
    const code = line.match(/^- `([^`]+)`(.*)$/);
    return code ? code[1] + unescape(code[2]) : unescape(line.slice(2));
  });
  if (!loc.length) fail("needs at least one location");
  const commands = sections.get("Commands") ?? "";
  const cli: [string, string][] = [];
  const rest = commands.replace(/<Command label=(?:"([^"]*)"|\{(".*?")\})>\s*```\w*\n([\s\S]*?)\n```\s*<\/Command>/g,
    (_, plain, json, code) => { cli.push([plain ?? JSON.parse(json), code]); return ""; }).trim();
  if (rest.includes("<Command")) fail("cannot read a command block");
  if (!cli.length && !rest) fail("needs a command, or a sentence that says there is none");
  return { loc, cli, gui: unescape(rest), note: unescape(sections.get("Caution") ?? "") };
}

const rank = new Map(systems.map((s, i) => [s.id, i]));

export async function loadArtifacts() {
  const entries = (await getCollection("artifacts"))
    .sort((a, b) => rank.get(a.data.system)! - rank.get(b.data.system)! || a.data.order - b.data.order);
  const used = new Set(entries.flatMap((e) => e.data.tools));
  const unused = Object.keys(tools).filter((t) => !used.has(t));
  if (unused.length) throw new Error(`src/data/tools.json: never used: ${unused.join(", ")}`);
  const questions = new Set((await getCollection("questions")).map((q) => q.id));
  return entries.map((entry) => {
    const unknown = entry.data.questions.filter((q) => !questions.has(q));
    if (unknown.length) throw new Error(`${entry.filePath}: no such question: ${unknown.join(", ")}`);
    if (!entry.id.startsWith(entry.data.system + "/")) throw new Error(`${entry.filePath}: folder and system differ`);
    const id = entry.id.replace("/", "-");
    const body = parts(entry), d = entry.data;
    return { entry, id, ...body, ...versionsOf(d.system, d.runsOn ?? d.versions, body.loc, entry.filePath!), src: (crosscheck as Record<string, string[]>)[id] ?? [] };
  });
}

/** The nine questions, with every artifact they name looked up. */
export async function loadQuestions() {
  const all = new Map((await loadArtifacts()).map((a) => [a.entry.id, a]));
  const questions = (await getCollection("questions")).sort((a, b) => a.data.order - b.data.order);
  return questions.map((q) => {
    const find = (id: string) => {
      const a = all.get(id);
      if (!a) throw new Error(`${q.filePath}: no such artifact: ${id}`);
      return a;
    };
    const cells = Object.entries(q.data.startWith).map(([system, ids]) => ({
      system,
      picks: ids.map(find),
      total: [...all.values()].filter((a) => a.entry.data.system === system && a.entry.data.questions.includes(q.id)).length,
    }));
    return { q, cells, rows: q.data.compare.map((row) => ({ ...row, target: find(row.artifact) })) };
  });
}

/** Names without a long trailing explanation, for menus and narrow table cells. */
export const shortName = (name: string) => name.length > 26 ? name.replace(/ \([^()]*\)$/, "") : name;

/** A link inside this site, whatever folder it is published in. */
export const link = (path = "") => import.meta.env.BASE_URL.replace(/\/?$/, "/") + path;
export const filter = (o: Record<string, string>) => "#" + new URLSearchParams(o);
