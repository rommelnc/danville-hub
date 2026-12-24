import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from 'playwright';
import { listPages, pagePath, type Problem } from './pages.ts';
import { serve } from './serve.ts';

/** WCAG 2.2 A and AA, plus axe's own good practices such as one main heading. */
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const COLOR_SCHEMES = ['light', 'dark'] as const;
/** The narrowest width WCAG asks a page to fit without sideways scrolling. */
const NARROW = { width: 320, height: 640 };

/** Opens every page of a built site in a browser, in light and dark, and reports what axe finds. */
export async function checkAccessibility(dir: string, base: string): Promise<Problem[]> {
  const files = listPages(dir);
  const site = await serve(dir, base);
  const browser = await chromium.launch();
  const problems: Problem[] = [];
  try {
    for (const colorScheme of COLOR_SCHEMES) {
      const context = await browser.newContext({ colorScheme, viewport: NARROW, reducedMotion: 'reduce' });
      const page = await context.newPage();
      for (const file of files) {
        const response = await page.goto(site.origin + pagePath(file, base));
        if (!response?.ok()) throw new Error(`Could not open ${file}: ${response?.status()}`);

        const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
        for (const { id, help, nodes } of violations) {
          for (const node of nodes) {
            problems.push({ page: file, message: `${help} (${id}, ${colorScheme}): ${node.html}` });
          }
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        if (overflow > 0) {
          problems.push({
            page: file,
            message: `Scrolls sideways by ${overflow}px on a ${NARROW.width}px screen (${colorScheme})`,
          });
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
    site.close();
  }
  return problems;
}
