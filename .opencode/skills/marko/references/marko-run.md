# Marko Run (@marko/run)

Sources:
https://markojs.com/docs/marko-run/getting-started,
https://markojs.com/docs/marko-run/file-based-routing,
https://markojs.com/docs/marko-run/validation,
https://markojs.com/docs/marko-run/data-loading,
https://markojs.com/docs/marko-run/runtime,
https://markojs.com/docs/marko-run/typescript,
https://markojs.com/docs/marko-run/cli,
https://markojs.com/docs/marko-run/vite-plugin,
https://markojs.com/docs/marko-run/adapters
and the shipped `@marko/run/cheatsheet.md`.

Marko Run is the official application framework for Marko: file-based routing, nested layouts, middleware, streaming SSR, validation, and deployment adapters, powered by Vite with zero config by default.

## Routing files

Routes live under `src/routes/` (configurable `routesDir`). Only `+`-prefixed files are routable; colocated components/tests/stories are ignored.

| File                    | Role                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| `+page.marko`           | Page at this directory path (GET HTML)                                                            |
| `+layout.marko`         | Wraps nested layouts/pages; receives `input.content` and `$global`                                |
| `+handler.*`            | Exports `GET`, `HEAD`, `POST`, `PUT`, `DELETE`, `PATCH`, `OPTIONS`, `QUERY` (or `Run.*` wrappers) |
| `+middleware.*`         | Default export `Run.ALL(...)` / verb helper; runs before handlers                                 |
| `+meta.*`               | Static metadata available as `ctx.meta`; verb keys do shallow per-method overrides                |
| `src/routes/+404.marko` | Root-only 404 page for HTML Accept; wrapped by root layout                                        |
| `src/routes/+500.marko` | Root-only 500 page; receives `input.error`                                                        |

