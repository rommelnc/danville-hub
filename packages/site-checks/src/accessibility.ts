import { availableParallelism } from 'node:os';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium, type Page, type Response } from 'playwright';
import { listPages, pagePath, readPage, type Problem } from './pages.ts';
import { serve } from './serve.ts';

/** WCAG 2.2 A and AA, plus axe's own good practices such as one main heading. */
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
/** Pages checked at the same time. */
const TABS = availableParallelism();
const COLOR_SCHEMES = ['light', 'dark'] as const;
/** 320 is the narrowest width WCAG asks a page to fit. Menus often change on a wide screen. */
const SCREENS = [
  { name: 'phone', width: 320, height: 640 },
  { name: 'wide', width: 1280, height: 800 },
];

/**
 * Opens every page of a built site in a browser, on a phone and a wide screen, in light and dark.
 * Reports what axe finds, files that don't load and sideways scrolling. Pages that only redirect are
 * skipped: the browser would leave them, and the link check covers where they go.
 */
export async function checkAccessibility(dir: string, base: string): Promise<Problem[]> {
  const files = listPages(dir).filter(
    (file) => !readPage(dir, file).querySelector('meta[http-equiv="refresh"]'),
  );
  const site = await serve(dir, base);
  const browser = await chromium.launch();
  const problems: Problem[] = [];
  try {
    for (const { name, ...viewport } of SCREENS) {
      for (const colorScheme of COLOR_SCHEMES) {
        const context = await browser.newContext({ colorScheme, viewport, reducedMotion: 'reduce' });
        // Other websites are never contacted, so one that is down can't fail our pages.
        await context.route(
          (url) => url.origin !== site.origin,
          (route) => route.abort(),
        );
        const waiting = files.values();
        const tabs = Array.from({ length: Math.min(TABS, files.length) }, async () => {
          const tab = await context.newPage();
          for (const file of waiting) {
            for (const message of await checkPage(tab, site.origin + pagePath(file, base))) {
              problems.push({ page: file, message: `${message} (${name}, ${colorScheme})` });
            }
          }
        });
        await Promise.all(tabs);
        await context.close();
      }
    }
  } finally {
    await browser.close();
    site.close();
  }
  return problems.sort((a, b) => a.page.localeCompare(b.page));
}

async function checkPage(tab: Page, address: string): Promise<string[]> {
  const found: string[] = [];
  const { origin } = new URL(address);
  const onResponse = (response: Response) => {
    const url = new URL(response.url());
    if (url.origin === origin && !response.ok()) found.push(`Couldn't load ${url.pathname}`);
  };
  tab.on('response', onResponse);
  await tab.goto(address);
  await tab.evaluate(() => {
    for (const section of document.querySelectorAll('details')) {
      // Sections that share a name close each other.
      section.removeAttribute('name');
      section.open = true;
    }
  });

  // "Legacy" only means that frames from other websites are skipped, and we don't load those. The other
  // mode opens an extra tab for every page, which doubles the time.
  const { violations } = await new AxeBuilder({ page: tab }).setLegacyMode().withTags(RULES).analyze();
  for (const { id, help, nodes } of violations) {
    for (const node of nodes) found.push(`${help} [${id}]: ${node.html}`);
  }
  const overflow = await tab.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  if (overflow > 0) found.push(`Scrolls sideways by ${overflow}px`);
  tab.off('response', onResponse);
  return found;
}
