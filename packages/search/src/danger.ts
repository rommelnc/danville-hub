import { typo } from './words.ts';

/**
 * When someone types a danger, help comes before any answer, on the reader's own device. When in doubt, it shows.
 * No list of words catches everything, so 911 and 988 stay in view whatever people type (docs/design/look-and-feel.md).
 */
export type Danger = 'crisis' | 'assault' | 'trafficking' | 'hurting' | 'gas' | 'co' | 'line' | 'fire' | 'poison' | 'danger';

const NOT = '(not|no|isnt|arent|cant|cannot|couldnt|wont|doesnt|didnt|stopped|barely|hardly)';
const KID = 'child|children|kids?|baby|toddler|son|daughter|boy|girl|infant|teen';
const FAMILY = `${KID}|mom|mother|dad|father|parents?|grand(ma|pa|mother|father)|husband|wife|brother|sister`;
const PERSON = `${FAMILY}|man|woman|lady|guy|person|friend|neighbor|worker|hiker`;
const SOMEONE = `someone|somebody|he|she|they|${PERSON}`;
const THEM = `(${SOMEONE}|spouse|fiancee?|boyfriend|girlfriend|partner|ex|step ?(dad|mom|father|mother)|uncle|aunt|cousin|coach|teacher|(baby ?)?sitter|nanny|caregiver|roommate|boss)`;
const MINE = `me|us|my (${FAMILY}|friend)`;
const SELF = '(my|him|her|them) ?sel(f|ves)';
const CHILD_ES = '(bebe|nin[oa]|hij[oa])s?';
const THING_ES = 'luz|agua|internet|wifi|celular|telefono|servicio|sistema|calentador|calefaccion|paquete|correo|bicicleta';
const HIT = '(hit|hits|hitting|beat|beats|beating|hurt|hurts|hurting|punch\\w*|slap\\w*|kick\\w*|shov(e|ed|es|ing)|threaten\\w*|touch\\w*|grab\\w*|kill|rape)';

/**
 * What people type, by the help it brings up. A test takes the patterns out one by one, and a phrase in
 * test/phrases.json, or in the design's own list, must notice each time. Add the phrase with the pattern.
 */
