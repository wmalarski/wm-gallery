---
name: Marko Development
description: Build, edit, and debug Marko 6 (Tags API) apps and Marko Run projects. Covers .marko syntax, components, reactivity, events, forms, styling, async/streaming, lazy loading, TypeScript, file-based routing, handlers, middleware, validation, data loading, and the agent-focused cheat sheets and diagnostics. Use for any Marko template, component, route, or Marko tooling question.
---

# Marko Development

This skill collects the Marko 6 development guidance this repo needs. The primary sources are the official Marko documentation starting at https://markojs.com/docs/introduction/getting-started and the agent-oriented references shipped inside the installed packages.

## Start here

1. **Read the shipped cheat sheets before writing Marko code.**
   - `node_modules/marko/cheatsheet.md` — Marko 6 Tags API syntax, state/reactivity, control flow, async, components, client effects, TypeScript, and a "DON'T" table of React/Vue/Marko 5 habits.
   - `node_modules/@marko/run/cheatsheet.md` — Marko Run routing files, `ctx`/`$global`, handler and middleware contracts, validation, layouts, and typed links.
   - Resolve them dynamically when needed: `require.resolve("marko/cheatsheet.md")` and `require.resolve("@marko/run/cheatsheet.md")`.
2. **Read the project's conventions.** For component/design-system work in this repo, read `docs/design-system.md` and follow the existing `src/tags/design-system/ds-*` patterns (recipe, stories, tests, fixtures).
3. **Use this skill's references for deeper topics** (paths relative to this skill directory):
   - `references/language-and-components.md` — language rules, attributes, content, slots/attribute tags, tag variables/params, custom tag discovery, compatibility.
   - `references/reactivity-and-core-tags.md` — `<let>`, `<const>`, control flow, `<show>`, `<for>`, `<script>`, `<style>`, `<lifecycle>`, `<try>`/`<await>`, and other core tags.
   - `references/styling-client-lazy.md` — styling, native tag enhancements, events/forms, client effects, lazy loading.
   - `references/marko-run.md` — Marko Run routing, handlers, middleware, validation, data loading, runtime/context, typed URLs, CLI, adapters.
   - `references/typescript.md` — typing `Input`, Marko namespace types, attribute tags, `$global`, route types, `mtc`.
   - `references/agent-support.md` — agent guidance discovered in the installed packages and project setup.
   - `references/docs-index.md` — map of official documentation pages and URLs.
4. **Consult the live docs for anything not covered here:** https://markojs.com/docs/introduction/getting-started (raw docs source: https://github.com/marko-js/website/tree/main/docs).

## Marko in one screen

