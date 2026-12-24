/**
 * The pages every page links to. Add yours here when it goes live, in this order: School, Home projects, Who to call.
 * The town picker joins the top bar when its page exists (Hub 0.2).
 */
export const mainPages = [
  { id: 'school', name: 'School', path: '/school/' },
  { id: 'home-projects', name: 'Home projects', path: '/danville/permits/do-i-need-one/' },
  { id: 'who', name: 'Who to call', path: '/who/' },
] as const satisfies readonly MainPage[];

/** Every page links here too, from the top bar and the phone bar. */
export const searchPath = '/search/';

/** What a page can pass as `current`. A name that isn't in the list fails the type check. */
export type MainPageId = (typeof mainPages)[number]['id'] | 'search';

/** Where people tell us what is wrong or missing. */
export const report = 'https://github.com/rommelnc/danville-hub/issues/new/choose';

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
