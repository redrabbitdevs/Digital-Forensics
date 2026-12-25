"use strict";
{
  /* The left menu folds away on small screens. */
  const menu = document.querySelector(".menu");
  menu?.addEventListener("click", () => menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true"));

  /* Bring the current artifact into view inside the menu, without moving the page. */
  const side = document.getElementById("side"), at = side?.querySelector("[aria-current=page]");
  if (at) side.scrollTop = at.offsetTop - side.offsetTop - side.clientHeight / 2;

  /* The search box in the header opens the front page with the words filled in. */
  document.querySelector(".find")?.addEventListener("submit", ev => {
    ev.preventDefault();
    const q = ev.target.q.value.trim();
    if (q) location.href = ev.target.action + "#" + new URLSearchParams({q});
  });

  document.addEventListener("click", async ev => {
    const b = ev.target.closest(".copy");
    if (!b) return;
    const pre = b.closest(".command").querySelector("pre");
    try { await navigator.clipboard.writeText(pre.textContent.replace(/\n$/, "")); b.textContent = "Copied"; }
    catch { getSelection().selectAllChildren(pre); b.textContent = "Selected"; }
    setTimeout(() => { b.textContent = "Copy"; }, 1500);
  });

  /* Tools page */
  document.getElementById("tq")?.addEventListener("input", ev => {
    const w = ev.target.value.trim().toLowerCase();
    let n = 0;
    for (const tr of document.querySelectorAll("#tools tbody tr")) { tr.hidden = !tr.textContent.toLowerCase().includes(w); n += !tr.hidden; }
    document.getElementById("notools").hidden = n > 0;
  });
}
