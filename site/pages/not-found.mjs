// The 404 page nginx serves for unknown paths. A stand-in until the section
// design round gives it its real look ("lost at sea", with a way home).

import { html } from '../../tools/prerender/html.mjs';

export function notFoundPage() {
  return {
    title: 'Not found',
    body: html`<main class="holding">
  <div class="holding__card">
    <p class="holding__kicker">404 · not found</p>
    <p><a href="/">Back to benratkey.com</a></p>
  </div>
</main>`,
  };
}
