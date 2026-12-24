import { split } from './words.ts';

export interface NamedPlace<Town extends string> {
  /** As typed, in small letters: "dougherty valley". */
  name: string;
  /** The town whose offices serve it. */
  town: Town;
  /** The other words. */
  rest: string;
}

/** Neighborhoods with a town's name in theirs, that are not in that town. */
const ELSEWHERE = ['alamo creek'];

/** The longest place name in the words, unless it is part of another name: a road, a school, the mountain. */
export function placeIn<Town extends string>(text: string, places: Readonly<Record<string, Town>>): NamedPlace<Town> | undefined {
  const typed = ` ${split(text).join(' ')} `;
  const words = ELSEWHERE.filter((name) => !(name in places))
    .reduce((rest, name) => rest.replaceAll(` ${name} `, ' '), typed)
    .replace(/ san ramon valley /g, ' valley ')
    .replace(/ (mt|mount) diablo /g, ' mountain ')
    .replace(/ (danville|diablo|alamo|san ramon|dougherty valley) (blvd|boulevard|road|rd|vista|elementary|middle|high) /g, ' ');
  const [found] = Object.entries(places)
    .filter(([name]) => words.includes(` ${name} `))
    .sort(([a], [b]) => b.length - a.length);
  return found && { name: found[0], town: found[1], rest: words.replace(` ${found[0]} `, ' ').trim() };
}

export interface School {
  /** Without the kind of school: "Tassajara Hills". */
  name: string;
  /** "Elementary School". */
  kind: string;
  /** Its own page, once there is one. */
  href?: string;
}

/** Names that are also places or plain words need the kind of school beside them. */
const SHARED = /^(Alamo|California|Venture|Dougherty Valley|San Ramon Valley|Country Club|Live Oak|Iron Horse|Green Valley)$/;

/** A school named in the words. The first word is enough when it is long and only one school has it: "tassajara". */
export function schoolIn(text: string, schools: readonly School[]): School | undefined {
  const typed = split(text);
  const words = ` ${typed.join(' ')} `;
  const named = schools.find(({ name, kind }) => {
    const level = SHARED.test(name) ? ` ${kind.split(' ')[0]!.toLowerCase()}` : '';
    return words.includes(` ${name.toLowerCase()}${level} `);
  });
  if (named) return named;
  const [only] = typed;
  if (typed.length !== 1 || !only || only.length <= 7) return undefined;
  const starts = schools.filter(({ name }) => !SHARED.test(name) && name.toLowerCase().startsWith(`${only} `));
  return starts.length === 1 ? starts[0] : undefined;
}
