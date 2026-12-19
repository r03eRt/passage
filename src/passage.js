function normalizePath(path) {
  return '/' + path.replace(/^\/+|\/+$/g, '');
}

export default class Passage {
  #window;
  #dispatchId = 0;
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
      throw new TypeError('Passage requiere uno o más controladores.');
    }
    if (!browser?.document || !browser?.history) {
      throw new TypeError('Passage requiere una ventana de navegador.');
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
    this.#navigate(path, 'pushState', true);
  }

  redirect(path) {
    this.#navigate(path, 'replaceState', true);
  }

  replace(path) {
    this.#navigate(path, 'replaceState', false);
  }

  title(text = '') {
    if (!this.#disposed && typeof text === 'string') {
      this.#window.document.title = [this.titleBase, this.titleSeparator, text]
        .filter(Boolean)
        .join(' ');
    }
  }

  destroy() {
    this.#disposed = true;
    this.#dispatchId++;
    this.#window.removeEventListener('popstate', this.#onPopState);
    this.#window.document.removeEventListener('click', this.#onClick);
  }

  #canNavigate() {
    return !this.#disposed && this.allowNavigation !== false;
  }

  #relativePath(pathname) {
    const base = normalizePath(this.base);
    if (base === '/') return pathname;
    if (pathname === base) return '/';
    if (pathname.startsWith(base + '/')) return pathname.slice(base.length);
    return null;
  }

  #navigate(path, historyMethod, dispatch) {
    if (!this.#canNavigate()) return;
    if (typeof path !== 'string') throw new TypeError('La ruta debe ser una cadena.');

    const { history, location } = this.#window;
    const input = path.trim();
    const isAbsolute = /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(input);
    const url = new URL(isAbsolute ? input : '/' + input, location.origin);
    if (url.origin !== location.origin || url.protocol !== location.protocol) {
      throw new TypeError('La ruta debe pertenecer al mismo origen.');
    }

    const pathname = normalizePath(url.pathname);
    const relative = this.#relativePath(pathname) ?? pathname;
    const base = normalizePath(this.base);
    url.pathname = base === '/' ? relative : base + (relative === '/' ? '' : relative);

    const state = historyMethod === 'replaceState' ? history.state : null;
    history[historyMethod](state, '', url.href);
    if (dispatch) this.#dispatch(relative);
  }

  #dispatch(path) {
    const id = ++this.#dispatchId;
    const segments = path.slice(1).split('/');
    const controllers = [...this.controllers];

    const run = index => {
      if (id !== this.#dispatchId || index === controllers.length) return;
      let advanced = false;
      controllers[index].call(this.context, segments, () => {
        if (advanced) return;
        advanced = true;
        run(index + 1);
      });
    };

    run(0);
  }

  #onPopState = () => {
    if (!this.#canNavigate()) return;
    const relative = this.#relativePath(normalizePath(this.#window.location.pathname));
    if (relative !== null) this.#dispatch(relative);
  };

  #onClick = event => {
    if (event.defaultPrevented || event.button !== 0 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const { document, location } = this.#window;
    const anchor = event.target?.closest?.('a[href]');
    if (!anchor || anchor.hasAttribute('download') || anchor.hasAttribute('target') ||
        anchor.relList?.contains('external') || document.querySelector('base[target]')) return;

    const href = anchor.getAttribute('href');
    if (href.trim().startsWith('#')) return;
    let url;
    try {
      url = new URL(href, document.baseURI);
    } catch {
      return;
    }
    if (url.origin !== location.origin || url.protocol !== location.protocol) return;
    if (url.hash && url.pathname === location.pathname && url.search === location.search) return;
    if (this.#relativePath(normalizePath(url.pathname)) === null) return;

    event.preventDefault();
    this.go(url.href);
  };
}
