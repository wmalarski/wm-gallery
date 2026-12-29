<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Imports

Import `defineConfig` from `vite-plus` in `vite.config.ts`. Import test APIs from `vite-plus/test`, for example `import { describe, expect, it } from 'vite-plus/test'`, not from `vitest`. A single `vite-plus` install provides them.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check`, `vp test`, `vp run check:marko`, `vp run knip`, `vp run check:unused-tags`, and `vp run check:unused-messages` to format, lint, type check (including Marko templates), test, and check for unused files, exports, dependencies, local Marko tags, and i18n messages.
- [ ] Never finish a task while any validation command reports an error. Re-run the full checklist after your final edit and resolve all type errors before responding.
- [ ] `vp check`/`tsc` skip `.marko` files; `vp run check:marko` is required to catch template TypeScript errors. If a check fails because a generated file appears to be missing, regenerate it or re-run the check and verify it passes rather than skipping it.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] Keep `knip.jsonc` green by removing unused code or dependencies rather than adding ignores; document any necessary exception in the config.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Marko development

This is a Marko 6 (Tags API) + Marko Run project. Use the project skill at
`.opencode/skills/marko/SKILL.md` (OpenCode skill ID `marko`) for collected
Marko guidance, references, and links to the official docs:
https://markojs.com/docs/introduction/getting-started.

- Read the agent cheat sheets shipped with the installed packages before
  editing templates or routes:
  - `node_modules/marko/cheatsheet.md`
  - `node_modules/@marko/run/cheatsheet.md`
- Marko compiler and route errors append
  `Fix guide: READ .../cheatsheet.md before writing a fix.` when a coding agent
  is detected (`AI_AGENT`, e.g. `opencode`, plus Claude/Cursor/Gemini/Codex
  markers). Override with `MARKO_AGENT_FIX_GUIDE=1` or `0`.
- `tsc` skips `.marko` files; use `mtc` from `@marko/type-check` for template
  type checking (e.g. `pnpm dlx --package=@marko/type-check@3.4.2 mtc`).
- Marko Run routes live in `src/routes/` using `+page.marko`, `+layout.marko`,
  `+handler.*`, `+middleware.*`, and `+meta.*`; generated route types live in
  `.marko-run/routes.d.ts`.
- Component/design-system conventions: `docs/design-system.md`.
- Before creating a component or styling a raw HTML control, first check the
  existing design system components in `src/tags/design-system/ds-*` and compose them (for
  example use `<ds-select>` instead of styling a raw `<select>`). Only build a
  custom element when the design system lacks the needed component.
- Built integrations live under `src/integrations/<name>/` (auth, gallery,
  invites, router, paraglide). Place future third-party integrations and
  generated integration output there too.
- Error-response conventions: `docs/architecture.md#error-responses` (read
  before adding or changing responses in route handlers or middleware).
- i18n: messages live in `messages/en.json` via Paraglide; use the project
  skill `.opencode/skills/i18n/SKILL.md` before changing copy or locale setup.
- Bundle-size budgets live in `.size-limit.json`; after `pnpm run build`, run
  `pnpm run check:bundle-size` to catch client or Worker size regressions.
- Bundle analysis: run `pnpm run analyze`, then read
  `dist/bundle-report/summary.md` (normalized package/module sizes and shared
  client/Worker modules) plus `client.md`/`worker.md` for per-chunk detail.
  Interactive treemaps are in `client.html`/`worker.html`; raw data is in
  `client.json`/`worker.json`. Reports cover JS modules only; CSS/fonts are
  covered by `.size-limit.json`. Use `summary.md` to identify the largest
  packages/modules and propose concrete optimizations.
- Hydration/client-JS boundaries: keep read-only views server-only by default
  (no `<let>`, event handlers, callbacks, or closures in shared display
  templates). Split stateful behavior into a separate wrapper tag and share the
  static presentation (for example `image-gallery` vs `admin-image-gallery`
  wrapping `admin-image-card` over `image-card`). Role-conditional or
  admin-only interactive tags on a route also reachable by guests (such as `/`
  for both roles) should be imported with `with { load: "render" }` so the
  guest route does not preload their chunks; use the same `load` trigger at
  every import site. Verify by checking guest hydration data in the dev HTML
  and client chunks/source maps in a production build.

## Local UI preview (agents and humans)

Guarded pages can be previewed locally without Cloudflare Access or invite
redemption. Run the dev server with the role you need:

- `vp run dev:admin` — admin viewer (`/`, `/admin`, `/admin/api/*` work;
  `/guest*` returns 401).
- `vp run dev:guest` — guest viewer (`/`, `/guest`, `/guest/api/*` work;
  `/admin*` returns 401).
- `vp run dev` — no dev identity (guarded routes return 401).

Setup and workflow:

1. Ensure `.dev.vars` exists (`cp .dev.vars.example .dev.vars` if missing) with
   `ENVIRONMENT=development`, `DEV_PREVIEW=1`, `DEV_AUTH_EMAIL` (optional display
   email for admin, defaults to `ADMIN_EMAIL` in local development only),
   `DEV_GUEST_JTI` (guest session id), `INVITE_SECRET`, and `SESSION_SECRET`.
2. Run one of the role commands above; the app serves at
   `http://localhost:3000` (or the URL printed by the dev server, or pass
   `-- --port <port>`) using workerd with local R2 state in `.wrangler/state`.
3. The role is passed via `VITE_DEV_PREVIEW_ROLE` by `scripts/dev.mjs`, but
   overrides require all of: a development build, `ENVIRONMENT === "development"`,
   and `DEV_PREVIEW === "1"` as a Worker var. Missing or mistyped values fail
   closed, and production builds compile the dev identity path out. Never set
   these in production configuration or commit `.dev.vars`.
4. Agents: start the role command as a background process, use the browser
   tools, Playwright, or `curl` against the printed URL to inspect and
   screenshot pages, then stop the server when done. Use `dev:admin` for admin
   UI, `dev:guest` for guest UI, and `dev` for unauthenticated/denied states.

## Cloudflare development

This repo deploys a Marko Run app to Cloudflare Workers with Wrangler, R2, and
Cloudflare Access. Project-local Cloudflare skills are vendored from
https://github.com/cloudflare/skills (Apache-2.0, see
`.opencode/skills/LICENSE-cloudflare`) under `.opencode/skills/`:

- `cloudflare` — product discovery plus Workers/R2/static-assets/bindings/observability references.
- `wrangler` — Wrangler CLI, `wrangler.jsonc`, deploy, secrets, and R2 management. Use Wrangler while this project stays on `wrangler.jsonc`; only migrate to `cf` with user approval.
- `cloudflare-app-bootstrap` — bindings, secrets, and local data setup.
- `workers-development` — local workerd debugging and Local Explorer.
- `workers-best-practices` — production Worker configuration and runtime guidance.
- `cloudflare-one` — Cloudflare Access policies, public path overrides, and service tokens.

Cloudflare skill guidance: read the matching `SKILL.md` before changing
Cloudflare config or Worker code, and retrieve current docs/installed schema
rather than relying on memory.
