// The sun and the moon in the view, in the browser: a built page doesn't know the hour it is read.
import { orbsHtml, type View } from '@danville-hub/design/astro/orbs.ts';

const scene = document.querySelector<HTMLElement>('.scene.home')!;
const orbs = document.getElementById('orbs')!;
const view = orbs.dataset.view!.split(',').map(Number) as unknown as View;
/** How far from words they stay, in pixels. */
const NEAR = 14;

export function drawSky() {
  orbs.innerHTML = orbsHtml(new Date(), view);
  clearSky();
}

/** One that would sit behind words, or be cut by the edge of the screen, steps out of the picture. */
function clearSky() {
  const words = [...scene.querySelectorAll('.chip, .icon, .tile, .unknown')].map((element) => element.getBoundingClientRect());
  const texts = document.createTreeWalker(scene, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (texts.nextNode()) {
    range.selectNodeContents(texts.currentNode);
    words.push(...range.getClientRects());
  }
  const edge = scene.getBoundingClientRect();
  for (const orb of orbs.children) {
    orb.removeAttribute('hidden');
    const { left, right, top, bottom } = orb.getBoundingClientRect();
    const behind = words.some((word) => word.left < right + NEAR && word.right > left - NEAR && word.top < bottom + NEAR && word.bottom > top - NEAR);
    orb.toggleAttribute('hidden', left < edge.left || right > edge.right || top < edge.top || behind);
  }
}
// A turned phone, or the list of sources opening.
new ResizeObserver(clearSky).observe(scene);
document.fonts.ready.then(clearSky);
// A sun that wasn't there in the dark has no place to check.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', clearSky);
