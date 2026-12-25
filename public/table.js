"use strict";
{
  const $ = id => document.getElementById(id);
  const {platforms, questions, entries} = window.DF;
  const base = document.querySelector(".brand").getAttribute("href");
  const table = $("quick"), system = table.dataset.system;
  const byId = new Map(entries.map(e => [e.id, e]));
  const nameOf = id => platforms.find(p => p.id === id).name;
  const rows = [...table.querySelectorAll("tr[data-id]")].map(tr => {
    const e = byId.get(tr.dataset.id);
    return {tr, e, key: [nameOf(e.os), e.cat, e.name, e.ev, e.ver, e.loc.join(" "), e.tool.join(" "), e.cli.join(" "), e.gui, e.note].join(" ").toLowerCase()};
  });
  const state = {q: "", ask: "", cat: ""};
  let shown = [];

  /* Links from the first version of this site: #tools, #windows-amcache, #os=windows&cat=..&ask=0 */
  const OLD = {tools: "tools/", order: "collection-order/", time: "timestamps/", about: "about/"};
  const moved = h => {
    if (system) return "";
    if (OLD[h]) return OLD[h];
    if (byId.has(h)) return byId.get(h).url;
    const p = new URLSearchParams(h), os = p.get("os");
    if (!platforms.some(x => x.id === os)) return "";
    p.delete("os");
    return os + "/" + (p.size ? "#" + p : "");
  };

  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  const detail = e => {
    const tr = el("tr", "open"), td = tr.insertCell();
    td.colSpan = 5;
    const box = el("div", "detail"), left = el("div"), right = el("div"), ul = el("ul");
    e.loc.forEach(l => ul.append(el("li", "path", l)));
    left.append(el("h3", "", "Where it is"), ul);
    if (e.note) left.append(el("h3", "warn", "Caution"), el("p", "", e.note));
    right.append(el("h3", "", "Commands"));
    e.cli.forEach(([label, code]) => {
      const c = el("div", "command"), head = el("div"), b = el("button", "copy", "Copy");
      b.type = "button"; head.append(el("span", "", label), b); c.append(head, el("pre", "", code)); right.append(c);
    });
    if (e.gui) right.append(el("p", "", e.gui));
    right.append(el("h3", "", "Tools"), el("p", "", e.tool.join(", ")));
    box.append(left, right); td.append(box);
    return tr;
  };
  const toggle = (tr, open) => {
    const b = tr.querySelector(".more"), next = tr.nextElementSibling;
    if (next?.classList.contains("open")) next.remove();
    if (open) tr.after(detail(byId.get(tr.dataset.id)));
    b.setAttribute("aria-expanded", open);
  };
  table.addEventListener("click", ev => {
    const b = ev.target.closest(".more");
    if (b) toggle(b.closest("tr"), b.getAttribute("aria-expanded") !== "true");
  });

  const draw = () => {
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    shown = [];
    for (const {tr, e, key} of rows) {
      const ok = (!state.cat || e.cat === state.cat) && (!state.ask || e.ask.includes(state.ask)) && words.every(w => key.includes(w));
      if (!ok && !tr.hidden) toggle(tr, false);
      tr.hidden = !ok;
      if (ok) shown.push(e);
    }
    for (const body of table.tBodies) body.hidden = !body.querySelector("tr[data-id]:not([hidden])");
    $("count").textContent = shown.length + (shown.length === 1 ? " artifact" : " artifacts");
    table.hidden = !shown.length; $("empty").hidden = shown.length > 0;
    $("clear").hidden = !(state.q || state.ask || state.cat);
    if ($("wider")) $("wider").href = base + (state.q ? "#" + new URLSearchParams({q: state.q}) : "");
    document.querySelectorAll(".side a[data-cat]").forEach(a => a.dataset.cat === state.cat ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  };
  const read = () => {
    const h = location.hash.slice(1), to = moved(h);
    if (to) { location.replace(base + to); return; }
    if (h === "main") return;
    /* Without scripts the header search sends ?q= */
    const p = new URLSearchParams(h || location.search), ask = p.get("ask") || "";
    state.q = p.get("q") || "";
    state.ask = (/^\d$/.test(ask) ? questions[ask]?.id : questions.find(q => q.id === ask)?.id) || "";
    state.cat = system && entries.some(e => e.os === system && e.cat === p.get("cat")) ? p.get("cat") : "";
    $("q").value = state.q;
    if ($("ask")) { $("ask").value = state.ask; if ($("ask").selectedIndex < 0) $("ask").value = state.ask = ""; }
    if ($("cat")) $("cat").value = state.cat;
    draw();
  };
  const change = o => {
    Object.assign(state, o);
    const p = new URLSearchParams(Object.entries(state).filter(([, v]) => v));
    history.replaceState(null, "", p.size ? "#" + p : location.pathname);
    draw();
  };
  let timer;
  $("q").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => change({q: $("q").value.trim()}), 120); });
  $("ask")?.addEventListener("change", ev => change({ask: ev.target.value}));
  $("cat")?.addEventListener("change", ev => change({cat: ev.target.value}));
  $("clear").addEventListener("click", () => {
    $("q").value = ""; if ($("ask")) $("ask").value = ""; if ($("cat")) $("cat").value = "";
    change({q: "", ask: "", cat: ""}); $("q").focus();
  });
  $("csv").addEventListener("click", () => {
    /* A leading = + - or @ would run as a formula in a spreadsheet, so those cells get a leading apostrophe. */
    const cell = s => `"${String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const out = [["System", "Category", "Artifact", "Versions", "Evidence", "Locations", "Programs", "Commands", "Caution"]].concat(
      shown.map(e => [nameOf(e.os), e.cat, e.name, e.ver, e.ev, e.loc.join("\n"), e.tool.join(", "), e.cli.map(c => c.join(": ")).join("\n") || e.gui, e.note]));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + out.map(r => r.map(cell).join(",")).join("\r\n")], {type: "text/csv"}));
    a.download = "forensic-artifacts.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  window.addEventListener("hashchange", read);
  read();
}
