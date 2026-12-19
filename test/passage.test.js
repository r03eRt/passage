import assert from 'node:assert/strict';
import test from 'node:test';
import Passage from 'passage';

function browserAt(path = '/') {
  const browser = new EventTarget();
  browser.location = new URL(path, 'https://passage.test');
  browser.document = new EventTarget();
  browser.document.querySelector = () => null;
  Object.defineProperty(browser.document, 'baseURI', { get: () => browser.location.href });
  browser.history = {
    state: { existing: true },
    calls: [],
    pushState(state, _title, url) {
      this.calls.push('push');
      this.state = state;
      browser.location = new URL(url);
    },
    replaceState(state, _title, url) {
      this.calls.push('replace');
      this.state = state;
      browser.location = new URL(url);
    }
  };
  return browser;
}

function click(browser, href, { attributes = [], external = false, ...modifiers } = {}) {
  const anchor = {
    getAttribute: () => href,
    hasAttribute: attribute => attributes.includes(attribute),
    relList: { contains: () => external }
  };
  const event = Object.assign(new Event('click', { cancelable: true }), { button: 0 }, modifiers);
  Object.defineProperty(event, 'target', { value: { closest: () => anchor } });
  browser.document.dispatchEvent(event);
  return event.defaultPrevented;
}

test('init, go, redirect and replace update history and dispatch as documented', () => {
  const browser = browserAt('/app?first');
  const routes = [];
  const router = new Passage({ base: '/app/', controllers: route => routes.push(route) }, browser);

  router.init();
  assert.deepEqual(browser.history.state, { existing: true });
  router.go('/app/gallery/photos/?sort=new#album');
  assert.equal(browser.location.href, 'https://passage.test/app/gallery/photos?sort=new#album');
  router.redirect('contact');
  router.replace('settings');
  assert.equal(browser.location.pathname, '/app/settings');
  assert.deepEqual(browser.history.calls, ['replace', 'push', 'replace', 'replace']);
  assert.deepEqual(routes, [[''], ['gallery', 'photos'], ['contact']]);
});

test('the base matches whole segments and programmatic routes stay on the origin', () => {
  const browser = browserAt('/app');
  const routes = [];
  const router = new Passage({ base: 'app', controllers: route => routes.push(route) }, browser);

  router.go('/apple');
  assert.equal(browser.location.pathname, '/app/apple');
  assert.deepEqual(routes, [['apple']]);
  assert.throws(() => router.go('https://passage.test.evil/app'), TypeError);
  assert.throws(() => router.go('blob:https://passage.test/id'), TypeError);
  assert.equal(browser.location.pathname, '/app/apple');
});

test('controllers receive their context and stale continuations expire', () => {
  const browser = browserAt();
  const context = {};
  const continuations = new Map();
  const seen = [];
  const router = new Passage({
    context,
    controllers: [
      function ([route], next) {
        assert.equal(this, context);
        continuations.set(route, next);
      },
      ([route]) => seen.push(route)
    ]
  }, browser);

  router.go('first');
  router.go('second');
  continuations.get('first')();
  continuations.get('second')();
  continuations.get('second')();
  router.go('third');
  router.destroy();
  continuations.get('third')();
  router.go('ignored');
  assert.deepEqual(seen, ['second']);
  assert.equal(browser.location.pathname, '/third');
});

test('popstate reads the current URL and respects pause and cleanup', () => {
  const browser = browserAt('/app');
  const routes = [];
  const router = new Passage({
    base: 'app',
    allowNavigation: false,
    controllers: route => routes.push(route)
  }, browser);

  router.go('blocked');
  browser.dispatchEvent(new Event('popstate'));
  router.allowNavigation = true;
  browser.location = new URL('https://passage.test/app/back?query=1');
  browser.dispatchEvent(new Event('popstate'));
  browser.location = new URL('https://passage.test/outside');
  browser.dispatchEvent(new Event('popstate'));
  router.destroy();
  browser.location = new URL('https://passage.test/app/ignored');
  browser.dispatchEvent(new Event('popstate'));
  assert.deepEqual(routes, [['back']]);
  assert.deepEqual(browser.history.calls, []);
});

test('only eligible in-app links use router navigation', () => {
  const browser = browserAt('/app/');
  const routes = [];
  const router = new Passage({ base: 'app', controllers: route => routes.push(route) }, browser);

  assert.equal(click(browser, '#section'), false);
  assert.equal(click(browser, '/outside'), false);
  assert.equal(click(browser, 'https://passage.test.evil/app'), false);
  assert.equal(click(browser, 'photos', { metaKey: true }), false);
  assert.equal(click(browser, 'photos', { attributes: ['download'] }), false);
  assert.equal(click(browser, 'photos', { external: true }), false);
  assert.equal(click(browser, 'photos?q=night'), true);
  assert.equal(browser.location.href, 'https://passage.test/app/photos?q=night');
  assert.deepEqual(routes, [['photos']]);
  router.destroy();
  assert.equal(click(browser, '/app/other'), false);
});

test('accepts a single controller, supports clicks opt-out and formats titles', () => {
  const browser = browserAt();
  assert.throws(() => new Passage({ controllers: [] }, browser), TypeError);
  const router = new Passage({
    controllers() {},
    clicks: false,
    titleBase: 'Passage',
    titleSeparator: '·'
  }, browser);

  assert.equal(click(browser, '/other'), false);
  router.title('Home');
  assert.equal(browser.document.title, 'Passage · Home');
});

test('a silent replacement keeps the current chain, while a new route cancels it', () => {
  const browser = browserAt();
  const routes = [];
  let resumeFirst;
  const router = new Passage({
    controllers: [
      ([route], next) => {
        if (route === 'first') {
          resumeFirst = next;
        } else if (route === 'redirect') {
          router.redirect('/final');
          next();
        } else {
          next();
        }
      },
      ([route]) => routes.push(route)
    ]
  }, browser);

  router.go('/first');
  router.replace('/updated');
  resumeFirst();
  assert.equal(browser.location.pathname, '/updated');
  assert.deepEqual(routes, ['first']);

  router.go('/redirect');
  assert.equal(browser.location.pathname, '/final');
  assert.deepEqual(routes, ['first', 'final']);
});
