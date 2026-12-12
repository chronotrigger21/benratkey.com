// The HTML shell every prerendered page shares: title, link-preview card,
// robots, favicon, and the page's assets.

import { html } from '../../tools/prerender/html.mjs';
import { slotText } from './slot.mjs';

export function layout({ page, ctx, assets }) {
  const { site } = ctx.content;
  const title = page.docTitle ?? (page.title ? `${page.title} · ${site.title}` : site.title);
  const description = page.description ?? slotText(ctx, 'site.description');
  const isError = (ctx.route.status ?? 200) !== 200;
  const url = isError || page.noindex ? null : new URL(ctx.route.path, site.url).href;
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${description && html`<meta name="description" content="${description}">\n`}${(ctx.env !== 'production' || page.noindex) && html`<meta name="robots" content="noindex, nofollow">\n`}${url && html`<link rel="canonical" href="${url}">
<meta property="og:type" content="${page.ogType ?? 'website'}">
<meta property="og:site_name" content="${site.title}">
<meta property="og:title" content="${page.title ?? site.title}">
<meta property="og:url" content="${url}">
${description && html`<meta property="og:description" content="${description}">\n`}${page.ogImage && html`<meta property="og:image" content="${page.ogImage}">\n`}`}<meta name="theme-color" content="#efe6d2">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/atom+xml" href="/feed.xml" title="${site.title}: everything">
<link rel="alternate" type="application/atom+xml" href="/writing/feed.xml" title="${site.title}: writing">
<link rel="alternate" type="application/atom+xml" href="/writing/wire/feed.xml" title="${site.title}: the Wire">
${page.head ?? ''}${assets}
</head>
<body${page.bodyClass ? html` class="${page.bodyClass}"` : ''}>
${page.body}
</body>
</html>
`;
}
