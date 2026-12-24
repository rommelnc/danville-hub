// When someone types a danger, help comes before any answer. One rule for the whole site: when in doubt, show it.
// No list of words is ever complete, so the search also keeps 911 and 988 in view at all times.
import { dial, icon, out } from "./parts.js";

const any = (...patterns) => new RegExp(`\\b(${patterns.join("|")})\\b`);

// Everyday things with a danger word in their name. Only the name itself is calm: "fire station" is, "fire at the station" isn't.
const CALM = new RegExp(any(
  "fire (station|district|permit|code|pit|hydrant|marshal|extinguisher|safety|sprinkler|escape|drill|insurance|season)s?", "burn(ing)? (permit|day|rule)s?",
  "(flood|earthquake) (insurance|zone|map|kit|safety|drill|retrofit\\w*)s?", "emergency (kit|supplies|alert|contact|plan)s?", "non ?emergency", "not an? emergency",
  "(accident|crash|police) reports?", "gun (range|shop|safe|club)s?", "burglar alarms?", "poison (oak|ivy)", "(animal|pet|dog|cat) (abuse|cruelty)",
  "(smoke|co|carbon monoxide) (detector|alarm) (batter|install|replac)\\w*", "(install|replace|buy|new) (an? |my |the )?(smoke|co|carbon monoxide) (detector|alarm)s?",
), "g");

// ---------- Someone in crisis, or someone being hurt ----------
const SELF = "(my|him|her|them)sel(f|ves)", ONE = "(i|id|he|hed|she|shed|they|theyd)";
const CRISIS = any(
  "suicid\\w*", "988", "crisis", "self ?(harm|injury)\\w*", `(kill|hurt|harm|cut)\\w* ${SELF}`, "(cut|slit)\\w* (my|his|her|their) (wrist|arm|leg)s?",
  "want(s|ed|ing)? to (die|be dead|disappear)", "wanna die", `wish\\w* ${ONE} (\\w+ ){0,2}(dead|die|alive|here|born)`, "better off (dead|without me)", "(no|any) (reason|point) (to|in) (live|living|go on|going on)", "nothing to live for",
  "(dont|doesnt|didnt|not) want to (live|exist|wake up|be (here|alive))", "(cant|cannot) (go on|cope|(take|do) (it|this) anymore)", "tired of (living|life)", "end\\w* (my|his|her|their) life", "end it all", "t(ake|akes|aking|ook) (my|his|her|their) own life",
  "depress(ed|ion)", "hopeless", "(panic|anxiety) attacks?", "nervous breakdown", "mental (health|illness|breakdown)", "addict(s|ed|ion)?", "alcoholi(c|sm)", "relaps\\w+", "(drug|substance|alcohol) (abuse|problem)s?", "(someone|somebody|no ?one|nobody) to talk to",
  "quier[oe] morir\\w*", "mat(ar|e)(me|se)", "me quiero (morir|matar)", "quitar(me|se) la vida", "no quier[oe] vivir", "hacer(me|se) dano", "deprimid\\w+", "depresion", "ataques? de panico",
);
const THEM = "(he|she|they|someone|somebody|husband|wife|boyfriend|girlfriend|partner|ex|dad|father|stepdad|mom|mother|stepmom|uncle|brother|coach|teacher|babysitter|nanny|roommate|man|guy)";
const HURTING = any(
  "abus(e|es|ed|er|ing|ive|o)", "domestic (violence|dispute)", "rap(e|ed|ist)", "molest\\w*", "sexual(ly)? (assault|harass)\\w*", "stalk(ed|er|ers|ing)", "traffick(ed|ing)",
  `${THEM} (\\w+ ){0,3}(hit|hits|hitting|beat|beats|beating|hurt|hurts|hurting|punch\\w*|slap\\w*|kick\\w*|threaten\\w*|touch\\w*|grab\\w*) (me|us|my (kids?|child|children|son|daughter|baby|mom|mother|sister|brother))`,
  "(afraid|scared) (of|to) (go home|him|her|(my )?(husband|wife|boyfriend|girlfriend|partner|ex|dad|father|stepdad|mom|mother|stepmom))",
  "me (pega|golpea|maltrata)", "maltrato", "violencia (domestica|familiar)",
);

// ---------- Call 911 now ----------
const GAS = any("(gass?|propane) (leak|smell|odou?r)\\w*", "gas (main|line|pipe) (\\w+ )?(hit|cut|broke|broken|burst|rupture\\w*|leak\\w*)", "leak\\w*( \\w+)? (gas|propane)", "(smell|stink|hiss)\\w*\\b.*\\b(gass?|propane)", "(gass?|propane)\\b.*\\b(smell|leak|hiss)\\w*", "rotten eggs?", "(huele|olor|fuga) (a |de )?gas");
const CO = any("monoxide", "monoxido", "co (alarm|detector|poison\\w*)");
const WIRE = "(line|wire|pole|cable)s?";
const LINE = any(`(tree|branch|limb|car|truck)\\b.*\\b(power|electric\\w*|utility) ?${WIRE}`, `${WIRE}\\b.*\\b(down|downed|fell|fallen|falling|hanging|broken?|snapped|spark\\w*|touching|on the ground|on fire)`, `(down|downed|fallen|hanging|broken|live|sparking) (power |electric\\w* |utility )?${WIRE}`,
  `${WIRE}\\b.* (on|in|over|across) (my|the|our|a) (car|truck|house|roof|fence|yard|street|road|ground|driveway|tree|lawn|sidewalk)`, "spark(s|ing)", "transformer", "electrocut\\w*", "electric shock", "cables? caid\\w+");
