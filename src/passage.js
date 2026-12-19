import { linkDestination } from './browser-links.js';
import { runControllers } from './controller-chain.js';
import { normalizePath, readRoute, resolveRoute } from './routes.js';

export default class Passage {
  #window;
  #activeChain;
  #disposed = false;

  constructor({
    controllers,
    base = '',
    clicks = true,
    context,
    titleBase = '',
    titleSeparator = '',
    allowNavigation = true
  } = {}, browser = globalThis.window) {
    const chain = Array.isArray(controllers) ? [...controllers] : [controllers];
    if (!chain.length || chain.some(controller => typeof controller !== 'function')) {
      throw new TypeError('Passage requires one or more controllers.');
    }
    if (!browser?.document || !browser?.history) {
      throw new TypeError('Passage requires a browser window.');
    }

    this.#window = browser;
    this.base = normalizePath(base);
    this.controllers = chain;
    this.context = context === undefined ? browser : context;
    this.allowNavigation = allowNavigation;
    this.titleBase = titleBase;
    this.titleSeparator = titleSeparator;

    browser.addEventListener('popstate', this.#onPopState);
    if (clicks) browser.document.addEventListener('click', this.#onClick);
  }

  init(path = this.#window.location.href) {
    this.redirect(path);
  }

  go(path) {
    this.#transition(path, { append: true, run: true });
  }

  redirect(path) {
    this.#transition(path, { append: false, run: true });
  }

  replace(path) {
    this.#transition(path, { append: false, run: false });
  }

  title(text = '') {
    if (this.#disposed || typeof text !== 'string') return;
    const parts = [this.titleBase, this.titleSeparator, text];
    this.#window.document.title = parts.filter(Boolean).join(' ');
  }

  destroy() {
    this.#disposed = true;
    this.#activeChain?.abort();
    this.#window.removeEventListener('popstate', this.#onPopState);
    this.#window.document.removeEventListener('click', this.#onClick);
  }

  get #canNavigate() {
    return !this.#disposed && this.allowNavigation !== false;
  }

  #transition(path, { append, run }) {
    if (!this.#canNavigate) return;
    const { history, location } = this.#window;
    const { url, route } = resolveRoute(path, location, normalizePath(this.base));

    if (append) {
      history.pushState(null, '', url.href);
    } else {
      history.replaceState(history.state, '', url.href);
    }
    if (run) this.#startChain(route);
  }

  #startChain(route) {
    this.#activeChain?.abort();
    const chain = new AbortController();
    this.#activeChain = chain;

    const segments = route.slice(1).split('/');
    runControllers(
      this.controllers,
      (controller, next) => controller.call(this.context, segments, next),
      chain.signal
    );
  }

  #onPopState = () => {
    if (!this.#canNavigate) return;
    const route = readRoute(this.#window.location, normalizePath(this.base));
    if (route !== null) this.#startChain(route);
  };

  #onClick = event => {
    const destination = linkDestination(event, this.#window);
    if (!destination || readRoute(destination, normalizePath(this.base)) === null) return;
    event.preventDefault();
    this.go(destination.href);
  };
}