export const dangers: Record<Danger, readonly string[]> = {
  // Someone who may hurt themselves
  crisis: [
    'suicid\\w*', '988', '741741', 'crisis', 'self ?(harm|injury)\\w*', 'unalive', 'kms',
    `(kill|hurt|harm|cut|hang|hung|shoot|shot|drown)\\w* ${SELF}`, '(cut|slit)\\w* (my|his|her|their) (wrist|arm|leg)s?',
    `(teens|friend|student|${KID}|she|he)( is| has been| keeps| started)? cutting$`,
    '(?<!permit if )(i|im|ive|i have|i am)( been| started| keep)? cutting( again)?$',
    'want(s|ed|ing)? to (die|be dead|disappear|end it)', 'wanna (die|end it)',
    'wish\\w* (i|id|he|hed|she|shed|they|theyd) (\\w+ ){0,2}(dead|die|alive|here|born|disappear)',
    'better off (dead|without me)', '(no|any) (reason|point) (to|in) (live|living|go on|going on)',
    'nothing to live for', 'worth living', 'life (is |isnt )?worth it', 'feel\\w* like dying', 'plan(s|ning)? to die',
    '(dont|doesnt|didnt|not) (want to|wanna) (live|exist|wake up|be (here|alive))',
    '(better|happier) if (i|he|she) (was|were|wasnt|werent) (dead|gone|here|around|alive)', 'sleep forever',
    '(cant|cannot) (go on|cope|(take|do) (it|this) any ?more)', 'tired of (living|life)',
    'end\\w* (my|his|her|their) life', 'end(ing)? it all', 'end(ing)? (things|everything)', '(it all|everything|this all) to stop',
    'want(s|ed)? (it|this|everything|it all) to (be over|end)', '^(please )?((i|he|she|they) )?((just|really|so|only) )*(want|need)(s|ed)? (it|this) to stop', 'want the pain to (stop|end)', 'go to sleep and (never|not) (wake|come)',
    '(nobody|no ?one) (would |will )?(even )?(care|notice)s? if (i|im|she|shes|he|hes|they|theyre)', 'ready to die', 'goodbye (cruel )?world', 't(ake|akes|aking|ook) (my|his|her|their) own life',
    'jump\\w* off (a|the) (bridge|building|roof|overpass|cliff)', '(going|gonna|about) to jump',
    'hate (myself|my life)', '(nobody|no ?one) (loves|likes|cares about|needs|would miss|will miss) me',
    '(feel|am|im|feeling)( so| all| very| really)? (alone|lonely|worthless|useless|trapped)',
    'depress(ed|ion)', 'hopeless', '(panic|anxiety) attacks?', 'nervous breakdown',
    'mental (health|illness|breakdown)', 'eating disorders?', '(anorexi|bulimi)\\w*', 'addict(s|ed|ion)?',
    'alcoholi(c|sm)', 'relaps\\w+', '(drug|substance|alcohol|drinking) (abuse|problem)s?',
    '(help with|stop|quit) (my )?drinking',
    '(need|want|have|someone|somebody|no ?one|nobody) to talk to',
    'quier[oe] morir\\w*', 'mat(ar|e)(me|se)', 'me quiero (morir|matar|cortar)', 'quier[oe] desaparecer$', 'no aguanto mas',
    'me cort(o|e|ar) (el|la|los|las) (brazo|muneca|pierna|vena)s?', 'nadie me quiere',
    'no quiero estar aqui', 'me estoy cortando', 'feel\\w* like ending it', 'quitar(me|se)? la vida', '(se va a|se quiere|me voy a) matar',
    'no quier[oe] vivir', 'hacer(me|se) dano', 'deprimid\\w+', 'ataques? de panico',
  ],
  // Someone hurt by another person. These two come before the rest, because each has a hotline of its own.
  assault: [
    'rap(e|ed|es|ing|ist)', 'molest\\w*', '(sex|sexual|sexually) (assault|harass|abus|attack)\\w*',
    '(me|la|lo) viol(o|aron)', 'violaron a', 'violad[oa]s?', 'violacion sexual', 'victima de (una )?violacion', '^(fue )?(una )?violacion$', // it also means breaking a rule
    '(abusos?|acoso) sexual(es)?', 'abus(o|aron|ad[oa]s?) sexualmente', 'abusaron de', 'abuso de (mi|ella)',
    `${THEM} forced (me|her|him)( (last night|yesterday|today))?$`, 'forced (himself|herself|themselves|themself) on (?!a diet)\\w+', '(forc|coerc|pressur)(e|ed|es|ing) (\\w+ ){0,2}to (have sex|kiss|undress|touch (me|him|her|them|his|my|it))', '(made|makes|making) ((me|her|him|us|them) |(my|our) (\\w+ ){1,2})have sex(?! ed(ucation)?\\b)', 'forced sex',
    '(forc|coerc|pressur)(e|ed|es|ing) (\\w+ ){0,2}(in)?to sex(?! (work|traffick\\w*|slave\\w*|trade|ed|education))', '(me|la|lo) (forzo|obligo)( anoche| ayer| a tener (sexo|relaciones)\\b.*)?$',
  ],
  trafficking: ['traffick(ed|er|ers|ing)', 'tra(ta|fico) de (personas|mujeres|ninas|ninos)', 'forced (labor|labour|work|prostitution)', 'forc(ed|ing) (\\w+ )?(to|into) (work(?! overtime)|sex (work|slave\\w*|trade)|prostitution)', 'trabajos? forzados?'],
  hurting: [
    'abus(e|es|ed|er|ing|ive|o)', `${THEM} (\\w+ )?(controls|(is )?controlling) me`, 'domestic (violence|dispute)',
    'stalk(ed|er|ers|ing)', 'strangl\\w*',
    'chok(ed|es|ing) me', 'drugged',
    `${THEM} (\\w+ ){0,4}${HIT} (${MINE})`,
    `${HIT} (his|her|their) (kids?|child|children|son|daughter|baby|wife|husband|girlfriend|boyfriend|mom|mother|dad|father)`,
    '(afraid|scared) (of|to) (go home|him|her|(my )?(husband|wife|boyfriend|girlfriend|partner|ex|dad|father|stepdad|mom|mother|stepmom))',
    '(not|dont feel|un) ?safe (at|in my) (home|house)', '((im|i am|we are|were) (not |un)|dont feel )safe$', '(wont|doesnt|never) lets? me (leave|go|out)',
    'controls my (money|phone)', `${THEM} (is |gets )(\\w+ )?violent`,
    '(restraining|protective) orders?', '(womens|family) shelters?', 'battered', 'cps', 'child protective services',
    '(child|elder) neglect',
    'me (pega|pego|golpea|golpeo|maltrata)', 'maltrato', 'violencia (domestica|familiar)',
    'me (amenaza|amenazo)', 'me quiere (matar|pegar|hacer dano)', 'me siguen? (pegando|golpeando|maltratando|amenazando)', 'miedo (de|a) mi (pareja|esposo|esposa|marido|novio|novia|ex|papa|padrastro)', `toc(a|o|an) a mi ${CHILD_ES}`,
  ],
  gas: ['(gass?|propane) (leak|leek|smell|odou?r)\\w*', 'gas emergency', 'gas (main|line|pipe) (\\w+ )?(hit|cut|broke|broken|burst|rupture\\w*|leak\\w*)', 'leak\\w*( \\w+)? (gas|propane)', '(smell|stink)\\w*\\b.*\\b(gass?|propane)', '(gass?|propane)\\b.*\\b(smell|leak)\\w*', 'hiss\\w*\\b.*\\b(gas|meter|pipe)', '(gas|stove|burner|oven) (was |is )?(left )?on (gas|all (day|night))', 'left (the |my )?(gas|stove|burner|oven) on', 'rotten eggs?', '(huele|olor|fuga) (mucho )?(a |de )?gas', 'gas(olina)? olor', '(broken?|burst|leaky|ruptured?|cut|hit|damaged?|punctured?) (a |the |our |my )?(natural )?gas (line|pipe|main)s?', '(rompi|rompio|rompimos|rompieron) (la |el |una |un )?(tuberia|tubo|linea) del? gas', '(tuberia|tubo|linea) del? gas (esta )?rot[oa]', 'huevos? podridos?'],
  co: ['monoxide', 'co ?2? (alarm|detector|poison\\w*)', 'dioxide (alarm|detector)',
    '(everyone|everybody|we|weve|all of us|(my|the|our) (whole |entire )?(family|house|household)) (\\w+ ){0,5}(is|are|has|have|been|feels?|feeling|got|getting|having|with) (\\w+ ){0,2}(dizzy|headaches?)', '(todos|(mi|la) familia)\\b.*\\b(mareos?|maread[oa]s?|dolor(es)? de cabeza)'],
  line: [
    '(tree|branch|limb|car|truck)\\b.*\\b(power|electric\\w*|utility) ?(line|wire|pole|cable)s?',
    '(tree|branch|limb|kite)\\b.*\\b(on|in|hit|touching)\\b.*\\bwires?',
    '(line|powerline|wire|pole|cable)s?\\b.*\\b(down|downed|fell|fallen|falling|hanging|broken?|snapped|spark\\w*|touching|on the ground|on fire)',
    '(down|downed|fallen|hanging|broken|live|sparking) (power |electric\\w* |utility )?(line|powerline|wire|pole|cable)s?',
    '(line|wire|pole|cable)s?\\b.* (on|in|over|across) (my|the|our|a) (car|truck|house|roof|fence|yard|street|road|ground|driveway|tree|lawn|sidewalk)',
    'spark(s|ing)', 'transformer', 'electrocut\\w*', 'electric shock', 'cables? caid\\w+',
    '(fell|fallen) on (the|my|our) (power ?)?lines?', '(cayo|cayeron) (un |el |los |unos )?(cable|poste)s?', 'cables? tirad[oa]s?', 'arbol\\b.*\\bcables?', '(cable|poste|transformador)\\b.*\\bchispas?',
  ],
  fire: ['fires?', 'fier', 'se (quema|esta quemando)', 'smok(e|ey|y|ing)', 'flames?', 'burning', 'explo(de|ded|sion)', 'wildfires?', 'incendios?', 'fuego', 'humo'],
  poison: [
    'poison(ed|ing|s|ous)?', 'overdos\\w*',
    'too (many|much) (\\w+ )?(pills?|medicine|medication|meds|tylenol|advil|melatonin|gummies|edibles)',
    '(whole|entire) bottle', '(took|taken|swallowed)\\b.*\\b(pills?|tablets?|meds|medicine|medication)',
    `(i|${SOMEONE}) (just |have |has )?(took|taken|swallowed) (too (many|much)|(all|a (whole )?(bunch|lot|handful)) of (them|it))$`,
    `(i|${SOMEONE}) (just )?(od|odd|oded)`, 'swallow(ed|ing)', 'narcan', 'fentanyl', 'envenen\\w+', 'sobredosis',
    'tom[eo] (muchas|demasiadas|todas) (las )?(pastilla|medicina)s',
    `${CHILD_ES}\\b.*\\b(trago|tomo|comio|bebio)\\b.*\\b(pila|cloro|pastilla|medicina|jabon|detergente|moneda|iman|veneno)(s|es)?`, 'tomo (el )?veneno',
    `(${KID}) (\\w+ )?(ate|eaten|eating|chewed)\\b.*\\bplants?`,
    '(ate|eaten|eating|drank|drinking|licked|chewed|got into)\\b.*\\b(poison|bleach|pods?|detergent|soap|cleaner|antifreeze|gasoline|batter(y|ies)|magnets?|pills?|medicine|medication|meds|tylenol|advil|motrin|ibuprofen|aspirin|benadryl|melatonin|vitamins?|edibles?|gumm(y|ies)|mushrooms?|berr(y|ies)|sanitizer|mouthwash|nicotine|vapes?|coins?|(\\w+ )?(fluid|remover)|pesticide|weed ?killer|chemicals?)',
  ],
  danger: [
    '911', 'emergenc(y|ies|ia)', 'ambulanc(e|es|ia)', 'paramedics?',
    // Health
    'chest (\\w+ )?(pains?|hurts?|tight\\w*|pressure)', '(pains?|tight\\w*|pressure) (in|on) (\\w+ )?chest',
    'strokes?', 'face( is)? droop\\w*', 'slurr\\w*', 'seizures?', 'convulsi\\w*', 'cho(k|ck)(e|ed|es|ing)',
    `${NOT} (\\w+ )?breath\\w*`, '(trouble|hard|difficulty|struggling)( to)? breath\\w*', 'short(ness)? of breath',
    'unconscious', 'unresponsive', 'collapsed', 'passed out', 'faint(ed|ing)?', `${NOT} wak(e|ing)`, 'bleed(s|ing)?',
    'heart at+a(c|k|ck)', '(blue|purple) lips', 'lips? (is |are |look |turned |turning )*(blue|purple)', `blood (${NOT.slice(1, -1)}) stop\\w*`, 'blood (everywhere|all over)', 'cant (get up|feel my \\w+)',
    `(${SOMEONE}) (is |has |looks |turned |turning |went )*(blue|purple|limp)$`,
    `(${SOMEONE}) (has |just |is )*(stopped|isnt|not) (moving|responding)`, '(lots|lot|losing|coughing|throwing up)( up)?( of)? blood', 'allergic( reaction)?',
    'anaphyla\\w*', 'epipen', '(throat|tongue|face|lips?)( is| are)? (clos|swell|swoll)\\w*',
    'drown\\w*', 'concussion', 'head injur(y|ies)', 'hit (my|his|her|their) head', '(im|is|got|been|badly) hurt',
    'injured', 'broken? (\\w+ )?(leg|arm|hip|neck|bone|wrist|ankle|finger|nose|rib)s?', 'bone sticking',
    'cut (off )?(my|his|her|their) (finger|hand|foot|toe|thumb|head|throat)s?', 'deep cut',
    'burn(ed|t)? (my|his|her|their|himself|herself|myself)',
    'heat exhaustion', 'hypothermia', 'low blood sugar', 'water (just )?broke', 'in labor', 'contractions',
    'giving birth', 'no respira', 'infarto', 'herid[oa]s?',
    'no (puede|puedo|esta|estaba) (respirar|respirando)', '(se|me) (esta |estoy )?ahog(a|o|ando)', 'se atraganto', '(dolor|duele)\\b.*\\bpecho',
    'ataque (al corazon|cardiaco)', 'derrame cerebral', 'se desmayo', 'inconsciente', 'no (se |me )?(despierta|reacciona|responde|mueve)', `${CHILD_ES} no habla$`,
    'mucha sangre', '(de)?sangrando', 'me cai', '(se|me|nos) cayo', '(quebr|romp|fractur)(e|o|io) (el|la|un|una) (brazo|pierna|mano|pie|cadera|hueso)',
    'muriendo', 'me muero$', 'mordio (un|una)', 'mucha fiebre', '(esta|se puso|poniendo) (morad|azul)\\w*', 'rompio la fuente',
    `(i|${SOMEONE}) (\\w+ ){0,2}(fell|fallen)`, 'fell (off|from|down) (a|the|my) \\w+',
    '(fell|fallen)\\b.*\\b(cant|cannot) (get up|move)', `^(a |my )?(${KID}) (is )?in (the |a )?(pool|water|creek)`,
    '((rattle)?snake|dog|coyote|raccoon|bat|animal|spider) ?(just )?bit(e|es|ten)?', 'bit(ten)? by', 'mountain lions?',
    // On the road
    'accidents?', 'crash(ed)?', '(hit|struck|run over|ran over) by an? \\w+',
    'hit an? (person|pedestrian|cyclist|bicyclist|child|kid|deer|dog|tree|pole)',
    `(car|truck|bus|van|driver) (just )?hit (him|her|them|someone|somebody|an? \\w+|${MINE})`, 'hit and run',
    'accidente', 'choque', 'chocamos', '(car|truck|bus) wreck', '(flipped|rolled) over', '(drunk|wrong way) driv(er|ers|ing)', 'driving drunk',
    // Someone dangerous
    'intruders?', 'prowlers?', 'break(ing)? in(s|to)?', 'broken? in(to)?', 'burglar\\w*', 'robb(ed|er|ery|ing)',
    'gun(s|shots?|man|fire)?', 'shoot(er|ers|ing|s)?', 'shots? fired', '(been|got|was) shot',
    '(has|have|with|got) an? (knife|weapon)', 'bombs?', 'stabb\\w*', 'attack(s|ed|ing)?', 'assault\\w*', 'kidnap\\w*',
    'abduct\\w*', 'hostage', 'carjack\\w*', 'threat(s|en|ens|ened|ening)?', 'amenazas?', 'amenazan', 'harass(ed|es|ing|ment)?', 'me (esta |estan )?acos(an?|o|aron|ando)', 'tiroteos?', 'lockdowns?', 'swatt(ed|ing)', '^shots (at|in|near|outside)', '(hear|heard|hearing) (\\w+ )?shots', 'van? a (matar(nos|l[aeo]s?)?|disparar)', 'voy a matar', 'disparos?', 'runaway (teen|child|kid|son|daughter|girl|boy)',
    '(blow|blew|blowing) up (the|my|our|a|this) (\\w+ )?(school|class|house|home|building|church|car)', '(hit|kill) list', '(knife|knives|weapon)s? (at|in|to) (\\w+ )?(school|class|campus)', 'scream(ing|s)?',
    '(someone|somebody|stranger|man|guy) (is )?(in|inside|outside|at|on|around) (my|the|our) (house|home|door|yard|backyard|garage|car|window|porch|roof)',
    '(following|chasing) (me|us)', 'followed me',
    '(someone|somebody|stranger|man|guy|he|she|they) .*(trying|tried|tries) to ((get|come) in(side)?(?! (touch|contact))|open my (door|window))',
    'my ex (is |just )?(here|outside|at|showed up)', '(trying|tried) to break (\\w+ ){0,2}(window|door|lock)', '(trying|going|wants) to (kill|hurt) (me|us|him|her|them|my \\w+)',
    'ladron(es)?', '(alguien|hombre|desconocido)\\b.*\\b(entrar|entrando|entro)', 'pistola', 'armad[oa]s?', 'balazos?', 'disparan(do)?', '(metieron|entraron) (a|en) (mi|la) casa', '(metio|entro) (alguien|un (hombre|desconocido))', '(hombre|mujer|alguien|persona)\\b.*\\bcon (un |una )?(arma|cuchillo|machete|navaja)', '(tiene|trae) (un |una )?(arma|cuchillo|machete|navaja)', '(me quieren|nos quieren?) (matar|pegar|hacer dano)', 'me (esta|estan|vienen?|andan?) siguiendo', 'me (per)?siguen? (gritando|acosando)', '(?<!no )me (per)?siguen?(?! \\w+ndo\\b)',
    // Everyone at once, or someone missing
    'flood(s|ed|ing)?', 'earthquakes?', 'evacuat\\w*', '(mud|land)slides?', 'hill(side)? (is )?slid(ing)?', 'trapped',
    'chemical (\\w+ )?(spill|smell|leak)', 'fumes', 'elevator\\b.*\\bstuck', 'stuck\\b.*\\belevator', 'dead body',
    'found a body', 'inundacion', 'terremoto', 'temblor',
    `${CHILD_ES} (se )?(desaparecio|perdio|no aparece)`, `(perdio|desaparecio|encuentro a) mi`,
    `(lost|missing) (my |a |an )?(${PERSON})`,
    `(${SOMEONE}) ((is|are|has been|went|got) (missing|gone|lost)|(missing|lost)( (in|on|at|near|from|since) .*)?$)`,
    `cant find my (${PERSON})`, 'cant find my (\\w+ )+(year|yr|month)s? old', `(${SOMEONE}) (\\w+ )?(didnt|hasnt|never|not) (come|came|coming) home`,
    'wander(ed|ing) (off|away)', `(${SOMEONE}) (\\w+ )?ran away`, '(amber|silver) alert',
    '(locked|stuck|left) in (a |the |my )?car', 'in (a |the |my )?hot car',
  ],
};
const HELP = /^(please )?(hurt|help|help me|i need help|sos|(necesito )?ayuda|ayudame|socorro|auxilio)( please| now| urgente| por favor)?$/;

