import { AxeBuilder } from '@axe-core/playwright';
import { chromium, type Response } from 'playwright';
import { listPages, pagePath, readPage, type Problem } from './pages.ts';
import { serve } from './serve.ts';

/** WCAG 2.2 A and AA, plus axe's own good practices such as one main heading. */
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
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
        const page = await context.newPage();
        for (const file of files) {
          const report = (message: string) =>
            problems.push({ page: file, message: `${message} (${name}, ${colorScheme})` });
          const onResponse = (response: Response) => {
            if (!response.ok()) report(`Couldn't load ${response.url().replace(site.origin, '')}`);
          };
          page.on('response', onResponse);
          await page.goto(site.origin + pagePath(file, base));
          await page.evaluate(() => document.querySelectorAll('details').forEach((item) => (item.open = true)));

          const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
          for (const { id, help, nodes } of violations) {
            for (const node of nodes) report(`${help} [${id}]: ${node.html}`);
          }
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          if (overflow > 0) report(`Scrolls sideways by ${overflow}px`);
          page.off('response', onResponse);
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
    site.close();
  }
  return problems;
}
