// The permit guide: say what is changing, see what it costs, how long it takes and what to do, in order.
import { CLOSED, DATES, PRICE, TEL } from "./data.js";
import { state, town } from "./state.js";
import * as T from "./today.js";
import { $, and, capital, crumb, dial, icon, out, phone, receipt, scene, sources, unknown } from "./parts.js";
import { floorPlan } from "./plan.js";

const CHANGES = [
  // key, what you tick, how it reads after "because of", how you say it on the phone
  ["island", "Adding an island or peninsula", "the island", "adding an island"],
  ["move", "Moving or adding a sink or dishwasher", "the sink", "moving the sink"],
  ["outlets", "Moving or adding outlets", "the outlets", "adding outlets"],
  ["walls", "Adding or removing a wall", "the wall", "changing a wall"],
  ["gas", "Switching an electric stove to gas", "the gas stove", "switching the stove to gas"],
  ["bigger", "Making the house bigger", "the added space", "making the house bigger"],
];

/** Everything the page says follows from what is ticked. */
function project() {
  const has = (k) => state.changing.has(k), changed = CHANGES.filter(([k]) => has(k));
  const full = changed.length > 0, sewer = has("move") || has("bigger"), structure = has("walls") || has("bigger"), bigger = has("bigger"), wall = has("walls") && !bigger;
  const least = (sewer ? 2 : 0) + (bigger ? 3 : 1), most = (sewer ? 5 : 0) + (bigger ? 3 : 2);
  const offices = ["town", sewer && "sewer district", bigger && "fire district", bigger && "school district", has("hoa") && "your HOA"].filter(Boolean);
  return { has, changed, full, sewer, structure, bigger, wall, least, most, weeks: sewer ? `${least}\u00a0to\u00a0${most}\u00a0weeks` : `Up to ${most}\u00a0weeks`, price: bigger ? "By value" : wall ? `${PRICE} or more` : PRICE, offices };
}

/** The town's winter closing: "soon" from two weeks before, "now" while it lasts. Inspectors work on a few of those days. */
const [FROM, TO] = CLOSED.town.days[0], INSPECT = DATES.find((e) => e.what.startsWith("Building inspections"));
const closing = () => (state.day < T.add(FROM, -14) || state.day > TO ? "" : state.day < FROM ? "soon" : "now");

const headline = () => {
  const k = project(), back = T.long(T.add(TO, 1));
  const shut = { soon: ` <p>The permit counter <b>closes ${T.when(FROM, state.day)} until ${back}</b>.</p>`, now: ` <p>The permit counter is <b>closed until ${T.when(T.add(TO, 1), state.day)}</b>.</p>` }[closing()] ?? "";
  if (!k.full) return `<h1>Yes, <b>a kitchen remodel needs a permit</b> in Danville.</h1> <p>If nothing moves, it costs <b>${PRICE}</b>, plus small fees.</p> <p>The town’s review takes <b>up to 2 weeks</b>.</p>${shut}`;
  return `<h1>Your kitchen needs <b>a permit and full plans</b>.</h1> ${k.sewer ? "<p><b>The sewer district goes first</b>.</p> " : ""}<p>Reviews take <b>${k.weeks.replace("Up", "up")}</b>, or more.</p>${shut}`;
};

const verdict = () => {
  const k = project();
  return `<h3>${k.full ? "You need the full set of plans" : "You need the simple version"}</h3>
    <p>${k.full ? `Because of ${and(k.changed.map((c) => c[2]))}.` : "Everything stays where it is. The town calls that “like-for-like.”"}</p>
    <dl class="sums">
      <div><dt>Permit</dt><dd>${k.price}</dd><dd class="note">${k.bigger ? "When the house gets bigger, the price follows the value of the work" : k.wall ? `${PRICE} if the wall holds no weight. If it does, the price follows the value of the work` : "Plus small fees, about $70 on a $50,000 kitchen"}</dd></div>
      <div><dt>Reviews</dt><dd>${k.weeks}</dd><dd class="note">${k.sewer ? "Or more. We added up what each office says, and the sewer district is the slow one" : "5 or 10 working days, once you’ve paid the first bill. More if they ask for changes"}</dd></div>
      <div><dt>Offices</dt><dd>${k.offices.length}</dd><dd class="note">${capital(and(k.offices))}</dd></div>
    </dl>`;
};