// Everyday things with a danger word in their name. Only the name itself is calm: 'fire station' is, 'fire at the station' isn't.
// The test takes these out one by one too.
const ANIMAL = '(animal|bird|deer|coyote|raccoon|squirrel|skunk|possum|opossum|owl|hawk|cat|dog)s?';
const MONTH = 'january|february|march|april|may|june|july|august|september|october|november|december';
const TOWN = 'danville|san ramon|alamo|blackhawk|diablo|dougherty valley';
export const everyday: readonly string[] = [
  'fire (station|district|inspection|permit|code|pit|hydrant|marshal|extinguisher|safety|sprinkler|escape|drill|insurance|season|hazard)s?',
  'fire alarm (inspection|permit|test)s?', 'burning (permit|day|rule)s?',
  '(^wood burning$|wood burning (stove|fireplace|ban|rule|law|permit|day)s?)',
  '(flood|earthquake) (insurance|zone|map|kit|safety|drill|control|retrofit\\w*)s?', 'evacuation (zone|map|route)s?',
  'emergency (kit|supplies|alert|contact|plan|vet|plumber|electrician|locksmith)s?', 'non ?emergency',
  'not an? emergency', '(active )?shooter drills?', '(?<!\\b(hear|heard|hearing) (\\w+ )?)shots (at|in|near) (the |a |my )?(cvs|walgreens|safeway|costco|kaiser|rite aid|target|vet|pharmacy|clinic|doctors?|arm)', 'amenazan con cortar(me|nos|le)? (la |el )?(luz|agua|gas|internet|telefono|servicio)', 'matar (a )?(las |los |un |una |el |la )?(rata|raton|hormiga|cucaracha|mosquito|arana|avispa|abeja|termita|arbol|pasto|maleza)(e?s)?', '(flu|covid|vaccine|booster|allergy|tetanus) shots', '^mi (carro|coche|auto|camioneta) no (se mueve|responde)$', 'swatting flies', 'lockdown (drill|procedure|polic)\\w*', '(sexual )?harassment (training|class|classes|course|policy|policies)',
  '(accident|crash|police) reports?', 'crash course', 'hit an? (pothole|curb|bump|nail)',
  'gun (range|shop|safe|club|permit)s?', '(nerf|water|glue|staple|nail) guns?', '(photo|film|basketball|hoops?) shoot(s|ing)?', 'bamboo shoots?', 'shoot me an? (email|text|message)', '^(report )?drug traffick(ing|ers?)$', 'shoot (some )?(hoops|baskets|photos|pictures)', 'shooting (range|star)s?',
  'burglar alarms?', '(animal|pet|dog|cat) (abuse|cruelty)',
  'poison (oak|ivy)', '(?<!\\b(ate|eaten|drank|licked|got into)\\b.*)(rat|mouse|rodent|gopher|ant|weed) poison',
  `(injured|trapped) ${ANIMAL}`, `${ANIMAL} (is )?trapped`, 'fell asleep', '(year|week) end things',
  // 'winter break in San Ramon' is a holiday. Any other 'break in' may be a burglary.
  `(winter|spring|summer|fall|christmas|holiday|thanksgiving|ski) break in (20\\d\\d|${MONTH}|${TOWN})`,
  'keys? (are |is )?(locked|stuck|left) in',
  'depression (in|on) (the|my|our) (road|street|sidewalk|lawn|yard|driveway)',
  '(swim|swimming|back|golf|brush) strokes?', 'strokes? (class|lesson|technique)\\w*',
  '(smoke|co|carbon monoxide) (detector|alarm)s? (batter|install|replac|requir|rule|law|permit)\\w*',
  '(install|replace|buy|new) (an? |my |the )?(smoke|co|carbon monoxide) (detector|alarm)s?', 'no smoking',
  'smoking (ban|rule|law|area|section)s?',
  // Things that break, fall or get lost, and only when nothing else is typed: hot water that fell on someone is a danger.
  `^se (me |nos )?cayo (el|la|mi) (${THING_ES})$`, `^(se |no )?(perdio|desaparecio|encuentro a) mi (${THING_ES}|perr[oa]|gat[oa]|mascota)$`, `^no (reacciona|responde) (el|la|mi) (${THING_ES})$`,
  `^(el |la |mi )?(${THING_ES}) no (reacciona|responde)$`, '^(el |mi )?arbol se esta muriendo$',
  'seguro (de|contra) (incendio|inundacion)(e?s)?', 'pistola de agua',
  '(is|are|was|been) (a |such a |another )(\\w+ )?headaches?',
];

