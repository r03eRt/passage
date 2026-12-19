export function normalizePath(path) {
  return '/' + path.replace(/^\/+|\/+$/g, '');
}

export function sameOrigin(left, right) {
  return left.origin === right.origin && left.protocol === right.protocol;
}

export function readRoute(url, base) {
  const pathname = normalizePath(url.pathname);
  if (base === '/') return pathname;
  if (pathname === base) return '/';
  return pathname.startsWith(base + '/') ? pathname.slice(base.length) : null;
}

export function resolveRoute(path, location, base) {
  if (typeof path !== 'string') throw new TypeError('The path must be a string.');

  const input = path.trim();
  const absolute = /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(input);
  const url = new URL(absolute ? input : '/' + input, location.origin);
  if (!sameOrigin(url, location)) {
    throw new TypeError('The path must be on the same origin.');
  }

  const route = readRoute(url, base) ?? normalizePath(url.pathname);
  url.pathname = base === '/' ? route : base + (route === '/' ? '' : route);
  return { url, route };
}
