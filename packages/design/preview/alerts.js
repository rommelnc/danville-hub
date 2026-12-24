// When someone types a danger, help comes before any answer. One rule for the whole site: when in doubt, show it.
import { icon, out } from "./parts.js";

const NOT_NOW = /\bnon.?emergency|\bnot an? emergency/;
const CRISIS = /\b(suicid\w*|(kill|hurt|harm|cut)(ing)? ?(my|him|her|them)sel(f|ves)|self.?harm|want(s|ed)? to die|better off dead|end (my|his|her|their) life|end it all|dont want to (live|be here|be alive))\b/;
const GAS = /\b(gass?|propane) (leak|smell|odou?r|line (hit|cut|broke|burst|rupture|leak))|\bleak\w*( \w+)? (gas|propane)\b|\b(smell|stink|hiss)\w*\b.*\b(gass?|propane)\b|\b(gass?|propane)\b.*\b(smell|leak|hiss)|\brotten eggs?\b/;
const CO = /\bmonoxide\b|\bco (alarm|detector|poison)/;
const LINE = /\b(tree|branch|limb|car|truck)\b.*\b(power|electric\w*|utility) ?(line|wire|pole|cable)s?\b|\b(line|wire|pole|cable)s?\b.*\b(down|downed|fell|fallen|falling|hanging|broken?|snapped|spark\w*|touching|on the ground|on fire)\b|\b(down|downed|fallen|hanging|broken|live|sparking) (power |electric\w* |utility )?(line|wire|pole|cable)s?\b|\b(line|wire|pole|cable)s?\b.* (on|in|over|across) (my|the|our|a) (car|truck|house|roof|fence|yard|street|road|ground|driveway|tree|lawn|sidewalk)\b|\bspark(s|ing)\b|\btransformer\b|\belectrocut|\belectric shock\b/;
const FIRE = /\bfire\b(?! (station|district|permit|code|pit|hydrant|marshal|extinguisher|safety|sprinkler|escape|drill))|\bsmok(e|ey|y|ing)\b(?! (detector|alarm) (batter|install|replac))|\bflames?\b|\bburning\b|\bexplo(de|sion|ded)|\bwildfires?\b/;
const DANGER = /\b(911|emergency|ambulance|paramedics?|heart attack|stroke|seizure|chok(e|ed|es|ing)|(not|cant|stopped) breath\w*|unconscious|passed out|collapsed|bleeding|overdos\w*|poison(ed|ing)?|drown\w*|intruder|break(ing)? in(to)?|broke in|burglar\w*|robb(ed|ery|ing)|gun(s|shots?|man)?|shoot(er|ing)|shots fired|stabb\w*|attacked|attacking|assault\w*|kidnap\w*|car (accident|crash)|crash(ed)?|flood\w*|injured|(is|got|badly) hurt|(someone|somebody|he|she|they|mom|dad|child|kid|baby|son|daughter) (fell|collapsed)|earthquake|evacuat\w*|(lost|missing) (my )?(child|kid|son|daughter|boy|girl|toddler|baby|person|mom|dad|mother|father|husband|wife))\b/;

const dial = (tel, words, quiet) => `<a class="btn${quiet ? " quiet" : ""}" href="tel:${tel.length === 3 ? tel : "+1" + tel.replace(/\D/g, "").slice(-10)}">${icon("phone")}${words}</a>`;
const PGE = dial("1-800-743-5000", "PG&E 1-800-743-5000", true), NOW = dial("911", "Call 911");
const card = (title, text, buttons, cls = "urgent") => `<div class="hit ${cls}" role="alert"><strong>${title}</strong>${text ? `<p>${text}</p>` : ""}<p class="do">${buttons}</p></div>`;

/** The alert for these words, or "" when there is no danger in them. only: nothing else should be on the screen. */
export function alertFor(text) {
  const t = text.toLowerCase().replace(/[’']/g, "");
  if (CRISIS.test(t)) return { only: true, html: card("You don’t have to handle this alone.", "Call or text 988, the Suicide and Crisis Lifeline. Someone is there right now, day or night. If you’re in danger, call 911.", dial("988", "Call 988") + `<a class="btn quiet" href="sms:988">Text 988</a>` + dial("911", "Call 911", true), "care") };
  if (GAS.test(t)) return { html: card("Smell gas? Leave now.", `Once you’re well away from it, call 911, and then PG&E. Don’t use your phone near the smell: ${out("gas", "PG&E says")} it can set the gas off.`, NOW + PGE) };
  if (CO.test(t)) return { html: card("Carbon monoxide? Get outside now.", `Then call 911, and ${out("co", "don’t go back in")} until the firefighters say you can.`, NOW) };
  if (LINE.test(t)) return { html: card("Stay away from it, and call 911.", `Then call PG&E. If a line is on your car, ${out("lines", "stay inside")} until help comes.`, NOW + PGE) };
  if (FIRE.test(t)) return { html: card("Fire or smoke? Get out.", `Call 911 ${out("housefire", "once you’re outside")}.`, NOW) };
  if (DANGER.test(t) && !NOT_NOW.test(t)) return { html: card("In danger? Call 911.", "", NOW) };
  return { html: "" };
}