- Layouts act like custom tags; render child with `<${input.content}/>`. Nested layouts compose at build time with no runtime overhead.
- `+handler`/`+middleware`/`+meta` may be JS/TS or non-JSON `+meta` default export.
- Execution order for `/about`: root→leaf middleware, handler, root→leaf layouts, page.
- Paths: static directory name; `_name` pathless (doesn't contribute segment); `$id` dynamic param; `$$rest` catch-all (nothing nests inside; bare `$`/`$$` match without capture).
- Flat routes use `.` as path separator (`projects.$id/+page.marko` == `projects.$id+page.marko`): static/dynamic/pathless rules apply per segment. Comma separates alternatives, `(a,b)` groups, `(home,)` or `(home,_)` makes optional segment. Backticks escape literal `. , + ( ) $ _`.
- A route can be both +page.marko and +handler.js for the same path.

## Handler and middleware contract

`ctx` is the first arg in handlers/middleware; in templates the same context is `$global`. Page `input` is empty (data is on `$global`).

Context properties:

- `route` (path pattern), `request` (WHATWG Request), `method`, `url` (WHATWG URL)
- `params`, `search` (validated/transformed if configured)
- `body` (promise when `json`/`form` validator configured)
- `data` (merged upstream `next(data)` values)
- `meta` (`+meta`), `platform` (adapter), `parent` (for `ctx.fetch` calls)
- `serializedGlobals` (keys sent to browser; `params`/`url` by default)

Context methods:

- `ctx.fetch(resource, init?)` — request through the app router.
- `ctx.render(template, input, init?)` — stream template as `text/html` Response.
- `ctx.redirect(to, status?)` — statuses 301/302/303/307/308 (default 302).
- `ctx.back(fallback?, status?)` — redirect via `Referer` or fallback (default `/`).

Handler behavior:

- Use global `Run.GET`, `Run.POST`, `Run.PUT`, `Run.PATCH`, `Run.DELETE`, `Run.HEAD`, `Run.OPTIONS`, `Run.QUERY`, and `Run.ALL` (middleware); no import needed. Verb wrappers skip other methods.
- `Run.ALL(...)` in middleware runs all methods; verb-specific middleware is skipped for others.
- Return a `Response` to send as-is; return `undefined` (or don't return `next()`'s result) to automatically call `next()`; `next(data)` renders the page for GET/POST/QUERY, 200 for HEAD, 204 when no page.
- No `HEAD` export → HEAD served by GET without body.
- `POST` calling `next()` renders the page; redirect on success (PRG) and use `next()` for error re-renders/ephemeral results.
- Options-only middleware (`Run.ALL({ search: schema })`) validates a subtree with no behavior; options merge root→leaf with last validator winning and object options shallow-merged.
- Middleware example:

```js
export default Run.ALL(async (ctx, next) => {
  const requestName = `${ctx.request.method} ${ctx.url.href}`;
  try {
    return await next();
  } finally {
    console.log(requestName);
  }
});
```

## Validation

Verb helpers accept validation options:

```ts
export const GET = Run.GET(
  {
    params(value) {
      return { id: Number(value.id) };
    },
    search: InvoiceFilters, // Standard Schema (synchronous)
  },
  (ctx, next) => next({ invoices: loadInvoices(ctx.params.id, ctx.search) }),
);
```

- `params` and `search` on any verb; request bodies via `json` or `form` on POST/PUT/PATCH/QUERY.
- Validators may be a function (return value replaces input) or synchronous Standard Schema (Zod, Valibot, ArkType, etc.).
- Validators are lazy; first property access runs and caches. A Standard Schema yields `[value, issues]`; function yields return value directly. Check issues once and pass narrowed data downstream.
- Request body config:
  - `json`: `{ validator?, maxBytes=1MiB }`.
  - `form`: `{ validator?, maxBytes=maxFiles*maxFileBytes, maxParts=1000, maxFiles=20, maxFileBytes=1MiB, onFile? }`. Handles urlencoded/multipart; repeated fields arrays.
  - Without validator, `ctx.body` resolves to raw parsed body. `ctx.body` is a promise (not a function); awaiting triggers parsing/validation. Bypassing with `ctx.request.json()`/`formData()` skips validation/limits. Malformed → 400, oversized → 413, unknown content type → 415.
- Plain function validator may reject by throwing a `Response`.
- Return responses with `Response.json(obj, { status })`; it sets content-type JSON.

## Data loading and streaming

- Pass data to pages/layouts with `next(data)`: shallowly merged into `ctx.data`, templates access `$global.data`.
- Pass promises unawaited so SSR streams:

```ts
export const GET = Run.GET((ctx, next) => next({ user: loadUser(ctx.params.id) }));
```

```marko
<await|user|=$global.data.user><h1>${user.name}</h1></await>
```

- Never `await` before `next` in a GET (blocks streaming/TTFB); keep independent data as separate promises.
- Handler returning own `Response` never renders page, so that verb is excluded from template context types.
- Forms: success → redirect (PRG) so refresh doesn't resubmit; validation errors → `return next({ issues })` re-render POST response. Avoid using POST-rendered page as normal shareable URL.

## Typed URLs

`Run.href(path, { params?, search?, hash? })` builds URLs checked against generated route types (requires tsconfig at project root):

```marko
<a href=Run.href("/projects/$projectId/members", {
  params: { projectId: 42 },
  search: { sort: "name" },
  hash: "top",
})>Members</a>
```

- **Always use `Run.href(...)` for internal links and route URLs** in templates, handlers, and components: `href`, `action`, redirect/location targets, and link props. Never hardcode internal route paths. External URLs and static asset links (such as `<link rel="icon">` or font preloads) are not app routes.
- Params required for dynamic segments; catch-all params accept arrays (joined with `/`).
- All values and hash are URI-encoded.
- Client builds rewrite statically analyzable `Run.href(...)` at compile time (mostly zero runtime cost).

## TypeScript

- Global `Run` namespace: verb helpers, `Run.href`, and `Run.Context`/`Run.Platform` types.
- Generated `.marko-run/routes.d.ts` is written on dev/build when tsconfig exists; tsconfig `include` must contain `".marko-run/*"` (currently in this repo's `tsconfig.json`).
- Extend app-wide context/platform via module augmentation:

```ts
declare module "@marko/run" {
  interface Context {
    db: Database;
  }
  interface Platform {
    custom: string;
  }
}
```

Prefer route-specific data via `next` rather than adding route-only fields to `Context`.

## CLI and Vite plugin

- `marko-run` / `marko-run dev` (default) starts dev watch server; `marko-run build` builds; `marko-run preview` builds+serves.
- Common options `-c/--config`, `-e/--env`; dev `-p/--port`; build `-o/--output`; preview `-f/--file`.
- Vite plugin imported from `@marko/run/vite`; registers `@marko/vite`.
- Options: `routesDir` (default `src/routes`), `adapter` (auto-discovered by package name from `package.json`: first `@marko/run-adapter*` or `*marko-run-adapter*`, default built-in Node adapter; `null` disables discovery), `trailingSlashes` (`RedirectWithout` default, `RedirectWith`, `RewriteWithout`, `RewriteWith`, `Ignore`).
- Adapters: Node (`@marko/run-adapter-node`, middleware variants), Static (`@marko/run-adapter-static`, `urls` extra entry points), Netlify, custom adapters.
- Embedding: import `* as router from "@marko/run/router"`; `router.fetch(request, platform)`, `router.match(method, pathname)`, `router.invoke(route, request, platform)`.

## Project-specific notes (wm-gallery)

- `vite.config.ts` registers `marko({ adapter: staticAdapter() })` from `@marko/run/vite`.
- Scripts: `pnpm run dev` (`marko-run`), `build`, `preview`, `start`.
- Design system component work must also follow `docs/design-system.md` (recipes, stories, tests).
