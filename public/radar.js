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

  /* The sweep turns once when the page opens, then keeps turning while the pointer is over the radar.
     It only ever stops at the end of a turn, so it never jumps back to the start. */
  const radar = document.querySelector(".radar"), sweep = radar.querySelector(".sweep");
  let over = false;
  radar.addEventListener("pointerenter", () => { over = true; sweep.style.animationPlayState = "running"; });
  radar.addEventListener("pointerleave", () => { over = false; });
  sweep.addEventListener("animationiteration", () => { if (!over) sweep.style.animationPlayState = "paused"; });
}
