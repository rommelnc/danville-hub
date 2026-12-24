/** What a guide does in the browser. It works without: rows open by themselves, and the next build drops what is past. */

/** Takes away the words whose last day has passed, and shows the note about old facts from its first day on. */
export function tidy(page: ParentNode, now: Date): void {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);
  for (const words of page.querySelectorAll<HTMLElement>('[data-until]')) if (words.dataset.until! < today) words.remove();
  for (const box of page.querySelectorAll<HTMLElement>('[data-from]')) if (box.dataset.from! <= today) box.hidden = false;
}

/** Opens the row that an address such as #fence points to. */
export function openRow(page: Pick<Document, 'getElementById'>, hash: string): void {
  page.getElementById(hash.slice(1))?.querySelector(':scope > details')?.setAttribute('open', '');
}
