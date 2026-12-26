"use strict";
{
  /* Pointing at a system on the radar shows its figures beside it. */
  const box = document.getElementById("readout"), svg = document.querySelector(".radar svg");
  const [name, years] = box.querySelectorAll("p > *"), figures = box.querySelectorAll("dd");
  const rest = {name: name.textContent, years: years.textContent, ...box.dataset};
  const show = d => {
    name.textContent = d.name; years.textContent = d.years;
    [d.count, d.paths, d.commands].forEach((n, i) => { figures[i].textContent = Number(n).toLocaleString("en"); });
  };
  const on = ev => { const a = ev.target.closest("a"); show(a ? a.dataset : rest); };
  svg.addEventListener("pointerover", on);
  svg.addEventListener("focusin", on);
  svg.addEventListener("pointerleave", () => show(rest));
  svg.addEventListener("focusout", () => show(rest));
}