/** How long each office takes. Solid is the least they say, dashed is the most. */
function lanes() {
  const k = project(), rows = [];
  if (!k.sewer) return "";
  rows.push(["Sewer district", 0, 2, 5, "2 to 5 weeks"], ["Town", 5, 1, 2, "1 to 2 weeks"]);
  if (k.bigger) rows.push(["Fire district", 5, 3, 3, "About 3 weeks"]);
  return `<h3>${k.weeks}, or more</h3><ul class="lanes" style="--n:${k.bigger ? 8 : 7}">${rows.map(([name, from, least, most, words]) => `<li><p><b>${name}</b> <span class="soft">${words}</span></p><div class="lane" aria-hidden="true"><i style="grid-column:${from + 1}/span ${least}"></i>${most > least ? `<i class="most" style="grid-column:${from + least + 1}/span ${most - least}"></i>` : ""}</div></li>`).join("")}</ul><p class="small soft">Solid is the least they say, dashed is the most. If an office asks for changes, add another round.${k.has("hoa") ? " Your HOA’s time comes on top." : ""}</p>`;
}

/** What to ask on the phone. Where the town's own pages disagree, the question says so. */
function questions() {
  const k = project(), list = [];
  if (!k.full) return ["Nothing moves in my kitchen. Does that count as like-for-like?", "What does the whole bill come to, with the review and the smaller fees?"];
  list.push(`I’m ${and(k.changed.map((c) => c[3]))}. Which plans do you need from me?`);
  if (!k.bigger) list.push(`Page 1 of your checklist marks plot, landscape and structural plans for every remodel. Page 2 says some are only for certain work. Do I need them if I stay inside my walls${k.structure ? "" : " and keep the structure"}?`);
  if (k.has("move") && !k.bigger) list.push("Your permit page says a moved sink needs the sewer district’s stamp first. Your checklist says that’s for additions only. Which is right for me?");
  list.push(k.bigger ? "How will you work out my permit price?" : `${k.wall ? `Is it still ${PRICE} if the wall holds no weight, and does that` : `Does the ${PRICE}`} cover the review of my plans?`);
  return list;
}

