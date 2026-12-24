// About this site: who makes it, where answers come from, and what it knows about you.
import { AI, crumb, scene, unknown } from "./parts.js";
import { state, town } from "./state.js";

const GRADES = { tk8: "TK to 8th grade", high: "high school" };
/** What this device remembers, in words. */
function kept() {
  const day = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][state.bin];
  const items = [state.picked && `Your town: ${town().name}`, day && `Your garbage day: ${day}`, state.level !== "tk8" && `The school calendar for ${GRADES[state.level]}`,
    state.changing.size && `What you’re changing in your kitchen`, state.done.size && `The permit steps you’ve finished`].filter(Boolean);
  return items.length ? `<p>Right now it remembers:</p><ul class="bullets">${items.map((i) => `<li>${i}</li>`).join("")}</ul><p class="do"><button class="btn quiet" data-forget>Forget all of it</button></p>` : `<p>Right now it remembers nothing.</p>`;
}
export const pageAbout = () => ({ title: "About this site", body: scene("low", "#about", `
      ${crumb("#today", "Today")}
      <div class="say"><h1><b>Made by neighbors,</b> not by the town.</h1> <p>One place that says it plainly, with a link to who said it.</p></div>`, "hub") + `
    <section class="band"><div class="wrap split even">
      <div><h2>Where answers come from</h2><p class="lead">${AI}</p>
        <ul class="bullets"><li>Every fact says which page it’s from and when we last checked.</li><li>We read public pages only, and only where the site’s owner allows it.</li><li>If we ever disagree with an official page, trust the official page.</li></ul>
        ${unknown("A dashed box means we don’t know, or we’re not sure. We’d rather say so than guess.")}
        <p class="do"><button class="btn" data-open="report">Report a mistake</button></p></div>
      <div class="call"><h2>What it knows about you</h2>
        <p>There’s no account, and nothing you pick here is sent to us. Your choices stay on this device.</p>
        <div id="kept">${kept()}</div></div>
    </div></section>
    <section class="band"><div class="wrap split even">
      <div><h2>Who makes it</h2>${unknown("The name of the person who runs this site, and how to reach them, goes here before it opens.")}</div>
      <div><h2>What it isn’t</h2><p>It isn’t run by the Town of Danville, the City of San Ramon, the county or the school district, and it can’t take payments, permits or absences for them. For those, every page links you to the right desk. <a href="#who">See who to call</a>.</p></div>
    </div></section>` });
export const drawKept = () => { document.querySelector("#kept").innerHTML = kept(); };
