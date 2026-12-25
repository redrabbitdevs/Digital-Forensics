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
    return {tr, e, path: tr.querySelector(".path"), at: e.loc, key: [nameOf(e.os), e.cat, e.name, e.ev, e.ver, e.tool.join(" "), e.cli.join(" "), e.gui, e.note].join(" ").toLowerCase()};
  });
  const state = {q: "", ask: "", cat: "", ver: "", sys: ""};

  /* Menus with several choices: versions on a system page, systems on the front page */
  const picks = ["ver", "sys"].filter($).map(id => {
    const box = $(id), ticks = [...box.querySelectorAll("input")], clear = box.querySelector("button"), now = $(id + "-now");
    const set = value => {
      const want = value.split(",");
      ticks.forEach(t => { t.checked = want.includes(t.value); });
      const names = ticks.filter(t => t.checked).map(t => t.nextElementSibling.textContent);
      now.textContent = !names.length ? box.dataset.any : names.length === 1 ? names[0] : names.length + " selected";
      box.classList.toggle("on", names.length > 0);
      clear.disabled = !names.length;
      return ticks.filter(t => t.checked).map(t => t.value).join(",");
    };
    ticks.forEach(t => t.addEventListener("change", () => change({[id]: set(ticks.filter(x => x.checked).map(x => x.value).join(","))})));
    clear.addEventListener("click", () => { change({[id]: set("")}); ticks[0].focus(); });
    box.addEventListener("keydown", ev => { if (ev.key === "Escape" && box.open) { box.open = false; box.querySelector("summary").focus(); } });
    document.addEventListener("click", ev => { if (!box.contains(ev.target)) box.open = false; });
    box.addEventListener("focusout", ev => { if (ev.relatedTarget && !box.contains(ev.relatedTarget)) box.open = false; });
    return {id, set};
  });

  /* The locations that apply to the chosen versions. NT and 2000 keep Windows in C:\WINNT. */
  const chosen = () => state.ver ? state.ver.split(",") : [];
  const places = e => {
    const v = chosen();
    if (!v.length || !e.at) return e.loc;
    const old = v.every(x => x === "nt" || x === "2000");
    return e.loc.filter((l, i) => e.at[i].some(x => v.includes(x))).map(l => old ? l.replace(/^C:\\Windows\\/, "C:\\WINNT\\") : l);
  };
  let last = "";
  const relocate = () => {
    if (state.ver === last) return;
    last = state.ver;
    for (const r of rows) {
      r.at = places(r.e);
      r.path.textContent = r.at[0] || "";
      if (r.at.length > 1) r.path.append(el("small", "", `and ${r.at.length - 1} more`));
      if (r.tr.nextElementSibling?.classList.contains("open")) { toggle(r.tr, false); toggle(r.tr, true); }
    }
    if ($("moved")) $("moved").hidden = !chosen().some(x => ["nt", "2000", "xp"].includes(x));
  };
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
    const here = places(e), others = e.loc.length - here.length;
    here.forEach(l => ul.append(el("li", "path", l)));
    left.append(el("h3", "", "Where it is"), ul);
    if (others) left.append(el("p", "", others === 1 ? "1 location for other versions is not shown." : `${others} locations for other versions are not shown.`));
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
    const v = chosen(), systems = state.sys ? state.sys.split(",") : [];
    relocate();
    shown = [];
    for (const {tr, e, key, at} of rows) {
      const text = words.length ? key + " " + at.join(" ").toLowerCase() : "";
      const ok = (!state.cat || e.cat === state.cat) && (!state.ask || e.ask.includes(state.ask)) && words.every(w => text.includes(w))
        && (!v.length || e.on.some(x => v.includes(x))) && (!systems.length || systems.includes(e.os));
      if (!ok && !tr.hidden) toggle(tr, false);
      tr.hidden = !ok;
      if (ok) shown.push(e);
    }
    for (const body of table.tBodies) body.hidden = !body.querySelector("tr[data-id]:not([hidden])");
    $("count").textContent = shown.length + (shown.length === 1 ? " artifact" : " artifacts");
    table.hidden = !shown.length; $("empty").hidden = shown.length > 0;
    $("clear").hidden = !Object.values(state).some(Boolean);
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
    picks.forEach(({id, set}) => { state[id] = set(p.get(id) || ""); });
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
    picks.forEach(({set}) => set(""));
    change({q: "", ask: "", cat: "", ver: "", sys: ""}); $("q").focus();
  });
  $("csv").addEventListener("click", () => {
    /* A leading = + - or @ would run as a formula in a spreadsheet, so those cells get a leading apostrophe. */
    const cell = s => `"${String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const out = [["System", "Category", "Artifact", "Versions", "Evidence", "Locations", "Programs", "Commands", "Caution"]].concat(
      shown.map(e => [nameOf(e.os), e.cat, e.name, e.ver, e.ev, places(e).join("\n"), e.tool.join(", "), e.cli.map(c => c.join(": ")).join("\n") || e.gui, e.note]));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + out.map(r => r.map(cell).join(",")).join("\r\n")], {type: "text/csv"}));
    a.download = "forensic-artifacts.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  window.addEventListener("hashchange", read);
  read();
}
