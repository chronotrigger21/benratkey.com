// The admin app's page (/admin/): a shell the app (site/admin/app.js) fills in after it checks the
// login. Never indexed, in any environment. See docs/build-plan.md, "The admin app".

import { html } from '../../tools/prerender/html.mjs';
import { projectList } from '../../tools/prerender/world.mjs';

export function adminPage(ctx) {
  // The projects a telegram can be connected to, from the build (so the Telegram tab needs no API call).
  const projects = JSON.stringify(projectList(ctx.content).map((p) => ({ slug: p.slug, name: p.name })));
  return {
    title: 'Admin',
    noindex: true,
    head: html`<link rel="manifest" href="/admin/manifest.webmanifest">
<link rel="apple-touch-icon" href="/admin/icon-192.png">
`,
    body: html`<div class="adm" id="admin" data-env="${ctx.env}" data-projects="${projects}">
  <header class="adm-head">
    <p class="adm-brand">benratkey.com <span>admin</span></p>
  </header>
  <main class="adm-main" id="adm-main">
    <p class="adm-note">Loading…</p>
    <noscript><p class="adm-note">The admin app needs JavaScript.</p></noscript>
  </main>
</div>`,
  };
}