- Marko 6 is a **superset of HTML** using the **Tags API** (not JSX, not Marko 4/5 class components). The filename is the tag name: `src/tags/my-card/index.marko` is auto-discovered as `<my-card>`.
- **Marko is compiled:** reactivity is analyzed at compile time. Templates compile separately for server and browser; prefer declarative state/derived values over effects.
- **Attributes take raw JS expressions, not JSX braces/quotes:** `<div class=input.class data-n=1 + 1>`. A closing `>` hugging a value can end the tag; space or parenthesize comparisons: `disabled=count >= 8`, `hidden=(a > b)`.
- **State:** `<let/count=0>` then assign directly in handlers (`count++`). **Derived values:** `<const/double=count * 2>`. Never mutate arrays/objects in place; reassign (`items = items.concat(x)`, `items = items.toSpliced(i, 1)`).
- **Events:** `onClick() { ... }` or `onClick(e, element) { ... }`; method shorthand, optional `async`. Event delegation means use the second `element` argument, not `event.currentTarget`.
- **Inputs are uncontrolled by default.** Add a `*Change` handler or use the bind shorthand: `<input value:=text>`, `<input type="number" value:parseFloat:=count>`, `<input type="checkbox" checked:=done>`, `<select value:=picked>`. Cast number inputs (`+value`/`parseFloat`) in the change handler.
- **Pure text:** `${expr}` escapes; `$!{html}` inserts raw HTML (never user input). `false`/`null`/`undefined`/`""`/`NaN` render nothing.
- **Module scope:** use `static` (`static const LIMIT = 10`, `static function fmt() {}`, `static type Row = {}`); use `server`/`client` to restrict statements to one platform.
- **Internal links:** always use `Run.href(...)` for internal links and route URLs (for example `<a href=Run.href("/admin")>`, `<form action=Run.href("/admin/api/images")>`, `Run.href("/invite/$token", { params: { token } })`). Never hardcode internal route paths in `href`, `action`, redirect locations, or link props; `<link>` asset URLs and external URLs are not routes.
- **Conditionals/loops:** `<if=cond>…</if><else>…</else>`, `<show=open>…</show>` (keeps hidden content mounted), `<for|item, i| of=list by="id">…</for>`. Parenthesize comparisons in if: `<if=(a > b)>`.
- **Async:** wrap `<await>` in `<try>` for `@placeholder`/`@catch`; pass promises down instead of fetching while rendering: route handler `next({ user: getUser() })` → page `<await|user|=$global.data.user>`.
- **Components:** attributes arrive on `input`; body content is `input.content` (rendered with `<${input.content}/>`); named slots are attribute tags (`<@header>`) typed with `Marko.AttrTag`; child exposes values with `<return=value>` or body parameters.
- **Client effects are rare:** `<script>` is a reactive browser effect, not an HTML script tag; `<style>` is bundled/scoped/dynamic CSS; use `<lifecycle>` for imperative widget mount/update/destroy; `<html-script>`/`<html-style>` are literal HTML tags.
- **TypeScript:** `export interface Input { ... }` types `input`. `tsc` skips `.marko` files; use Marko's type checker (`mtc` / `@marko/type-check`) for real template checks.

## Hydration and client-JS boundaries

- Keep read-only views **static/server-only**: no `<let>`, event handlers, callbacks, or state closures in shared display templates. Marko prunes static template code from client bundles, but state or closures pull the template and its imports into hydration.
- Split display from interactivity: put a static gallery/card template in one tag and have the interactive wrapper own state, callbacks, and dialogs. Share the static card via an attribute-tag slot (for example `admin-image-card` composes `image-card` with `@actions`) instead of duplicating markup or adding admin props to the guest template.
- On a route or layout reachable by both guest and admin viewers (such as `/`), admin-only interactive tags are still statically imported into the route client entry even if the guest branch never renders them. Import them with `with { load: "render" }` so the lazy chunk is only fetched when that tag actually renders; declare the same trigger at every import site (or use a facade tag).
- Do not assume a server-only `$global` conditional removes the module from the route bundle; verify it. After changes, inspect the dev guest HTML hydration data (no gallery state/closures/admin effects) and the production build route preloads/source maps (`dist/client/assets/*.js.map`) or run `vp run analyze` to confirm admin chunks are not preloaded for guests.

## Component decomposition: prefer single-purpose tags

