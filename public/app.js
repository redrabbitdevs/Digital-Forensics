"use strict";
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const {platforms, tools, questions, entries} = window.DF;
const PAGES = ["artifacts", "tools", "order", "time", "about"];
const OLD = ["oldmobile", "dos9x", "classicmac", "retro"];
entries.forEach((e, i) => {
  e.i = i;
  e.head = e.cat + " " + e.name + " " + e.ev;
  e.key = [platforms.find(p => p.id === e.os).name, e.head, e.ver, e.loc.join(" "), e.tool.join(" "), e.cli.join(" "), e.note].join(" ").toLowerCase();
});
const state = {os: "", cat: "", q: "", ask: -1, only: ""};

/* Pickers */
const START = 1964, END = new Date().getFullYear(), pct = y => (y - START) / (END - START) * 100;
$("tl").innerHTML = platforms.map(p => {
  const n = entries.filter(e => e.os === p.id).length;
  const bar = p.from ? `<b style="left:${pct(p.from)}%;width:${pct(p.to || END) - pct(p.from)}%"></b>` : "";
  return `<button type="button" data-os="${p.id}" class="${OLD.includes(p.id) ? "old" : ""}" aria-pressed="false" title="${esc(p.note)}"><span>${esc(p.name)}</span><i>${bar}</i><em>${n}</em></button>`;
}).join("");
$("asks").innerHTML = questions.map((a, i) => `<button type="button" data-ask="${i}" aria-pressed="false">${esc(a.label)}</button>`).join("");

