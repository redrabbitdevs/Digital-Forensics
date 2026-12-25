"use strict";
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const {platforms, tools, entries} = window.DF;
const PAGES = ["artifacts", "tools", "order", "time", "about"];
const OLD = ["oldmobile", "dos9x", "classicmac", "retro"];
const ASKS = [
  ["What ran?", /program execution|usage stats|knowledgec|biome|shell history|command prompt|powershell (history|logs)|process creation|processes and command|digital wellbeing|process accounting|program launch|screen time$|core analytics|powerlog/i],
  ["Who logged on?", /^(?!Persistence).*(log-?on (and|records|history)|authentication logs|user accounts|local accounts|local user|wtmpdb|rdp server|user access logging|failed logons|sign-ins|vpn logons|administrator (and [\w ]+ )?logons)/i],
  ["What was opened?", /file and folder access|recent (items|docs|documents|files)|recent tasks|desktop recent|spotlight|quicklook/i],
  ["What was deleted?", /recycle|trash|carving|shadow cop|snapshots|\$usnjrnl|\$i30|fsevents|deleted (files|file)|salvaged|restore points/i],
  ["USB devices", /usb|setupapi|device event logs/i],
  ["Persistence", /persistence|start-up|startup folders|scheduled jobs/i],
  ["Web history", /browser|safari|web history|web and email|quarantine|zone\.identifier/i],
  ["Messages and calls", /messag|sms|whatsapp|call (log|history)|signal|chat|email|mail\b|voicemail/i],
  ["Location", /location|wi-fi|maps|photos/i]
];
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
$("asks").innerHTML = ASKS.map((a, i) => `<button type="button" data-ask="${i}" aria-pressed="false">${esc(a[0])}</button>`).join("");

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
<p class="chk">${esc(chk)} <a href="#${e.id}">Link to this artifact</a></p><p></p>`;
};
const match = () => {
  if (state.only) return entries.filter(e => e.id === state.only);
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter(e => (!state.os || e.os === state.os) && (!state.cat || e.cat === state.cat)
    && (state.ask < 0 || ASKS[state.ask][1].test(e.head)) && words.every(w => e.key.includes(w)));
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
    ask: ASKS[ask] ? ask : -1, only: entries.some(e => e.id === h) ? h : ""});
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

/* Sources */
const SRC = {
  "Reference projects": [["ForensicArtifacts definitions", "https://github.com/ForensicArtifacts/artifacts"], ["Plaso", "https://github.com/log2timeline/plaso"], ["Dissect", "https://github.com/fox-it/dissect"], ["Mobile Verification Toolkit", "https://docs.mvt.re/"], ["Volatility 3", "https://github.com/volatilityfoundation/volatility3"], ["Hindsight", "https://github.com/RyanDFIR/hindsight"], ["UAC", "https://github.com/tclahr/uac"], ["Hayabusa 4.0.0 release notes", "https://github.com/Yamato-Security/hayabusa/releases/tag/v4.0.0"]],
  "Windows": [["Eric Zimmerman's tools: change log", "https://ericzimmerman.github.io/changelog/"], ["Yamato Security: Amcache in SQLite files", "https://github.com/Yamato-Security/ys-amcache-parser/issues/2"], ["DLEAPP: Amcache databases on Windows 11 25H2", "https://github.com/abrignoni/DLEAPP/pull/710"], ["What a Windows 11 feature update does to evidence", "https://alexsta-cybersecurity.com/field-notes/windows-feature-update-evidence/"], ["Windows feature update forensics", "https://thelocalh0st.com/posts/windows-feature-update-evidence/"], ["Microsoft: administrator protection", "https://learn.microsoft.com/en-us/windows/security/application-security/application-control/administrator-protection/"], ["Microsoft: features removed from Windows", "https://learn.microsoft.com/en-us/windows/whats-new/removed-features"], ["Built-in Sysmon in Windows 11", "https://soulbit.nl/en/2026/02/26/sysmon-built-into-windows-11/"], ["File History database", "https://gtworek.github.io/PSBits/filehistory.html"], ["Microsoft: Exchange transport logs", "https://learn.microsoft.com/exchange/mail-flow/transport-logs/transport-logs"], ["AD CS database as evidence", "https://michaelwaterman.nl/2026/03/11/exploring-the-ad-cs-database/"], ["Microsoft: DNS logging", "https://learn.microsoft.com/windows-server/networking/dns/dns-logging-and-diagnostics"], ["Microsoft: Windows 11 26H2", "https://learn.microsoft.com/en-us/windows/whats-new/whats-new-windows-11-version-26h2"], ["Kaspersky: forensic artifacts in Windows 11", "https://securelist.com/forensic-artifacts-in-windows-11/117680/"], ["Andrea Fortuna: Windows 11 PCA artifact", "https://andreafortuna.org/2026/03/19/windows11-pca-artifact/"], ["CyberCX: forensic uses of Microsoft Recall", "https://cybercx.com.au/blog/forensic-applications-of-microsoft-recall"], ["Microsoft: Recall security architecture", "https://blogs.windows.com/windowsexperience/2024/09/27/update-on-recall-security-and-privacy-architecture/"], ["CapabilityAccessManager.db deep dive", "https://medium.com/@cyber.sundae.dfir/capabilityaccessmanager-db-deep-dive-part-2-e44fd9b92933"], ["Microsoft: WMIC removal", "https://support.microsoft.com/kb/5067470"], ["Elcomsoft: BitLocker by default in 24H2", "https://blog.elcomsoft.com/2025/05/forensic-implications-of-bitlocker-by-default-in-windows-11-24h2"], ["Forensic analysis of a Windows 98 system (GIAC)", "https://www.giac.org/paper/gcfa/136/forensic-analysis-windows-98-system/100127"]],
  "Apple": [["Eclectic Light: the active log is getting briefer", "https://eclecticlight.co/2026/12/11/the-active-log-is-getting-briefer/"], ["Wojciech Regula: Application Support protection in macOS 27", "https://wojciechregula.blog/post/golden-gate-appdata-protection/"], ["Csaba Fitzl: user TCC database move in macOS 27", "https://x.com/theevilbit/status/2066443202479976461"], ["osquery: background items on macOS 27", "https://github.com/osquery/osquery/issues/9197"], ["osxphotos: Photos library changes in macOS 27", "https://github.com/RhetTbull/osxphotos/issues/2165"], ["Messages database layout on macOS 27", "https://github.com/mulatta/imessage-database/pull/1"], ["Apple: manage FileVault", "https://support.apple.com/guide/deployment/manage-filevault-with-device-management-dep0a2cb7686/web"], ["MacRumors: macOS 27 and Time Capsule", "https://www.macrumors.com/2026/09/16/macos-27-ends-time-machine-backups-time-capsule/"], ["Elcomsoft: extraction from iOS 27.3", "https://blog.elcomsoft.com/2026/12/ios-forensic-toolkit-update-new-exploit-broader-coverage-and-ios-27-3-support/"], ["Elcomsoft: the iOS 27 recovery menu", "https://blog.elcomsoft.com/2026/08/the-ios-27-recovery-menu-what-it-means-for-forensics/"], ["Elcomsoft: iCloud backups from iOS 27", "https://www.elcomsoft.com/news/892.html"], ["iLEAPP: reading Photos on iOS 27", "https://github.com/abrignoni/iLEAPP/pull/2811"], ["Yogesh Khatri: Siri conversations in macOS 27", "http://www.swiftforensics.com/2026/11/siri-app-conversations.html"], ["Usbliter8 boot-ROM flaw", "https://thehackernews.com/2026/06/unpatchable-usbliter8-exploit-breaks.html"], ["SANS: FOR518 poster update", "https://www.sans.org/blog/new-for518-mac-and-ios-forensic-analysis-poster-update"], ["Andrea Fortuna: menu selections in macOS 26", "https://andreafortuna.org/2026/06/13/macos-tahoe-biome-menuitem/"], ["Mandiant: reviewing macOS unified logs", "https://cloud.google.com/blog/topics/threat-intelligence/reviewing-macos-unified-logs/"], ["Eclectic Light: background items", "https://eclecticlight.co/2026/02/20/in-the-background-identification/"], ["Apple: manage login items and background tasks", "https://support.apple.com/guide/deployment/depdca572563"], ["9to5Mac: notification database move in macOS 15", "https://9to5mac.com/2024/09/01/security-bite-apple-addresses-privacy-concerns-around-notification-center-database-in-macos-sequoia/"], ["Elcomsoft: why iPhone data can expire", "https://blog.elcomsoft.com/2025/10/evidence-preservation-why-iphone-data-can-expire/"], ["Belkasoft: KnowledgeC guide", "https://belkasoft.com/knowledgec-database-forensics-with-belkasoft"], ["SC Media: iOS 26 and shutdown.log", "https://www.scworld.com/brief/ios-26-erases-key-spyware-detection-logs"]],
  "Android and ChromeOS": [["Andrea Fortuna: Android pattern of life", "https://andreafortuna.org/2026/04/23/android-pattern-of-life-hidden-artifacts-reconstruct-daily-routine/"], ["Belkasoft: Android system artifacts", "https://belkasoft.com/android-system-artifacts-forensic-analysis-of-application-usage"], ["RealityNet: Android forensics references", "https://github.com/RealityNet/Android-Forensics-References"], ["Google: Intrusion Logging", "https://support.google.com/android/answer/16927813"], ["Amnesty: Intrusion Logging for forensics", "https://securitylab.amnesty.org/latest/2026/05/android-intrusion-logging-as-a-new-source-of-data-for-consensual-forensic-analysis/"], ["Magnet: Chromebook data locations", "https://www.magnetforensics.com/blog/chromebook-data-locations/"], ["ChromiumOS: cryptohome layout", "https://cos.googlesource.com/third_party/platform2/+/refs/heads/main/cryptohome/docs/filesystem_layout.md"], ["ChromiumOS: logging", "https://chromium.googlesource.com/chromium/src/+/HEAD/docs/chrome_os_logging.md"]],
  "Linux and Unix": [["wtmpdb manual", "https://manpages.debian.org/trixie/wtmpdb/wtmpdb.8.en.html"], ["lastlog2 manual", "https://man7.org/linux/man-pages/man8/lastlog2.8.html"], ["openSUSE: utmp and wtmp are gone", "https://microos.opensuse.org/blog/2023-11-06-utmp-and-wtmp-are-gone"], ["IBM: utmp, wtmp and failedlogin", "https://www.ibm.com/docs/ssw_aix_72/filesreference/utmp.html"], ["IBM: AIX audit subsystem", "https://www.ibm.com/support/pages/aix-audit-audit-subsystem-aix"], ["SANS: Unix logging", "https://sans.org/blog/unix-logging"]],
  "Cloud, AI, firmware and network devices": [["Microsoft: audit log retention", "https://learn.microsoft.com/purview/audit-solutions-overview"], ["Microsoft: Entra ID log retention", "https://learn.microsoft.com/en-us/entra/identity/monitoring-health/reference-reports-data-retention"], ["AWS: CloudTrail event history", "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html"], ["Google Cloud: how long logs are kept", "https://docs.cloud.google.com/logging/docs/store-log-entries"], ["Google Workspace: data retention", "https://knowledge.workspace.google.com/admin/reports/data-retention-and-lag-times"], ["Study of Ollama, LM Studio and llama.cpp artifacts", "https://arxiv.org/abs/2603.23996"], ["Study of the ChatGPT Windows app", "https://arxiv.org/abs/2505.23938"], ["Incident response for AI coding agents", "https://thelocalh0st.com/posts/ai-coding-agent-forensics/"], ["Rapid7: hunting UEFI malware", "https://www.rapid7.com/blog/post/2024/02/29/how-to-hunt-for-uefi-malware-using-velociraptor/"], ["Cisco: IOS XE forensic data collection", "https://sec.cloudapps.cisco.com/security/center/resources/forensic_guides/iosxe_forensic_guide.html"], ["Fortinet: collecting signs of compromise", "https://community.fortinet.com/t5/FortiGate/Technical-Tip-Collect-Indicators-of-Compromise-IoC-debugs-on-a/ta-p/330629"], ["Palo Alto: making a tech support file", "https://knowledgebase.paloaltonetworks.com/KCSArticleDetail?id=kA10g000000ClRl"], ["Mandiant: investigating Ivanti exploitation", "https://cloud.google.com/blog/topics/threat-intelligence/investigating-ivanti-zero-day-exploitation"]],
  "Watches, TVs, vehicles, consoles and HarmonyOS": [["Elcomsoft: Apple Watch, Apple TV and HomePod extraction", "https://blog.elcomsoft.com/2026/09/iot-forensics-on-the-rise-extracting-more-apple-watch-apple-tv-and-homepod-models/"], ["Forensicast: Chromecast with Google TV", "https://github.com/unhcfreg/ForensiCast"], ["Study of Samsung Wear OS watches", "https://arxiv.org/abs/2308.09092"], ["SANS: infotainment and telematics", "https://www.sans.org/blog/digital-forensics-automotive-infotainment-and-telematics-systems"], ["Thesis: forensic analysis of Nintendo Switch", "https://repository.lib.bcit.ca/node/1993"], ["OpenHarmony: HDC tool", "https://gitcode.com/openharmony/docs/blob/master/en/application-dev/dfx/hdc.md"], ["OpenHarmony: crash logs", "https://gitcode.com/openharmony/docs/blob/master/en/application-dev/dfx/cppcrash-guidelines.md"]],
  "Older phones and standards": [["Sailfish OS: messages and calls", "https://docs.sailfishos.org/Support/Help_Articles/Messages/Messages_Exporting_as_Text/"], ["SANS: Windows Phone 8 artifacts", "https://www.sans.org/reading-room/whitepapers/forensics/windows-phone-8-forensic-artifacts-35787"], ["Elcomsoft: BlackBerry backups", "https://blog.elcomsoft.com/2010/09/smartphone-forensics-cracking-blackberry-backup-passwords/"], ["Forensic Focus: Nokia call logs", "https://www.forensicfocus.com/forums/general/nokia-c5-00-contact-call-logs-parsing-issue/"], ["RFC 3227: evidence collection", "https://www.rfc-editor.org/rfc/rfc3227"], ["NIST SP 800-86: forensics in incident response", "https://csrc.nist.gov/pubs/sp/800/86/final"], ["DFIR Artifact Museum (test data)", "https://github.com/AndrewRathbun/DFIRArtifactMuseum"]]
};
$("src").innerHTML = Object.entries(SRC).map(([h, l]) => `<div><h3>${h}</h3><ul>${l.map(([n, u]) => `<li><a href="${esc(u)}" rel="noopener noreferrer" target="_blank">${esc(n)}</a></li>`).join("")}</ul></div>`).join("");
const ok = entries.filter(e => e.src.length).length;
$("cov").textContent = `${ok} of ${entries.length} artifacts share a file or key name with at least one of those projects. The other ${entries.length - ok} do not.`;

window.addEventListener("hashchange", route);
route();
}
