<h1 align="center">passage</h1>
<p align="center"><strong>A browser router for view transitions</strong></p>
<p align="center">
  <a href="#how-it-works">Navigation flow</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#reference">API reference</a> ·
  <a href="#migration">Migration</a> ·
  <a href="examples/index.html">Example</a>
</p>

Passage coordinates what happens when the URL changes. It splits the path into
segments and passes them to a chain of controllers. Each controller calls
`next()` when it is ready to hand off, for example after loading data or
finishing an animation.

## How it works

```mermaid
flowchart TD
    init["Start · init() or redirect()"] --> replace["Replace the current entry"]
    click["Internal link or go()"] --> push["Add a history entry"]
    back["Back or forward"] --> read["Read the current URL"]
    replace --> route["/gallery/portraits?sort=date#photos<br/>→ [gallery, portraits]"]
    push --> route
    read --> route
    route --> prepare["1 · Prepare the view"]
    prepare -->|"next()"| show["2 · Show the view"]
    show -->|"next()"| title["3 · Update the title"]

    classDef trigger fill:#123344,color:#f1fbff,stroke:#39a6b0,stroke-width:2px
    classDef history fill:#e7f6f7,color:#103a40,stroke:#35929b
    classDef routeCard fill:#443368,color:#ffffff,stroke:#ac91e0,stroke-width:2px
    classDef controller fill:#fff0d6,color:#512e11,stroke:#c8873b
    class init,click,back trigger
    class replace,push,read history
    class route routeCard
    class prepare,show,title controller
```

The query string `?sort=date` and fragment `#photos` stay in the URL. The
controllers receive the path segments `["gallery", "portraits"]` and can read
the query string and fragment through `window.location.search` and
`window.location.hash`.

## Quick start

Install the module directly from GitHub.

```sh
npm install git+https://github.com/r03eRt/passage.git
```

Add `<main></main>` to your page and run the code below once the element exists.
To navigate, call `router.go()` or use a link such as
`<a href="/gallery/portraits">Portraits</a>`.

```js
import Passage from "passage";

const main = document.querySelector("main");
const router = new Passage({
  titleBase: "My gallery",
  titleSeparator: "·",
  controllers: [prepareView, showView, updateTitle]
});

async function prepareView(_segments, next) {
  const fade = main.animate([{ opacity: 1 }, { opacity: 0.3 }], { duration: 150 });
  await fade.finished;
  next();
}

function showView(segments, next) {
  main.textContent = segments.filter(Boolean).join(" / ") || "Home";
  next();
}

function updateTitle() {
  router.title(main.textContent);
}

router.init();
// router.go("/gallery/portraits?sort=date#photos");
```

Each controller advances the chain by calling its own `next()`, including
after an asynchronous operation. Only the first call takes effect. A pending
continuation expires when another route starts or the instance is destroyed.

If you serve the project directly over HTTP, use a `<script type="module">` and
import `Passage` from `./src/passage.js`, adjusting the path relative to your
HTML file. To try it from a clone, run `python3 -m http.server 8000` from the
repository root and open [the local example](http://localhost:8000/examples/index.html).

## Reference

### Methods

| Method | When to use it |
| --- | --- |
| `init(path?)` | Start the router with the current URL or a supplied path. Replaces the current history entry. |
| `go(path)` | Navigate to a path, add a history entry, and run the controllers. |
| `redirect(path)` | Navigate to a path, replace the current entry, and run the controllers. |
| `replace(path)` | Update only the URL of the current history entry. |
| `title(text)` | Set the document title using the prefix, separator, and text. |
| `destroy()` | Remove event listeners and cancel pending continuations. |

### Options

| Option | Default | Effect |
| --- | --- | --- |
| `controllers` | Required | A function or array of functions that receive `(segments, next)`. At the root, `segments` is `[""]`. |
| `base` | `""` | Application base path. With `base: "/app"`, `go("/gallery")` navigates to `/app/gallery` and passes `["gallery"]` to the controllers. |
| `clicks` | `true` | Intercept primary clicks on same-origin links within the base path. Set to `false` to let the browser handle all clicks. |
| `context` | `window` | The value of `this` in controllers declared with `function`. |
| `allowNavigation` | `true` | Set `router.allowNavigation` to `false` to pause navigation handled by the instance. |
| `titleBase` | `""` | Document title prefix. |
| `titleSeparator` | `""` | Text between the prefix and the view title. |

External links, downloads, links with a `target`, and in-page anchor links
keep their default browser behavior. Passage uses the History API. To support
opening or reloading an internal route directly, configure your server to
serve the application entry page for those paths.

## Migration

To switch an existing application that uses a chain of `(segments, next)`
controllers, change the router import to `import Passage from "passage"` and
instantiate `new Passage(options)`. Keep the controller functions and their
order, and call `init()` when the initial view is ready to render.

Check the initial URL, internal links, and browser back and forward in your
application. Use `redirect()` to replace the current entry and render its
route, or `replace()` to update the URL while keeping the current view.
The package entry point is an ES module for modern browsers and bundlers.

## Development

```sh
npm test
```

The tests use Node.js 22 or later.

## License

Copyright © 2026 Roberto Morgado Luengo. All rights reserved.
See [LICENSE](LICENSE).
