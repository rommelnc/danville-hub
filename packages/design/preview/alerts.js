// When someone types a danger, help comes before any answer. One rule for the whole site: when in doubt, show it.
// No list of words catches everything. So 911 and 988 are in view whatever people type, and when the search isn't
// sure what someone means, they come first (UNSURE below).
import { TEL } from "./data.js";
import { dial, icon, out } from "./parts.js";
import { typo } from "./words.js";

const NOT = "(not|no|isnt|arent|cant|cannot|couldnt|wont|doesnt|didnt|stopped|barely|hardly)";
const KID = "child|children|kids?|baby|toddler|son|daughter|boy|girl|infant|teen", FAMILY = `${KID}|mom|mother|dad|father|parents?|grand(ma|pa|mother|father)|husband|wife|brother|sister`;
const PERSON = `${FAMILY}|man|woman|lady|guy|person|friend|neighbor|worker|hiker`, SOMEONE = `someone|somebody|he|she|they|${PERSON}`;
const THEM = `(${SOMEONE}|spouse|fiancee?|boyfriend|girlfriend|partner|ex|step ?(dad|mom|father|mother)|uncle|aunt|cousin|coach|teacher|(baby ?)?sitter|nanny|caregiver|roommate|boss)`;
const MINE = `me|us|my (${FAMILY}|friend)`, SELF = "(my|him|her|them)sel(f|ves)";
const HIT = "(hit|hits|hitting|beat|beats|beating|hurt|hurts|hurting|punch\\w*|slap\\w*|kick\\w*|shov(e|ed|es|ing)|threaten\\w*|touch\\w*|grab\\w*|kill|rape)";