function steps() {
  const k = project(), list = [], pause = closing();
  const fact = (text, unsure) => `<span class="fact${unsure ? " unsure" : ""}">${unsure ? icon("ask") : ""}${text}</span>`;
  const bullets = (items) => `<ul class="bullets">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
  const call = (office, tel, cls = "btn") => `<a class="${cls}" href="${dial(tel)}">${icon("phone")}<span>${office} <span class="num">${tel}</span></span></a>`;
  const desk = `Ask the permit desk: ${phone(TEL.building)}.`;
  const go = (key, words, more = "") => `<p class="do">${out(key, words + icon("out"), "btn")}${more}</p>`;
  const step = (id, title, who, facts, body, src, maybe) => list.push({ id, title, who, facts: facts.join(""), body, src, maybe });

  step("call", "Call the town before you pay for anything", "Town of Danville, Building", pause === "now" ? [fact(`Closed until ${T.when(T.add(TO, 1), state.day)}`)] : [fact("Mon to Thu 7:30 to noon and 1 to 4"), fact("Fri 7:30 to 1"), fact("Closes at 2 on the second Thursday of the month"), pause ? fact(`Closed ${T.short(FROM)} to ${T.short(TO)}`) : ""],
    `<p>One call can save you a round of drawings. Ask them:</p><ul class="speech" id="questions">${questions().map((q) => `<li>${q}</li>`).join("")}</ul>
     <p class="do">${call("Permit desk", TEL.building)}<button class="btn quiet" data-copy="#questions">${icon("copy")}<span>Copy the questions</span></button></p>`, ["permits", ...(pause ? ["holidays"] : [])]);
  if (k.has("hoa")) step("hoa", "Ask your HOA for its rules", "Your HOA", [fact("Your HOA sets the time", true)],
    `<p>Do this before you pay for drawings too. By law your HOA needs a fair procedure with a deadline, an answer in writing, and a written reason if it says no.</p>`, ["hoalaw"], true);
  if (k.full) step("plans", "Get plans drawn", "You, or a designer you hire", [fact("3 paper sets, or a file online"), fact("Sheets 11 by 17 inches or larger")],
    `<p>The town’s checklist asks for:</p>${bullets(["Floor plans, before and after", "A roof plan and the outside walls", ...(k.structure ? [k.wall ? "Structural plans, if the wall holds weight. Whoever draws your plans can tell" : "Structural plans, because the structure changes"] : []), "Electrical, plumbing, gas and energy papers, for the parts your project touches"])}${go("full", "Open the town’s checklist")}`, ["full"]);
  else step("draw", "Draw the plan", "You, or a designer you hire", [fact("Drawing by hand is fine"), fact("3 paper sets, or a file online"), fact("Sheets 11 by 17 inches or larger")],
    `<p>Use a straight edge and keep it easy to read. Show:</p>${bullets(["The size of the room and the space around things", "Every wall, door and window", "The sink and each appliance, and which ones are new", "Outlets, lights, switches and the fan", "Your address, name and phone number", "The words “Like-For-Like Remodel”"])}${go("short", "Open the town’s checklist")}`, ["short"]);
  if (k.sewer) step("sewer", "Get the sewer district’s stamp", "Central San", [fact("At least 2 to 5 weeks"), fact("On paper only")],
    `<p>${k.has("move") ? "The town’s permit page says a sink or dishwasher that moves needs this stamp <b>before</b> they take your application." : "A bigger house needs this stamp <b>before</b> the town takes your application."} It’s the slowest office. They may charge a fee of their own, and they’ll contact you if so.</p>
     ${k.has("move") && !k.bigger ? unknown(`The town’s checklist says something else: a stamp for additions only. ${desk}`) : ""}
     <p>Drop off or mail your plans to 5019 Imhoff Place, Martinez 94553. The counter is open weekdays, 8 to 4.</p>${go("centralsan", "See what they need", call("Central San", TEL.sewerplans, "btn quiet"))}`, ["centralsan", "sanphones", "permits", ...(k.bigger ? [] : ["full"])]);
  step("apply", "Apply to the town", "Town of Danville, Building", [fact("Online or in person"), fact("They aim to look it over in 3 working days")],
    `<p>If you have a contractor, let them apply. The town’s own form tells owners they can protect themselves that way. ${out("license", "Check their license")} first. If the permit is in your name, you also sign ${out("owner", "a form for owners")}, and the town doesn’t issue the permit without it.</p>
     <p>Online, you make an account${k.full ? "" : " and choose “Interior Remodels”"}. In person, go to 500 La Gonda Way when someone can check plans: Monday to Thursday 8 to 11:30 and 1 to 3:30, Friday 8 to noon.</p>
     ${go("portal", "Apply online")}`, ["process", "permits", "owner"]);
  step("bill", "Pay the first bill, so the review can start", "You", [fact(k.bigger ? "Priced by the value of the work" : k.wall ? `${PRICE}, or by value if the wall holds weight` : `${PRICE}, plus small fees`), fact("Then 5 or 10 working days, depending on the work")],
    `<p>Once they’ve looked it over, the town works out the fees. Nothing else happens until you pay. If the review asks for changes, you have 180 days to answer.</p>
     <p>${k.structure ? `The ${PRICE} price is only for kitchens where the structure stays the same${k.wall ? ", so it depends on your wall" : ""}.` : "That’s the town’s set price for a kitchen where the structure stays the same."} The small fees are for paperwork, planning and the state. On a $50,000 kitchen they come to about $70, plus $1 for each page. Paying by credit card adds 2.99%.</p>
     ${k.bigger ? "" : unknown(`The town’s fee list doesn’t say whether the ${PRICE} covers the review, or how much of it comes first. ${desk}`)}`, ["process", "fees"]);
  if (k.bigger) {
    step("fire", "Get the fire district’s approval", "San Ramon Valley Fire", [fact("About 3 weeks"), fact("Online")],
      `<p>Every addition needs it before the town can issue the permit. You don’t need it to apply, so do this while the town reads your plans.</p>${go("fire", "Send them your plans")}`, ["fire", "full"]);
    step("fee", "Pay the school fee if you add more than 500 square feet", "School district", [fact("$5.17 a square foot"), fact("Check or cash")],
      `<p>By appointment, weekdays 8 to 3: ${phone(TEL.schoolfee)}. The town fills in its part of the form first.</p>`, ["schoolfee"], true);
  }
  step("pay", "Sign the permit and pay what’s left", "You", [fact("Within 180 days of the approval")],
    `<p>Now the permit is yours, and work can start. If you leave it longer than 180 days, it runs out and you lose what you paid.</p>
     <p>Starting without a permit can cost another $244 to $1,000.</p>`, ["process", "fees"]);
  step("build", "Build", "You and your contractor", [fact("Work hours: weekdays 7:30 to 7"), fact("Weekends and holidays 9 to 7")],
    `<p>You have 365 days from the day the permit is issued to finish the work.</p>`, ["permits", "process"]);
  const looks = [(k.has("move") || k.bigger) && "Rough plumbing, code 602", k.has("gas") && "Gas test, code 603", (k.has("outlets") || k.has("island") || k.bigger) && "Rough electric, code 404", k.structure && "Frame, code 310, and insulation, code 311"].filter(Boolean);
  step("cover", "Call the inspector before you cover anything", "Town of Danville, Building", [fact("Before 3 p.m. for the next working day"), fact("Up to 5 days ahead"), pause ? fact(`Over the holidays, only ${T.short(INSPECT.from)} to ${+INSPECT.to.slice(8)}`) : ""],
    `<p>State rules say pipes, wires and framing can’t be closed up until the town has approved them. So this comes before the drywall.</p>
     ${looks.length ? `<p>Likely ones for your kitchen:</p>${bullets(looks)}` : ""}
     ${unknown(looks.length ? "We matched these to what you ticked. The town decides, and its phone line can list the codes." : "If you only swap things and no wall opens up, you may not need any. Ask when you pick up the permit.")}
     <p class="do">${call("Inspections", TEL.inspector)}</p>
     <p>You’ll need the PIN from the top right of your inspection card. After 4 p.m. the day before, the town’s site shows a 2-hour window.</p>`, ["code", "inspections", ...(pause ? ["holidays"] : [])], !k.full);
  step("inspect", "Pass the last inspection", "Town of Danville, Building", [fact("Code 905, Building Final")],
    `<p>${k.bigger ? "The fire district signs off first. Then book" : "Book"} it the same way. Your permit isn’t finished until this one passes.</p>`, ["inspections", "process", ...(k.bigger ? ["full"] : [])]);

  return list;
}
const isDone = (s) => state.done.has(s.id);
const outline = (list) => list.map((s) => `<li${isDone(s) ? ' class="done"' : ""}><a href="#steps" data-jump="#step-${s.id}">${s.title}</a></li>`).join("");
const route = (list) => list.map((s, i) => { const done = isDone(s); return `<li id="step-${s.id}" class="${s.maybe ? "maybe" : ""}${done ? " done" : ""}">
      <button class="stop" data-step="${s.id}" aria-pressed="${done}" aria-label="Step ${i + 1}, ${s.title}: mark as done">${done ? icon("check") : i + 1}</button>
      <div>${i ? "" : '<p class="first">Do this first</p>'}<h3>${s.title}</h3><p class="org">${s.who}</p><div class="facts">${s.facts}</div>${s.body}${receipt(s.src)}</div></li>`; }).join("");

/** Before the guide: is it the right one? A Danville address isn't always inside the town. */
const inside = (visiting) => (visiting ? `<p class="notice"><b>This is Danville’s guide.</b> Your town is set to ${town().name}, so your permit comes from ${state.town === "san-ramon" ? "the city" : "the county"}. <a href="#kitchen">See who to ask</a></p>`
  : state.picked ? `<p class="limits">For homes inside the town limits. <button class="textlink" data-open="places">Not yours?</button></p>`
  : `<div class="notice"><b>Is your home inside Danville’s town limits?</b> Alamo Creek, Blackhawk and a few other places have Danville addresses, but the county gives their permits.
      <p class="do"><button class="btn" data-town="danville">Yes, in town</button><button class="btn quiet" data-open="places">No, or not sure</button></p></div>`);

/** Every source the steps name, folded under the answer. */
const used = (list) => sources(["building", "fees", "process", "edges", ...list.flatMap((s) => s.src)]);

export function pageKitchen(rest) {
  const visiting = rest === "danville" && state.town !== "danville";   // someone from another town, reading Danville's guide anyway
  if (state.town !== "danville" && !visiting) return elsewhere();
  return { title: "Kitchen permit in Danville", body: scene("low", "#kitchen", `
      ${crumb("#today", "Today")}
      <div class="say" id="answer">${headline()}</div>
      ${inside(visiting)}
      <div id="sources">${used(steps())}</div>`, "kitchen") + `
    <section class="print"><div class="wrap">
      <h2 id="changing">What are you changing?</h2>
      <p class="lead">Check what applies. The price, the time and your steps change with it.</p>
      <div class="project">
        <div class="plan" id="plan"></div>
        <fieldset class="ticks" aria-labelledby="changing">${[...CHANGES, ["hoa", "My neighborhood has an HOA"]].map(([k, name]) => `<label><input type="checkbox" name="${k}"${state.changing.has(k) ? " checked" : ""}><span class="box">${icon("check")}</span>${name}</label>`).join("")}</fieldset>
        <div class="verdict" id="verdict" aria-live="polite"></div>
      </div></div></section>
    <section class="band"><div class="wrap split">
      <div><h2 id="steps" tabindex="-1">Your steps, in order</h2><p class="soft tip">Tap a number when that step is done, and it folds up. This device remembers.</p><div id="lanes"></div><nav class="outline" aria-label="Steps"><ol id="outline"></ol></nav></div>
      <ol class="route" id="route"></ol>
    </div></section>`, after: drawKitchen,
    live: { zone: ".ticks", of: "#verdict", html: () => { const k = project(); return `<a href="#steps" data-jump="#steps"><b>${k.weeks}</b> <span>${k.offices.length} ${k.offices.length === 1 ? "office" : "offices"}</span> <span>${k.bigger ? "price by value" : k.price}</span> <span class="on">Steps${icon("down")}</span></a>`; } } };
}
export function drawKitchen() {
  $("#plan").innerHTML = floorPlan((k) => state.changing.has(k));
  $("#answer").innerHTML = headline();
  $("#verdict").innerHTML = verdict();
  const list = steps(), wasOpen = $("#sources details").open;
  $("#sources").innerHTML = used(list);
  $("#sources details").open = wasOpen;
  $("#route").innerHTML = route(list);
  $("#outline").innerHTML = outline(list);
  $("#lanes").innerHTML = lanes();
}

function elsewhere() {
  const city = state.town === "san-ramon";
  return { title: `Kitchen permit ${town().at}`, body: scene("low", "#kitchen", `
      ${crumb("#today", "Today")}
      <div class="say"><h1><b>${city ? "The City of San Ramon" : "The county"}</b> gives out permits ${city ? "in San Ramon" : town().at}.</h1> <p>We’ve only written the kitchen guide for Danville so far.</p></div>
      ${sources([city ? "sanramon" : "counter", ...(city ? [] : ["edges"])])}`, "kitchen") + `
    <section class="band"><div class="wrap"><div class="elsewhere"><h2>${city ? "Ask the city’s Permit Center" : "Ask the county’s permit counter"}</h2>
      <p class="tel">${phone(city ? TEL.sanramon : TEL.county)}</p>
      <p>${city ? "7000 Bollinger Canyon Road, open 8:30 to 5." : "30 Muir Road, Martinez. Monday to Thursday 7:30 to 5, Friday 7:30 to 4."}</p>
      <p>${city ? "" : "Your mail may say Danville or Alamo, but your home isn’t inside a town or city, so the county checks your plans. "}Some costs are the same everywhere in the valley, like the school district’s fee for large additions.</p>
      <p class="do">${out(city ? "sanramon" : "county", (city ? "Open the city’s permit page" : "Open the county’s permit page") + icon("out"), "btn")}<a class="btn quiet" href="#kitchen-danville">Read the Danville guide anyway</a></p></div></div></section>` };
}
