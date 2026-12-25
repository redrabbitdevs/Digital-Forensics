import { getCollection, type CollectionEntry } from "astro:content";
import systems from "../data/systems.json";
import tools from "../data/tools.json";
import crosscheck from "../data/crosscheck.json";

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
  return entries.map((entry) => {
    if (!entry.id.startsWith(entry.data.system + "/")) throw new Error(`${entry.filePath}: folder and system differ`);
    const id = entry.id.replace("/", "-");
    return { entry, id, ...parts(entry), src: (crosscheck as Record<string, string[]>)[id] ?? [] };
  });
}