/** What people type, by the card it brings up. A test takes the patterns out one by one, and a phrase in test/phrases.json must notice each time. */
export const DANGERS = {
  // Someone who may hurt themselves
  crisis: [
    "suicid\\w*", "988", "741741", "crisis", "self ?(harm|injury)\\w*", "unalive", "kms", `(kill|hurt|harm|cut)\\w* ${SELF}`, "(cut|slit)\\w* (my|his|her|their) (wrist|arm|leg)s?",
    `(teens|friend|student|${KID}|she|he)( is| has been| keeps| started)? cutting$`, "want(s|ed|ing)? to (die|be dead|disappear|end it)", "wanna (die|end it)", "wish\\w* (i|id|he|hed|she|shed|they|theyd) (\\w+ ){0,2}(dead|die|alive|here|born|disappear)",
    "better off (dead|without me)", "(no|any) (reason|point) (to|in) (live|living|go on|going on)", "nothing to live for", "worth living", "life (is |isnt )?worth it", "feel\\w* like dying", "plan(s|ning)? to die",
    "(dont|doesnt|didnt|not) want to (live|exist|wake up|be (here|alive))", "(cant|cannot) (go on|cope|(take|do) (it|this) any ?more)", "tired of (living|life)", "end\\w* (my|his|her|their) life", "end(ing)? it all", "t(ake|akes|aking|ook) (my|his|her|their) own life",
    "jump\\w* off (a|the) (bridge|building|roof|overpass|cliff)", "(going|gonna|about) to jump", "hate (myself|my life)", "(nobody|no ?one) (loves|likes|cares about|needs|would miss|will miss) me", "(feel|am|im|feeling)( so| all| very| really)? (alone|lonely|worthless|useless|trapped)",
    "depress(ed|ion)", "hopeless", "(panic|anxiety) attacks?", "nervous breakdown", "mental (health|illness|breakdown)", "eating disorders?", "(anorexi|bulimi)\\w*", "addict(s|ed|ion)?", "alcoholi(c|sm)", "relaps\\w+", "(drug|substance|alcohol|drinking) (abuse|problem)s?", "(help with|stop|quit) (my )?drinking",
    "(need|want|have|someone|somebody|no ?one|nobody) to talk to",
    "quier[oe] morir\\w*", "mat(ar|e)(me|se)", "me quiero (morir|matar)", "quitar(me|se) la vida", "no quier[oe] vivir", "hacer(me|se) dano", "deprimid\\w+", "ataques? de panico",
  ],
  // Someone being hurt by another person
  hurting: [
    "abus(e|es|ed|er|ing|ive|o)", "domestic (violence|dispute)", "rap(e|ed|ist)", "molest\\w*", "sexual(ly)? (assault|harass)\\w*", "stalk(ed|er|ers|ing)", "traffick(ed|ing)", "strangl\\w*", "chok(ed|es|ing) me", "drugged",
    `${THEM} (\\w+ ){0,4}${HIT} (${MINE})`, `${HIT} (his|her|their) (kids?|child|children|son|daughter|baby|wife|husband|girlfriend|boyfriend|mom|mother|dad|father)`,
    "(afraid|scared) (of|to) (go home|him|her|(my )?(husband|wife|boyfriend|girlfriend|partner|ex|dad|father|stepdad|mom|mother|stepmom))", "(not|dont feel|un) ?safe (at|in my) (home|house)", "(wont|doesnt|never) lets? me (leave|go|out)", "controls my (money|phone)",
    "(restraining|protective) orders?", "(womens|family) shelters?", "battered", "cps", "child protective services", "(child|elder) neglect",
    "me (pega|pego|golpea|golpeo|maltrata)", "maltrato", "violencia (domestica|familiar)",
  ],
  gas: ["(gass?|propane) (leak|smell|odou?r)\\w*", "gas emergency", "gas (main|line|pipe) (\\w+ )?(hit|cut|broke|broken|burst|rupture\\w*|leak\\w*)", "leak\\w*( \\w+)? (gas|propane)", "(smell|stink)\\w*\\b.*\\b(gass?|propane)", "(gass?|propane)\\b.*\\b(smell|leak)\\w*", "hiss\\w*\\b.*\\b(gas|meter|pipe)", "(gas|stove|burner|oven) (was |is )?(left )?on (gas|all (day|night))", "left (the |my )?(gas|stove|burner|oven) on", "rotten eggs?", "(huele|olor|fuga) (a |de )?gas"],
  co: ["monoxide", "co ?2? (alarm|detector|poison\\w*)"],
  line: [
    "(tree|branch|limb|car|truck)\\b.*\\b(power|electric\\w*|utility) ?(line|wire|pole|cable)s?", "(tree|branch|limb|kite)\\b.*\\b(on|in|hit|touching)\\b.*\\bwires?", "(line|wire|pole|cable)s?\\b.*\\b(down|downed|fell|fallen|falling|hanging|broken?|snapped|spark\\w*|touching|on the ground|on fire)", "(down|downed|fallen|hanging|broken|live|sparking) (power |electric\\w* |utility )?(line|wire|pole|cable)s?",
    "(line|wire|pole|cable)s?\\b.* (on|in|over|across) (my|the|our|a) (car|truck|house|roof|fence|yard|street|road|ground|driveway|tree|lawn|sidewalk)", "spark(s|ing)", "transformer", "electrocut\\w*", "electric shock", "cables? caid\\w+",
  ],
  fire: ["fires?", "smok(e|ey|y|ing)", "flames?", "burning", "explo(de|ded|sion)", "wildfires?", "incendios?", "fuego", "humo"],
  poison: [
    "poison(ed|ing|s|ous)?", "overdos\\w*", "too (many|much) (\\w+ )?(pills?|medicine|medication|meds|tylenol|advil|melatonin|gummies|edibles)", "(whole|entire) bottle", "swallow(ed|ing)", "narcan", "fentanyl", "envenenad\\w+",
    "(ate|eaten|eating|drank|drinking|licked|chewed|got into)\\b.*\\b(poison|bleach|pods?|detergent|soap|cleaner|antifreeze|gasoline|batter(y|ies)|magnets?|pills?|medicine|medication|edibles?|gumm(y|ies)|mushrooms?|berr(y|ies)|sanitizer|pesticide|weed ?killer|chemicals?)",
  ],
  danger: [
    "911", "emergenc(y|ies|ia)", "ambulanc(e|es|ia)", "paramedics?",
    // Health
    "chest (\\w+ )?(pains?|hurts?|tight\\w*|pressure)", "(pains?|tight\\w*|pressure) (in|on) (\\w+ )?chest", "strokes?", "face( is)? droop\\w*", "slurr\\w*", "seizures?", "convulsi\\w*", "cho(k|ck)(e|ed|es|ing)", `${NOT} (\\w+ )?breath\\w*`, "(trouble|hard|difficulty|struggling)( to)? breath\\w*", "short(ness)? of breath",
    "unconscious", "unresponsive", "collapsed", "passed out", "faint(ed|ing)?", `${NOT} wak(e|ing)`, "bleed(s|ing)?", "blood everywhere", "(lots|lot|losing|coughing|throwing up)( up)?( of)? blood", "allergic( reaction)?", "anaphyla\\w*", "epipen", "(throat|tongue|face|lips?)( is| are)? (clos|swell|swoll)\\w*",
    "drown\\w*", "concussion", "head injur(y|ies)", "hit (my|his|her|their) head", "(im|is|got|been|badly) hurt", "injured", "broken? (\\w+ )?(leg|arm|hip|neck|bone|wrist|ankle|finger|nose|rib)s?", "bone sticking", "cut (off )?(my|his|her|their) (finger|hand|foot|toe|thumb|head|throat)s?", "deep cut", "burn(ed|t)? (my|his|her|their|himself|herself|myself)",
    "heat exhaustion", "hypothermia", "low blood sugar", "water (just )?broke", "in labor", "contractions", "giving birth", "no respira", "infarto", "herid[oa]s?",
    `(i|${SOMEONE}) (\\w+ ){0,2}(fell|fallen)`, "fell (off|from|down) (a|the|my) \\w+", "(fell|fallen)\\b.*\\b(cant|cannot) (get up|move)", `^(a |my )?(${KID}) (is )?in (the |a )?(pool|water|creek)`,
    "((rattle)?snake|dog|coyote|raccoon|bat|animal|spider) ?(just )?bit(e|es|ten)?", "bit(ten)? by", "mountain lions?",
    // On the road
    "accidents?", "crash(ed)?", "(hit|struck|run over|ran over) by an? \\w+", "hit an? (person|pedestrian|cyclist|bicyclist|child|kid|deer|dog|tree|pole)", `(car|truck|bus|van|driver) (just )?hit (him|her|them|someone|somebody|an? \\w+|${MINE})`, "hit and run", "accidente", "(drunk|wrong way) driv(er|ers|ing)", "driving drunk",
    // Someone dangerous
    "intruders?", "prowlers?", "break(ing)? in(to)?", "broken? in(to)?", "burglar\\w*", "robb(ed|er|ery|ing)", "gun(s|shots?|man|fire)?", "shoot(er|ing)", "shots? fired", "(been|got|was) shot", "(has|have|with|got) an? (knife|weapon)", "bombs?", "stabb\\w*", "attack(s|ed|ing)?", "assault\\w*", "kidnap\\w*", "abduct\\w*", "hostage", "carjack\\w*", "threaten(ed|ing|s)?", "scream(ing|s)?",
    "(someone|somebody|stranger|man|guy) (is )?(in|inside|outside|at|on|around) (my|the|our) (house|home|door|yard|backyard|garage|car|window|porch|roof)", "(following|chasing) (me|us)", "followed me", "(trying|going|wants) to (kill|hurt) (me|us|him|her|them|my \\w+)", "ladron(es)?",
    // Everyone at once, or someone missing
    "flood(s|ed|ing)?", "earthquakes?", "evacuat\\w*", "(mud|land)slides?", "trapped", "chemical (\\w+ )?(spill|smell|leak)", "fumes", "elevator\\b.*\\bstuck", "stuck\\b.*\\belevator", "dead body", "found a body",
    `(lost|missing) (my |a |an )?(${PERSON})`, `(${SOMEONE}) ((is|are|has been|went|got) (missing|gone|lost)|(missing|lost)( (in|on|at|near|from|since) .*)?$)`, `cant find my (${PERSON})`, `(${SOMEONE}) (\\w+ )?(didnt|hasnt|never|not) (come|came|coming) home`, "wander(ed|ing) (off|away)", `(${SOMEONE}) (\\w+ )?ran away`, "(amber|silver) alert", "(locked|stuck|left) in (a |the |my )?car", "in (a |the |my )?hot car",
  ],
};
const HELP = /^(please )?(hurt|help|help me|i need help|sos|ayuda|ayudame|socorro|auxilio)( please| now)?$/;