// People in a panic mistype. These words are long enough that one wrong letter still can't mean anything else,
// apart from the real words in words.ts.
// Spanish ones too.
const CAREFUL = (
  'suicide suicidal overdose overdosed seizure choking bleeding breathing unconscious ambulance emergency ' +
  'drowning monoxide earthquake swallowed allergic intruder burglar kidnapped strangled poisoned violence ' +
  'depressed depression poison collapsed tylenol ' +
  'suicidar suicidio incendio sobredosis convulsiones ambulancia emergencia inconsciente'
).split(' ');
/** Shorter words, where one wrong letter could mean anything, so only the slips people make. */
const SLIPS: Readonly<Record<string, string>> = {
  kil: 'kill', hlep: 'help', tryng: 'trying', leek: 'leak', leeking: 'leaking', lek: 'leak', smels: 'smells', egs: 'eggs',
  wier: 'wire', wiers: 'wires', lin: 'line', fel: 'fell', smok: 'smoke', gunn: 'gun', strok: 'stroke', pane: 'pain',
  uncontious: 'unconscious', detecter: 'detector', kiero: 'quiero', uele: 'huele', gaz: 'gas', umo: 'humo', ensendio: 'incendio',
  combulsiones: 'convulsiones', resperar: 'respirar',
};
/** The words as the patterns see them: small letters, no accents or apostrophes, and danger words spelled right. */
function plainly(text: string): string {
  const letters = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '');
  const words = letters.replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
  return words.map((word) => (Object.hasOwn(SLIPS, word) ? SLIPS[word]! : (CAREFUL.find((danger) => typo(word, danger)) ?? word))).join(' ');
}

/** Whether an everyday name is in the words: "fire station". */
export const isEveryday = (text: string): boolean => new RegExp(`\\b(${everyday.join('|')})\\b`).test(plainly(text));

/** Makes the reader: give it words, and it says which kind of help they need, if any. The first list with a match wins. */
export function dangerReader(lists = dangers, names = everyday): (text: string) => Danger | undefined {
  const any = (patterns: readonly string[], flags?: string) => new RegExp(`\\b(${patterns.join('|')})\\b`, flags);
  const kinds = (Object.keys(lists) as Danger[]).map((kind) => ({ kind, pattern: any(lists[kind]) }));
  const calm = any(names, 'g');
  return (text) => {
    const words = plainly(text).replace(calm, ' ');
    return kinds.find(({ pattern }) => pattern.test(words))?.kind ?? (HELP.test(words.trim()) ? 'danger' : undefined);
  };
}

export const dangerIn = dangerReader();

/** Someone in crisis or being hurt sees who to call, and nothing else on the screen. */
export const showsAlone = (danger: Danger | undefined): boolean =>
  danger === 'crisis' || danger === 'assault' || danger === 'trafficking' || danger === 'hurting';
