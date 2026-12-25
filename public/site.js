"use strict";
{
  /* On small screens the left menu folds into a button that stays at the top. */
  const menu = document.querySelector(".menu"), side = document.getElementById("side");
  const open = yes => menu.setAttribute("aria-expanded", yes);
  const isOpen = () => menu?.getAttribute("aria-expanded") === "true";

  /* Bring the current artifact or category into view inside the menu, without moving the page. */
  const reveal = () => {
    const at = side.querySelector("[aria-current=page]") || side.querySelector("[aria-current]");
    if (at) side.scrollTop += at.getBoundingClientRect().top - side.getBoundingClientRect().top - side.clientHeight / 2;
  };
  if (side) reveal();

  menu?.addEventListener("click", () => {
    open(!isOpen());
    if (!isOpen()) return;
    /* Move the button up when the open menu would not fit below it. */
    if (side.getBoundingClientRect().bottom > innerHeight) scrollBy({top: menu.getBoundingClientRect().top, behavior: "instant"});
    reveal();
  });
  document.addEventListener("click", ev => { if (isOpen() && !menu.parentElement.contains(ev.target)) open(false); });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && isOpen()) { open(false); menu.focus({preventScroll: true}); } });
  side?.addEventListener("focusout", ev => { if (isOpen() && ev.relatedTarget && !menu.parentElement.contains(ev.relatedTarget)) open(false); });

  /* A category filters the list on this page, so close the menu and start at the top of the list. */
  side?.addEventListener("click", ev => {
    const a = ev.target.closest("a");
    if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    open(false);
    const list = document.querySelector(".page main");
    if (a.dataset.cat && list) setTimeout(() => { if (list.getBoundingClientRect().top < 0) list.scrollIntoView({behavior: "instant"}); }, 50);
  });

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
