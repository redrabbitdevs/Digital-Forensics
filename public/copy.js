"use strict";
document.addEventListener("click", async ev => {
  const b = ev.target.closest(".copy");
  if (!b) return;
  const pre = b.previousElementSibling;
  try { await navigator.clipboard.writeText(pre.textContent.replace(/\n$/, "")); b.textContent = "Copied"; }
  catch { getSelection().selectAllChildren(pre); b.textContent = "Selected"; }
  setTimeout(() => { b.textContent = "Copy"; }, 1500);
});
