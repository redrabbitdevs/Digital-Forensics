"use strict";
{
  const input = document.getElementById("tv"), out = document.getElementById("to");
  const rows = [...document.querySelectorAll("#ts [data-per]")];
  const say = text => { const p = document.createElement("p"); p.textContent = text; out.replaceChildren(p); };
  const convert = () => {
    const raw = input.value.trim();
    if (!/^-?\d{1,20}$/.test(raw)) return say("Enter a whole number.");
    const table = document.createElement("table");
    for (const r of rows) {
      const d = new Date(Number(BigInt(raw) * 1000n / BigInt(r.dataset.per) + BigInt(r.dataset.offset) * 1000n));
      if (isNaN(d) || d.getUTCFullYear() < 1975 || d.getUTCFullYear() > 2045) continue;
      const tr = table.insertRow();
      tr.insertCell().textContent = r.cells[0].textContent;
      const td = tr.insertCell(); td.className = "path"; td.textContent = d.toISOString().replace("T", " ").replace("Z", " UTC");
    }
    table.rows.length ? out.replaceChildren(table) : say("No format gives a date between 1975 and 2045.");
  };
  input.addEventListener("input", convert);
  convert();
}
