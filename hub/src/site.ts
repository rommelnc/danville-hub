/**
 * The pages every page links to. Add yours here when it goes live, in this order: School, Home projects, Who to call.
 * Search and the town picker join the top bar and the phone bar when their pages exist (Hub 0.2).
 */
export const mainPages = [
  { id: 'school', name: 'School', path: '/school/' },
  { id: 'home-projects', name: 'Home projects', path: '/danville/permits/do-i-need-one/' },
  { id: 'who', name: 'Who to call', path: '/who/' },
] as const satisfies readonly MainPage[];

/** What a page can pass as `current`. A name that isn't in the list fails the type check. */
export type MainPageId = (typeof mainPages)[number]['id'];

interface MainPage {
  /** What a page passes as `current`. */
  id: string;
  name: string;
  /** From the site's root, with a slash at both ends: "/school/". */
  path: `/${string}/`;
}

/** The full path of a page: to('/school/') is "/danville-hub/school/". */
export function to(path: `/${string}`): string {
  return import.meta.env.BASE_URL.replace(/\/$/, '') + path;
}