const FIRE = any("fires?", "smok(e|ey|y|ing)", "flames?", "burning", "explo(de|ded|sion)", "wildfires?", "incendios?", "fuego", "humo");
const DANGER = any(
  "911", "emergenc(y|ies|ia)", "ambulanc(e|es|ia)", "paramedics?",
  // Health
  "heart attacks?", "chest (pain|hurt)s?", "strokes?", "seizures?", "chok(e|ed|es|ing)", "(not|cant|cannot|stopped|trouble|hard to|difficulty) breath\\w*", "short(ness)? of breath", "(unconscious|unresponsive|collapsed|passed out|faint(ed|ing)?)", "(not|wont|cant|isnt) wak(e|ing)",
  "bleeding", "blood everywhere", "overdos\\w*", "poison(ed|ing)?", "swallowed", "allergic( reaction)?", "anaphyla\\w*", "epipen", "drown\\w*", "concussion", "head injur(y|ies)", "hit (my|his|her|their) head", "(im|is|got|been|badly) hurt", "injured", "water broke", "in labor", "contractions", "giving birth", "no respira", "infarto", "herid[oa]s?",
  "bit(ten)? by a (rattle)?snake", "snake ?bites?", "(someone|somebody|he|she|they|mom|dad|mother|father|grandma|grandpa|child|kid|baby|son|daughter) (just )?fell", "fell (off|from|down) (a|the|my) \\w+",
  // On the road
  "(car|truck|bus|bike) (accident|crash|wreck)", "crash(ed)?", "(hit|struck|run over|ran over) by an? \\w+", "(car|truck|bus|van|driver) (just )?hit (me|us|him|her|them|someone|somebody|an? \\w+|my \\w+)", "hit and run", "accidente",
  // Someone dangerous
  "intruders?", "prowlers?", "break(ing)? in(to)?", "broke in(to)?", "burglar\\w*", "robb(ed|er|ery|ing)", "gun(s|shots?|man)?", "shoot(er|ing)", "shots? fired", "(been|got|was) shot", "(has|have|with|got) an? (knife|weapon)", "bombs?", "stabb\\w*", "attack(s|ed|ing)?", "assault\\w*", "kidnap\\w*", "abduct\\w*", "hostage", "carjack\\w*",
  "(someone|somebody|stranger|man|guy) (is )?(in|inside|outside|at|on|around) (my|the|our) (house|home|door|yard|backyard|garage|car|window|porch|roof)", "(following|chasing) (me|us)", "followed me", "(trying|going|wants|threaten\\w*) to (kill|hurt) (me|us|him|her|them|my \\w+)", "ladron(es)?",
  // Everyone at once, or someone missing
  "flood\\w*", "earthquakes?", "evacuat\\w*", "(mud|land)slides?", "trapped", "(lost|missing) (my )?(child|kid|son|daughter|boy|girl|toddler|baby|person|mom|dad|mother|father|husband|wife)", "(child|kid|son|daughter|toddler|baby) is (missing|gone|lost)", "cant find my (child|kid|son|daughter|toddler|baby|mom|dad|mother|father)", "(locked|stuck|left) in (a |the |my )?(hot )?car",
);
const HELP = /^(please )?(hurt|help|help me|i need help|sos|ayuda|ayudame|socorro|auxilio)( please| now)?$/;

const call = (tel, words, quiet) => `<a class="btn${quiet ? " quiet" : ""}" href="${dial(tel)}">${icon("phone")}${words}</a>`;
const PGE = call("1-800-743-5000", "PG&E 1-800-743-5000", true), NOW = call("911", "Call 911");
const card = (title, text, buttons, cls = "urgent") => `<div class="hit ${cls}" role="alert"><strong>${title}</strong>${text ? `<p>${text}</p>` : ""}<p class="do">${buttons}</p></div>`;

/** The alert for these words, or "" when there is no danger in them. only: nothing else should be on the screen. */
export function alertFor(text) {
  const plain = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g, "").replace(/[^a-z0-9]+/g, " ").trim(), t = plain.replace(CALM, " ");
  if (CRISIS.test(t)) return { only: true, html: card("You don’t have to handle this alone.", "Call or text 988, the Suicide and Crisis Lifeline. Someone is there right now, day or night. If you’re in danger, call 911. <span lang=\"es\">En español: llame al 988 y oprima el 2.</span>", call("988", "Call 988") + `<a class="btn quiet" href="sms:988">Text 988</a>` + call("911", "Call 911", true), "care") };
  if (HURTING.test(t)) return { only: true, html: card("Is someone hurting you, or a child?", "If you’re in danger, call 911. The National Domestic Violence Hotline answers day and night, and Childhelp is there when it’s about a child.", NOW + call("1-800-799-7233", "Hotline 1-800-799-7233", true) + call("1-800-422-4453", "Childhelp 1-800-422-4453", true), "care") };
  if (GAS.test(t)) return { html: card("Smell gas? Leave now.", `Once you’re well away from it, call 911, and then PG&E. Don’t use your phone near the smell: ${out("gas", "PG&E says")} it can set the gas off.`, NOW + PGE) };
  if (CO.test(t)) return { html: card("Carbon monoxide? Get outside now.", `Then call 911, and ${out("co", "don’t go back in")} until the firefighters say you can.`, NOW) };
  if (LINE.test(t)) return { html: card("Stay away from it, and call 911.", `Then call PG&E. If a line is on your car, ${out("lines", "stay inside")} until help comes.`, NOW + PGE) };
  if (FIRE.test(t)) return { html: card("Fire or smoke? Get out.", `Call 911 ${out("housefire", "once you’re outside")}.`, NOW) };
  if (DANGER.test(t) || HELP.test(plain)) return { html: card("In danger? Call 911.", "", NOW) };
  return { html: "" };
}
