/**
 * Everything the site keeps on a reader's own device. Nothing else in hub/src may keep or read anything there: the page
 * that shows it, and forgets it (/device/), knows only what is here. None of it is ever sent.
 *
 *   town     the town they picked last: "alamo"
 *   bin      their garbage day: "1" is Monday. "0" is a day they took back
 *   schools  the ids of their schools, in the order they kept them: ["alamo-elementary"]
 *
 * A page can be older or newer than what it finds, and people can change it by hand. So whoever reads a town, a day or
 * a school checks that it is one we know, and skips it if not. The front page and /device/ also drop a school we don't
 * know, because its id alone would still count as a school.
 *
 * Some browsers refuse to keep anything, for example in a private window. Then nothing is kept, and nothing breaks.
 */

/** The name of each thing. The page that shows them has to know every one. */
export const KEPT = ['town', 'bin', 'schools'] as const;
export type Kept = (typeof KEPT)[number];

/** Copied into pages as text, to run before they are drawn. So it can't use anything outside itself. */
export function townKept(): string | undefined {
  try {
    return localStorage.getItem('town') ?? undefined;
  } catch {
    return undefined;
  }
}

/** Copied too. */
export function schoolsKept(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem('schools') ?? '[]');
    return Array.isArray(list) ? [...new Set(list.filter((id): id is string => typeof id === 'string'))] : [];
  } catch {
    return [];
  }
}

/** Copied too. */
export function garbageDayKept(): string | undefined {
  try {
    return localStorage.getItem('bin') ?? undefined;
  } catch {
    return undefined;
  }
}

/** Whether the browser really kept it. */
function keep(name: Kept, value: string): boolean {
  try {
    localStorage.setItem(name, value);
    return true;
  } catch {
    return false;
  }
}
export const keepTown = (town: string) => keep('town', town);
export const keepGarbageDay = (day: string) => keep('bin', day);

/** Puts a school after the ones that are there. */
export const keepSchool = (id: string) => keep('schools', JSON.stringify([...new Set([...schoolsKept(), id])]));

export function forgetSchool(id: string): boolean {
  const left = schoolsKept().filter((other) => other !== id);
  return left.length > 0 ? keep('schools', JSON.stringify(left)) : forget('schools');
}
/** Drops a school that closed or got another name. Its row would be gone, and its id would still count as a school. */
export function forgetUnknownSchools(known: Record<string, unknown>): void {
  for (const id of schoolsKept()) if (!Object.hasOwn(known, id)) forgetSchool(id);
}
export function forget(name: Kept): boolean {
  try {
    localStorage.removeItem(name);
    return true;
  } catch {
    return false;
  }
}
export const forgetAll = () => KEPT.forEach(forget);

/** Whether this browser keeps anything at all. Ask before offering it. */
export function canKeep(): boolean {
  try {
    localStorage.setItem('try', '');
    localStorage.removeItem('try');
    return true;
  } catch {
    return false;
  }
}
