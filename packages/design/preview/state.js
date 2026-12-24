// What the preview knows right now. Choices stay on this device; nothing is sent anywhere.
import { TOWNS } from "./data.js";
import { pacificNow } from "./today.js";

export const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem("hub." + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("hub." + key, JSON.stringify(value)); } catch { /* private window: the page still works */ } },
  forget() { try { for (const key of Object.keys(localStorage)) if (key.startsWith("hub.")) localStorage.removeItem(key); } catch { /* nothing was kept */ } },
};

export const real = pacificNow();
const saved = store.get("town", "");
export const state = {
  ...real,                                         // day ("2026-12-24") and hour (17.5), Pacific time
  theme: "",                                       // "light" or "dark" when the preview bar picks one
  town: TOWNS[saved] ? saved : "danville",
  picked: !!TOWNS[saved],                          // has the reader told us where home is?
  bin: store.get("bin", 0),                        // garbage day, 1 for Monday to 5 for Friday; 0 when not told
  level: store.get("level", "tk8"),
  asked: real.day,                                 // the day chosen on the school page
  changing: new Set(store.get("changing", [])),    // ticks on the permit guide
  done: new Set(store.get("done", [])),            // finished steps on the permit guide
};
export function remember(key, value) {
  state[key] = value;
  store.set(key, value instanceof Set ? [...value] : value);
}

export const town = () => TOWNS[state.town];
/** Back to a first visit: nothing about the reader is left on this device. */
export function forget() {
  store.forget();
  Object.assign(state, { town: "danville", picked: false, bin: 0, level: "tk8", changing: new Set(), done: new Set() });
}
export const isCounty = () => town().kind === "county";
/** The phone numbers, dates or answers for this town that are still worth showing today. */
export const ours = (list, place = state.town) => list.filter((x) => (!x.towns || x.towns.includes(place)) && (!x.until || x.until >= state.day));
