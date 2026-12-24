// The kitchen drawing on the permit guide. It redraws as you tick what is changing: new things in orange, removed things dashed.
const outlet = (x, y, cls = "") => `<g class="${cls}"><circle cx="${x}" cy="${y}" r="9"/><path d="M${x - 4} ${y - 13}v26M${x + 4} ${y - 13}v26"/></g>`;
const sink = (x, y, cls = "") => `<g class="${cls}"><rect x="${x - 38}" y="${y - 19}" width="76" height="38" rx="9"/><path d="M${x} ${y - 19}v13"/><circle cx="${x}" cy="${y + 4}" r="3"/></g>`;

export function floorPlan(has) {
  const island = has("island"), move = has("move"), outlets = has("outlets"), walls = has("walls"), gas = has("gas"), bigger = has("bigger");
  const changes = [island && "a new island", move && "a sink in a new place", outlets && "new outlets", walls && "a wall taken out", gas && "a gas stove", bigger && "added space"].filter(Boolean);
  return `<svg viewBox="40 34 586 ${bigger ? 490 : 366}" role="img" aria-label="Floor plan of a kitchen${changes.length ? " with " + changes.join(", ") : ", with everything where it is now"}">
    <g class="thin">
      <path d="M72 62h448v58H130v196H72z" class="counter"/>
      <rect x="452" y="62" width="62" height="64" rx="4" class="solid"/><path d="M452 112h62"/>
      <g class="${gas ? "new" : "solid"}"><rect x="76" y="176" width="52" height="68" rx="4"/><circle cx="92" cy="194" r="8"/><circle cx="113" cy="194" r="8"/><circle cx="92" cy="226" r="8"/><circle cx="113" cy="226" r="8"/></g>
      ${gas ? '<path class="line-new" d="M102 246v126"/>' : ""}
      ${sink(290, 91, move ? "gone" : "solid")}
      ${outlet(400, 80)}${outlet(222, 80)}${outlet(90, 292)}
    </g>
    ${island ? '<rect class="new pop" x="222" y="222" width="216" height="80" rx="6"/>' : ""}
    ${move ? `<path class="line-new" marker-end="url(#tip)" d="${island ? "M300 122Q318 170 326 226" : "M246 104Q226 122 212 104"}"/>${sink(...(island ? [322, 262] : [168, 91]), island ? "new-line pop" : "new pop")}` : ""}
    ${outlets ? outlet(360, 80, "new pop") + outlet(90, 148, "new pop") + (island ? outlet(418, 262, "new pop") : outlet(506, 200, "new pop")) : ""}
    <g class="wall"><path d="M205 56H66V${bigger ? 368 : 374}M66 374${bigger ? "" : "h176"}M375 56h151v${walls ? 26 : 194}M526 ${walls ? 342 : 336}v${walls ? 32 : 38}${bigger ? "" : "H338"}"/></g>
    ${walls ? '<path class="wall-gone" d="M526 90v252"/>' : ""}
    <g class="window"><path d="M205 50h170M205 56h170M205 62h170"/>${bigger ? "" : '<path d="M242 368h96M242 374h96M242 380h96"/>'}</g>
    ${walls ? "" : '<g class="thin"><path d="M526 250h84M610 250A84 84 0 0 1 526 334" class="door"/></g>'}
    ${bigger ? '<path class="wall-new pop" d="M66 368V500H526V374"/><path class="wall-gone" d="M66 374h460"/>' : ""}
    <g class="names">
      ${move ? "" : '<text x="290" y="148">Sink</text>'}<text x="512" y="154" class="end">Fridge</text><text x="146" y="218" class="start">${gas ? "Gas stove" : "Stove"}</text>
      ${island ? `<text x="330" y="${move ? 332 : 272}" class="${move ? "" : "on-new"}">${move ? "Island with the sink" : "Island"}</text>` : ""}
      ${move && !island ? '<text x="168" y="148">Sink</text>' : ""}
      ${bigger ? '<text x="296" y="446">New space</text>' : ""}
      <text x="578" y="${walls ? 232 : 220}" class="room">Dining</text>
    </g>
    <defs><marker id="tip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" class="tip"/></marker></defs>
  </svg>`;
}