// Everyday things with a danger word in their name. Only the name itself is calm: "fire station" is, "fire at the station" isn't.
// The test takes these out one by one too.
const ANIMAL = "(animal|bird|deer|coyote|raccoon|squirrel|skunk|possum|opossum|owl|hawk|cat|dog)s?";
export const EVERYDAY = [
  "fire (station|district|inspection|permit|code|pit|hydrant|marshal|extinguisher|safety|sprinkler|escape|drill|insurance|season|hazard)s?", "fire alarm (inspection|permit|test)s?", "burning (permit|day|rule)s?", "(^wood burning$|wood burning (stove|fireplace|ban|rule|law|permit|day)s?)",
  "(flood|earthquake) (insurance|zone|map|kit|safety|drill|control|retrofit\\w*)s?", "evacuation (zone|map|route)s?", "emergency (kit|supplies|alert|contact|plan|vet|plumber|electrician|locksmith)s?", "non ?emergency", "not an? emergency", "(active )?shooter drills?",
  "(accident|crash|police) reports?", "crash course", "hit an? (pothole|curb|bump|nail)", "gun (range|shop|safe|club|permit)s?", "(nerf|water|glue|staple|nail) guns?", "(photo|basketball|hoops?) shooting", "burglar alarms?", "(animal|pet|dog|cat) (abuse|cruelty)",
  "poison (oak|ivy)", "(?<!\\b(ate|eaten|drank|licked|got into)\\b.*)(rat|mouse|rodent|gopher|ant|weed) poison", `(injured|trapped) ${ANIMAL}`, `${ANIMAL} (is )?trapped`, "fell asleep", "keys? (are |is )?(locked|stuck|left) in",
  "depression (in|on) (the|my|our) (road|street|sidewalk|lawn|yard|driveway)", "(swim|swimming|back|golf|brush) strokes?", "strokes? (class|lesson|technique)\\w*",
  "(smoke|co|carbon monoxide) (detector|alarm)s? (batter|install|replac|requir|rule|law|permit)\\w*", "(install|replace|buy|new) (an? |my |the )?(smoke|co|carbon monoxide) (detector|alarm)s?", "no smoking", "smoking (ban|rule|law|area|section)s?",
];

