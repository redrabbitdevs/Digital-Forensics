import systems from "../data/systems.json";
import tools from "../data/tools.json";
import { loadArtifacts, loadQuestions } from "../lib/artifacts";

export async function GET() {
  const entries = (await loadArtifacts()).map(({ entry, id, loc, cli, gui, note, src, on, at }) => {
    const d = entry.data;
    return { id, os: d.system, cat: d.category, name: d.title, ver: d.versions, ev: d.shows, loc, tool: d.tools, cli, gui, note, src, ask: d.questions, url: entry.id + "/", ...(on.length ? { on, at } : {}) };
  });
  const questions = (await loadQuestions()).map(({ q }) => ({ id: q.id, label: q.data.label }));
  const list = Object.fromEntries(Object.entries(tools).map(([n, t]) =>
    [n, "builtIn" in t ? { lic: "Built in", url: "", use: "" } : { lic: t.licence, url: t.url, use: t.use }]));
  const body = JSON.stringify({ platforms: systems, tools: list, questions, entries }).replaceAll("</", "<\\/");
  return new Response(`window.DF=${body};\n`, { headers: { "Content-Type": "text/javascript" } });
}
