// The admin app's page (/admin/): a shell the app (site/admin/app.js) fills in after it checks the
// login. Never indexed, in any environment. See docs/build-plan.md, "The admin app".

import { html } from '../../tools/prerender/html.mjs';

export function adminPage(ctx) {
  return {
    title: 'Admin',
    noindex: true,
    head: html`<link rel="manifest" href="/admin/manifest.webmanifest">
<link rel="apple-touch-icon" href="/admin/icon-192.png">
`,
    body: html`<div class="adm" id="admin" data-env="${ctx.env}">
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