/* Artifact list */
const body = e => {
  const list = e.loc.map(l => `<li class="path">${esc(l)}</li>`).join("");
  const cmds = e.cli.map(([l, c]) => `<div class="cmd"><span>${esc(l)}</span><div><pre tabindex="0">${esc(c)}</pre><button type="button" class="copy">Copy</button></div></div>`).join("");
  const gui = e.gui ? `<p>${esc(e.gui)}</p>` : "";
  const tl = e.tool.map(t => { const u = tools[t].url; return `<li>${u ? `<a href="${esc(u)}" rel="noopener noreferrer" target="_blank" title="${esc(tools[t].use)}">${esc(t)}</a>` : esc(t)}</li>`; }).join("");
  const chk = e.src.length ? `A name in this entry also appears in the source of ${e.src.join(", ")}.` : "Not matched to a reference project. Confirm on a test system.";
  return `<div class="body"><div><h4>Location</h4><ul>${list}</ul></div>
<div><h4>Command line</h4>${cmds}${gui}<h4>Programs</h4><ul class="tools">${tl}</ul></div></div>
${e.note ? `<p class="note"><b>Caution.</b> ${esc(e.note)}</p>` : ""}
<p class="chk">${esc(chk)} <a href="${e.url}">Open the full page</a></p><p></p>`;
};
const match = () => {
  if (state.only) return entries.filter(e => e.id === state.only);
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter(e => (!state.os || e.os === state.os) && (!state.cat || e.cat === state.cat)
    && (state.ask < 0 || e.ask.includes(questions[state.ask].id)) && words.every(w => e.key.includes(w)));
};
let shown = [];
const draw = () => {
  shown = match();
  document.querySelectorAll("[data-os]").forEach(b => b.setAttribute("aria-pressed", b.dataset.os === state.os));
  document.querySelectorAll("[data-ask]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.ask === state.ask));
  const cats = state.os ? [...new Set(entries.filter(e => e.os === state.os).map(e => e.cat))] : [];
  $("cat").hidden = cats.length < 2;
  $("cat").innerHTML = `<option value="">All categories</option>` + cats.map(c => `<option${c === state.cat ? " selected" : ""}>${esc(c)}</option>`).join("");
  $("count").textContent = shown.length + (shown.length === 1 ? " artifact" : " artifacts");
  $("clear").hidden = !(state.os || state.q || state.ask >= 0 || state.only);
  $("open").textContent = "Open all";
  let html = "", os = "", cat = "";
  for (const e of shown) {
    if (e.os !== os) {
      const p = platforms.find(x => x.id === e.os);
      html += (os ? "</div></div>" : "") + `<div class="os"><h2>${esc(p.name)}</h2><p>${esc(p.note)}</p>`;
      os = e.os; cat = "";
    }
    if (e.cat !== cat) { html += (cat ? "</div>" : "") + `<h3>${esc(e.cat)}</h3><div>`; cat = e.cat; }
    html += `<details data-i="${e.i}"><summary><span><strong>${esc(e.name)}</strong><small>${esc(e.ver)}</small></span><span>${esc(e.ev)}</span></summary></details>`;
  }
  $("results").innerHTML = html ? html + "</div></div>" : `<div class="empty"><h3>No artifacts match</h3><p>Try fewer words, or clear the filters to search every system.</p></div>`;
  const first = $("results").querySelector("details");
  if (first && (shown.length <= 3 || !state.q)) { fill(first); first.open = true; }
};
const fill = d => { if (d.children.length === 1) d.insertAdjacentHTML("beforeend", body(entries[d.dataset.i])); };
$("results").addEventListener("click", ev => { const s = ev.target.closest("summary"); if (s) fill(s.parentNode); });
$("results").addEventListener("toggle", ev => { if (ev.target.open) fill(ev.target); }, true);

/* Address bar: #page, #artifact-id or #os=..&cat=..&q=..&ask=.. */
const save = () => {
  const p = new URLSearchParams();
  if (state.os) p.set("os", state.os);
  if (state.cat) p.set("cat", state.cat);
  if (state.q) p.set("q", state.q);
  if (state.ask >= 0) p.set("ask", state.ask);
  history.replaceState(null, "", "#" + (p.toString() || "artifacts"));
};
const page = name => {
  PAGES.forEach(p => { $("p-" + p).hidden = p !== name; });
  $("top").hidden = name !== "artifacts";
  document.querySelectorAll("nav a").forEach(a => a.hash === "#" + name ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
};
const route = () => {
  const h = location.hash.slice(1);
  if (h === "results") return;
  if (PAGES.includes(h) && h !== "artifacts") { page(h); window.scrollTo(0, 0); return; }
  const p = new URLSearchParams(h.includes("=") ? h : "");
  const ask = p.has("ask") ? +p.get("ask") : -1;
  Object.assign(state, {os: platforms.some(x => x.id === p.get("os")) ? p.get("os") : "", cat: p.get("cat") || "", q: p.get("q") || "",
    ask: questions[ask] ? ask : -1, only: entries.some(e => e.id === h) ? h : ""});
  $("q").value = state.q;
  page("artifacts"); draw();
  if (state.only) $("p-artifacts").scrollIntoView();
};
const change = o => { Object.assign(state, {only: ""}, o); save(); page("artifacts"); draw(); };
/* On small screens the list starts below the pickers, so bring it into view after a choice. */
const reveal = () => { if ($("p-artifacts").getBoundingClientRect().top > innerHeight * .75) $("p-artifacts").scrollIntoView(); };
let timer;
$("q").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => change({q: $("q").value.trim()}), 120); });
$("tl").addEventListener("click", ev => { const b = ev.target.closest("[data-os]"); if (b) change({os: state.os === b.dataset.os ? "" : b.dataset.os, cat: ""}); if (b && state.os) reveal(); });
$("asks").addEventListener("click", ev => { const b = ev.target.closest("[data-ask]"); if (b) change({ask: state.ask === +b.dataset.ask ? -1 : +b.dataset.ask}); if (b && state.ask >= 0) reveal(); });
$("cat").addEventListener("change", () => change({cat: $("cat").value}));
$("clear").addEventListener("click", () => { $("q").value = ""; change({os: "", cat: "", q: "", ask: -1}); });
$("open").addEventListener("click", () => {
  const open = $("open").textContent === "Open all";
  document.querySelectorAll("#results details").forEach(d => { if (open) fill(d); d.open = open; });
  $("open").textContent = open ? "Close all" : "Open all";
});
$("csv").addEventListener("click", () => {
  /* A leading = + - or @ would run as a formula in a spreadsheet, so those cells get a leading apostrophe. */
  const cell = s => `"${String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [["System", "Category", "Artifact", "Versions", "Evidence", "Locations", "Programs", "Commands", "Caution"]].concat(
    shown.map(e => [platforms.find(p => p.id === e.os).name, e.cat, e.name, e.ver, e.ev, e.loc.join("\n"), e.tool.join(", "), e.cli.map(c => c.join(": ")).join("\n") || e.gui, e.note]));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\r\n")], {type: "text/csv"}));
  a.download = "forensic-artifacts.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
document.addEventListener("click", async ev => {
  const b = ev.target.closest(".copy");
  if (!b) return;
  const pre = b.previousElementSibling;
  try { await navigator.clipboard.writeText(pre.textContent); b.textContent = "Copied"; }
  catch { getSelection().selectAllChildren(pre); b.textContent = "Selected"; }
  setTimeout(() => { b.textContent = "Copy"; }, 1500);
});

/* Tools */
const uses = {};
entries.forEach(e => e.tool.forEach(t => { uses[t] = (uses[t] || 0) + 1; }));
const drawTools = () => {
  const w = $("tq").value.toLowerCase();
  const rows = Object.entries(tools).filter(([n, t]) => t.use && (n + t.use + t.lic).toLowerCase().includes(w)).sort((a, b) => a[0].localeCompare(b[0]));
  $("tt").innerHTML = rows.map(([n, t]) => `<tr><td><strong>${t.url ? `<a href="${esc(t.url)}" rel="noopener noreferrer" target="_blank">${esc(n)}</a>` : esc(n)}</strong></td><td>${esc(t.use)}</td><td data-l="Licence">${esc(t.lic)}</td><td data-l="Artifacts"><a href="#q=${encodeURIComponent(n)}">${uses[n]}</a></td></tr>`).join("")
    || `<tr><td>No tools match.</td></tr>`;
};
$("tq").addEventListener("input", drawTools);
drawTools();

/* Timestamps */
const TS = [
  ["Windows FILETIME", "100 ns since 1601", "NTFS, registry, event logs, prefetch", "datetime(x/10000000-11644473600,'unixepoch')", 10000000n, -11644473600n],
  ["WebKit or Chrome", "Microseconds since 1601", "Chromium history, cookies and downloads", "datetime(x/1000000-11644473600,'unixepoch')", 1000000n, -11644473600n],
  ["Unix seconds", "Seconds since 1970", "Linux, macOS TCC, many apps", "datetime(x,'unixepoch')", 1n, 0n],
  ["Unix milliseconds", "Milliseconds since 1970", "Android, Java, JavaScript", "datetime(x/1000,'unixepoch')", 1000n, 0n],
  ["Unix microseconds (PRTime)", "Microseconds since 1970", "Firefox", "datetime(x/1000000,'unixepoch')", 1000000n, 0n],
  ["Mac absolute time", "Seconds since 2001", "Core Data databases on macOS and iOS", "datetime(x+978307200,'unixepoch')", 1n, 978307200n],
  ["Mac absolute time, nanoseconds", "Nanoseconds since 2001", "iMessage from iOS 11 and macOS 10.13", "datetime(x/1000000000+978307200,'unixepoch')", 1000000000n, 978307200n],
  ["HFS and HFS+", "Seconds since 1904", "HFS (local time), HFS+ (UTC), QuickTime files", "datetime(x-2082844800,'unixepoch')", 1n, -2082844800n],
  ["FAT and DOS", "Packed date and time, 2-second steps", "FAT, ZIP, shell items", "Read with fls or exiftool. FAT and ZIP times are local; shell items are UTC"],
  ["OLE Automation date", "Days since 30 Dec 1899", "SRUM and other ESE columns, Office", "datetime((x-25569)*86400,'unixepoch')", 0n],
  ["SYSTEMTIME", "16-byte structure", "Registry network profiles, scheduled tasks", "Read the fields: year, month, weekday, day, hour, minute, second"]
];
$("ts").innerHTML = TS.map(t => `<tr><td><strong>${t[0]}</strong></td><td>${t[1]}</td><td data-l="Found in">${t[2]}</td><td>${t.length > 4 ? `<code>${esc(t[3])}</code>` : esc(t[3])}</td></tr>`).join("");
const convert = () => {
  const raw = $("tv").value.trim();
  if (!/^-?\d{1,20}$/.test(raw)) { $("to").innerHTML = "<p>Enter a whole number.</p>"; return; }
  const v = BigInt(raw);
  const out = TS.filter(t => t.length > 5).map(t => {
    const d = new Date(Number((v * 1000n) / t[4] + t[5] * 1000n));
    return isNaN(d) || d.getUTCFullYear() < 1975 || d.getUTCFullYear() > 2045 ? "" : `<tr><td>${t[0]}</td><td><strong>${d.toISOString().replace("T", " ").replace("Z", " UTC")}</strong></td></tr>`;
  }).join("");
  $("to").innerHTML = out ? `<table><tbody>${out}</tbody></table>` : "<p>No format gives a date between 1975 and 2045.</p>";
};
$("tv").addEventListener("input", convert);
convert();

/* How many entries match a reference project */
const ok = entries.filter(e => e.src.length).length;
$("cov").textContent = `${ok} of ${entries.length} artifacts share a file or key name with at least one of those projects. The other ${entries.length - ok} do not.`;

window.addEventListener("hashchange", route);
route();
}
