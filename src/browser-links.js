import { sameOrigin } from './routes.js';

export function linkDestination(event, { document, location }) {
  if (event.defaultPrevented || event.button !== 0 ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;

  const anchor = event.target?.closest?.('a[href]');
  if (!anchor || anchor.hasAttribute('download') || anchor.hasAttribute('target') ||
      anchor.relList?.contains('external') || document.querySelector('base[target]')) return null;

  const href = anchor.getAttribute('href');
  if (href.trim().startsWith('#')) return null;

  try {
    const url = new URL(href, document.baseURI);
    if (!sameOrigin(url, location)) return null;

    const samePage = url.pathname === location.pathname && url.search === location.search;
    return url.hash && samePage ? null : url;
  } catch {
    return null;
  }
}