// People in a panic mistype. These words are long enough that one wrong letter still can't mean anything else, apart from the ones in FINE.
const CAREFUL = "suicide suicidal overdose overdosed seizure choking bleeding breathing unconscious ambulance emergency drowning monoxide earthquake swallowed allergic intruder burglar kidnapped strangled poisoned violence depressed depression".split(" ");
const FINE = new Set("cooking breeding blending".split(" "));
/** The words as the patterns see them: small letters, no accents or apostrophes, and danger words spelled right. */
const plainly = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").map((w) => (FINE.has(w) ? w : CAREFUL.find((c) => typo(w, c)) ?? w)).join(" ");

/** Makes the reader: give it words, and it says which card they need, or "". The first list with a match wins. */
export function reader(dangers = DANGERS, everyday = EVERYDAY) {
  const any = (patterns, flags) => new RegExp(`\\b(${patterns.join("|")})\\b`, flags);
  const lists = Object.entries(dangers).map(([kind, patterns]) => [kind, any(patterns)]), names = any(everyday, "g");
  return (text) => { const t = plainly(text).replace(names, " "); return lists.find(([, list]) => list.test(t))?.[0] ?? (HELP.test(t.trim()) ? "danger" : ""); };
}
const dangerIn = reader();

// ---------- The cards ----------
const call = (tel, words, quiet) => `<a class="btn${quiet ? " quiet" : ""}" href="${dial(tel)}">${icon("phone")}${words}</a>`;
const PGE = call(TEL.pge, `PG&E ${TEL.pge}`, true), NOW = call("911", "Call 911");
const card = (title, text, buttons, cls = "urgent") => `<div class="hit ${cls}" role="alert"><strong>${title}</strong>${text ? `<p>${text}</p>` : ""}<p class="do">${buttons}</p></div>`;
const CARDS = {
  crisis: () => card("You don’t have to handle this alone.", `Call or text 988, the Suicide and Crisis Lifeline. Someone is there right now, day or night. If you’re in danger, call 911. <span lang="es">En español: llame al 988 y oprima el 2.</span>`, call(TEL.crisis, "Call 988") + `<a class="btn quiet" href="sms:${TEL.crisis}">${icon("text")}Text 988</a>` + call("911", "Call 911", true), "care"),
  hurting: () => card("Is someone hurting you, or a child?", "If you’re in danger, call 911. The National Domestic Violence Hotline answers day and night, and Childhelp is there when it’s about a child.", NOW + call(TEL.violence, `Hotline ${TEL.violence}`, true) + call(TEL.child, `Childhelp ${TEL.child}`, true), "care"),
  gas: () => card("Smell gas? Leave now.", `Once you’re well away from it, call 911, and then PG&E. Don’t use your phone near the smell: ${out("gas", "PG&E says")} it can set the gas off.`, NOW + PGE),
  co: () => card("Carbon monoxide? Get outside now.", `Then call 911, and ${out("co", "don’t go back in")} until the firefighters say you can.`, NOW),
  line: () => card("Stay away from it, and call 911.", `Then call PG&E. If a line is on your car, ${out("lines", "stay inside")} until help comes.`, NOW + PGE),
  fire: () => card("Fire or smoke? Get out.", `Call 911 ${out("housefire", "once you’re outside")}.`, NOW),
  poison: () => card("Poison, or too much medicine?", `If they collapsed, can’t breathe, had a seizure or won’t wake up, call 911. If not, call ${out("poison", "Poison Help")}. It’s free, day and night.`, NOW + call(TEL.poison, `Poison Help ${TEL.poison}`, true)),
  danger: () => card("In danger? Call 911.", "", NOW),
};
/** The alert for these words, or no html when there is no danger in them. only: nothing else should be on the screen. */
export function alertFor(text) {
  const kind = dangerIn(text);
  return kind ? { only: kind === "crisis" || kind === "hurting", html: CARDS[kind]() } : { html: "" };
}
/** What comes first when we aren't sure what someone means: they may be telling us something we didn't understand. */
export const UNSURE = `<p class="sos loud"><span>In danger? <a href="tel:911">Call <b>911</b></a></span><span>In crisis? <a href="tel:${TEL.crisis}">Call</a> or <a href="sms:${TEL.crisis}">text <b>988</b></a></span></p>`;
