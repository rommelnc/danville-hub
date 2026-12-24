// Who to call: every office that serves the town you picked, and what we still don't know.
import { CALLS } from "./data.js";
import { ours, state, town } from "./state.js";
import * as T from "./today.js";
import { checked, crumb, icon, out, phone, scene, tile } from "./parts.js";

/** The day an office opens again, when its own list says it's shut today. With the date: "Tuesday" alone could be two different days on one page. */
function reopens(c) {
  if (c.library) return T.sure("library", state.day) === "closed" ? T.library(c.library).nextOpen(state.day) : "";
  const now = c.closed?.find(([from, to]) => from <= state.day && state.day <= to);
  return now ? T.add(now[1], 1) : "";
}
const until = (day) => `<p class="state shut">Closed until ${T.daysTo(state.day, day) === 1 ? "tomorrow" : T.long(day)}</p>`;
/** One office. Its name links to the page where we read the number. */
export const callRow = (c) => `<li>${tile(c.tile)}<div class="who"><p class="org">${c.need}</p>
    <p class="soft">${c.unknown ?? out(c.src, c.who)}</p>${reopens(c) ? until(reopens(c)) : ""}${c.where ? `<p class="soft">${c.where}</p>` : ""}${c.note ? `<p class="soft">${c.note}</p>` : ""}${c.unsure ? `<p class="maybe small">${icon("ask")}${c.unsure}</p>` : ""}</div>
  ${c.unknown ? "" : `<p class="reach">${c.first ? `<a class="now" href="tel:${c.first}" aria-label="Call ${c.first} first">${c.first}</a>` : ""}${c.tel ? phone(c.tel, c.need) : out(c.src, c.link + icon("out"), "go").replace("<a ", `<a aria-label="${c.link}: ${c.need}" `)}</p>`}</li>`;

const AREAS = ["Safety", "Your home", "School and library", "Around town"];
const anchor = (area) => "area-" + area.toLowerCase().replace(/ /g, "-");

export function pageWho() {
  const calls = ours(CALLS);
  return { title: "Who to call", body: scene("low short", "#who", `
      ${crumb("#today", "Today")}
      <div class="say"><h1><b>Who to call</b> ${town().at}.</h1></div>
      <div class="ring"><a class="big" href="tel:911">${icon("phone")}<span>Emergency: 911</span></a></div>
      <button class="field as" data-open="search">${icon("search")}<span>Garbage, permit, power…</span></button>
      <nav class="jumps" aria-label="On this page">${AREAS.map((area) => `<a href="#who" data-jump="#${anchor(area)}">${area}</a>`).join("")}</nav>`, "phone") + `
    <section class="band"><div class="wrap">
      ${AREAS.map((area) => `<section class="area" id="${anchor(area)}"><h2>${area}</h2><ul class="calls">${calls.filter((c) => c.area === area).map(callRow).join("")}</ul></section>`).join("")}
      <p class="receipt from">${icon("source")}<span>We read each number on that office’s own page, on ${checked()}. Tap an office’s name to see the page. Know one we’re missing? <button class="textlink" data-open="report">Tell us</button>.</span></p>
    </div></section>` };
}