- Default to **small, single-purpose tags**. A tag should own one cohesive feature or UI responsibility (for example: display image details, or preview an image with effect controls), not several independent features stacked into one template.
- Before adding a block of state, controls, effects, or browser behavior to an existing tag, ask whether it is a distinct responsibility. If so, extract a dedicated feature tag (for example `src/tags/images/image-effects/index.marko`) and compose it from the parent rather than intertwining it into the parent's state and markup.
- A self-contained feature tag should own its own state, derived values, markup, controls, browser effects/URL sync, and its `index.browser.test.ts`. The parent should pass data and callbacks down and stay focused on layout/coordination (e.g. `admin-image-details` composes `<image-effects>` instead of owning transform parsing, SVG filters, sliders, and URL syncing).
- Feature tags belong under the matching `src/tags/<domain>/` group. Compose existing `ds-*` design-system tags inside them; do not duplicate daisyUI styles or invent new design-system components unnecessarily.
- Avoid monolithic tags that mix unrelated sections (metadata, dialogs, editing controls, preview transforms) or accumulate many independent `<let>` state clusters. Split by feature responsibility as soon as a second independent concern appears.
- Keep pure calculations in `src/utils/` and test them with unit tests; keep stateful UI and browser behavior in the single-purpose tag and test it with a browser test.
- When adding, removing, or renaming tags under `src/tags/`, keep `src/styles/global.css` in sync: update the `@source` globs and prune/add the daisyUI modules in `@plugin "daisyui" { include: ... }` based on what production templates and recipes actually use. Removing `ds-join`/`ds-pagination`, for example, should also remove the now-unused `join` module. See `docs/design-system.md#keeping-global-styles-in-sync`.

## Agentic support (set up in this repo)

The July 2026 Marko newsletter "Agent Guidance" section describes support aimed at coding agents:

- **Compiler diagnostics** suggest the correct Marko form for common React/Vue/Marko 5 habits and report all errors together in one compile.
- **Cheat sheets ship in packages:** `marko/cheatsheet.md` and `@marko/run/cheatsheet.md`. `@marko/vite` 6.2.1+ resolves `marko/cheatsheet.md`, appends `Fix guide: READ ... before writing a fix.` to compile errors, and prints Marko warnings once per source version.
- **`@marko/run`** appends route-file fix-guide pointers to compiler errors and route diagnostics; its generated `.marko-run/routes.d.ts` header tells agents to read `@marko/run/cheatsheet.md`.
- **Coding-agent detection** uses env markers: `AI_AGENT` (OpenCode sets `AI_AGENT=opencode`), `CLAUDECODE`, `CLAUDE_CODE`, `CURSOR_AGENT`, `GEMINI_CLI`, `CODEX_SANDBOX`, `CODEX_THREAD_ID`. Force with `MARKO_AGENT_FIX_GUIDE=1`, disable with `MARKO_AGENT_FIX_GUIDE=0`.
- **Version status in this repo:** `marko@6.5.8`, `@marko/run@0.11.21`, `@marko/vite@6.2.1`. The `@marko/vite` bump to 6.2.1 was required to activate the Vite compile-error fix guide and warning output.
- See `references/agent-support.md` for the exact paths, behavior, and verification commands.

## Validation for this repo

- `vp check` — formatting, linting, and configured checks.
- `vp test` — unit tests (Vitest).
- `vp run knip` — unused files, exports, and dependencies (`knip.jsonc`).
- `vp run check:unused-tags` — local Marko tags unreachable from app templates (`scripts/check-unused-tags.mjs`).
- `pnpm run build` / `pnpm run build-storybook` — verify production and Storybook builds compile.
- `mtc` (via `@marko/type-check`, not currently installed as a dependency) checks `.marko` types when template type checking is needed; plain `tsc` silently ignores `.marko` files.
- During agent runs, fix-guide hints on compiler errors are expected; read the referenced `cheatsheet.md` before proposing a fix.

## Critical safety/behavior rules

- Never interpolate untrusted content into `$!{...}`, `<html-script>`, `<html-style>`, or dynamic tag names.
- `$global` is server-only unless a key is listed in `$global.serializedGlobals` (or `ctx.serializedGlobals` under Marko Run); never serialize secrets.
- `.marko` interpolation `$signal` only exists in the browser; it throws in server-rendered attribute values, `<const>`, or interpolations.
- Use `<if>` when content should not render at all; use `<show>` to keep state/form values/nodes mounted while toggling.
- Prefer `by=` on `<for>` (not `key=`) to preserve state across reordering.
- Always use `Run.href(...)` for internal links and route URLs; never hardcode internal route paths in `href`, `action`, redirect locations, or link props.
