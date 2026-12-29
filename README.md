# wm-gallery

Marko 6 + Marko Run gallery app deployed to Cloudflare Workers with R2 for
image storage. See [docs/architecture.md](docs/architecture.md) for the full
architecture.

## Development

```
pnpm install
pnpm run generate-types   # regenerate worker-configuration.d.ts from wrangler.jsonc
pnpm run dev              # marko-run dev (runs in workerd with local R2 state)
```

Local binding state is stored in `.wrangler/state`. Local secrets/vars for
development live in `.dev.vars` (git-ignored); copy `.dev.vars.example` once:

```
cp .dev.vars.example .dev.vars
```

It sets:

- `ENVIRONMENT=development` and `DEV_PREVIEW=1` so local preview identities are
  enabled. Both are required; any other value (or a production build) disables
  dev identities.
- `DEV_AUTH_EMAIL` — optional display email for `dev:admin` (defaults to
  `ADMIN_EMAIL` in local development only).
- `DEV_GUEST_JTI` — session id used by `dev:guest`.
- `INVITE_SECRET` and `SESSION_SECRET` for guest invite links/cookies.

`wrangler.jsonc` declares empty `DEV_PREVIEW`, `DEV_AUTH_EMAIL`, and
`DEV_GUEST_JTI` vars so Wrangler loads their `.dev.vars` overrides even when
`secrets.required` is configured (Wrangler ignores undeclared `.dev.vars` keys
in that case). Keep those placeholders empty in production.

Start the dev server with the role you want to preview:

```
pnpm run dev          # anon: only /invite/* works; /, /admin, /guest return errors
pnpm run dev:admin    # admin: /, /admin, /admin/invites, /admin/api/*, /guest preview work
pnpm run dev:guest    # guest: /guest and /guest/api/* work; / and /admin return 403
```

The equivalent `vp run dev`, `vp run dev:admin`, and `vp run dev:guest`
commands work too. Logout forms appear in the guest and admin navbars; guest
logout clears the `wm_guest` cookie, and admin logout redirects to the
Cloudflare Access logout endpoint. In local dev preview the selected role is
provided by `VITE_DEV_PREVIEW_ROLE` rather than a cookie/Access session, so
logging out does not remove the preview identity until the dev server is
restarted with another role. Logout forms appear in the guest and admin navbars; guest
logout clears the `wm_guest` cookie, and admin logout redirects to the
Cloudflare Access logout endpoint. In local dev preview the selected role is
provided by `VITE_DEV_PREVIEW_ROLE` rather than a cookie/Access session, so
logging out does not remove the preview identity until the dev server is
restarted with another role. The app serves at `http://localhost:3000` (or the URL
printed by the dev server; pass `-- --port <port>` to change it). Preview roles
only work in a development build when `ENVIRONMENT=development` and
`DEV_PREVIEW=1`; production builds compile the dev identity path out. Never set
enabled values for these flags in production configuration. Without a dev role,
the real guest flow still works: create an invite via `POST /admin/api/invites`, open
`/invite/<token>`, and submit the confirmation form; it redirects to `/guest`.

Production deploys on the free `workers.dev` hostname
(`https://wm-gallery.<account-subdomain>.workers.dev`, currently
`https://wm-gallery.w-malarski.workers.dev`) behind a hostname-based Cloudflare
Access application. Configure `ADMIN_EMAIL`, `ACCESS_TEAM_DOMAIN`, and
`ACCESS_AUD` in `wrangler.jsonc`, set the `INVITE_SECRET` and `SESSION_SECRET`
secrets with `wrangler secret put` (or `wrangler deploy --secrets-file`), and
add public path overrides for `/assets/*`, `/invite/*`, `/guest` (exact), and
`/guest/*` to the Access application so public invite/guest pages can load the
built Tailwind stylesheet, JS, and fonts.

## Build and deploy

```
pnpm run build              # outputs dist/ssr (Worker) and dist/client (assets)
pnpm run check:bundle-size  # verify production bundle budgets (after build)
pnpm run analyze            # build + write bundle visualizations to dist/bundle-report
pnpm run preview            # build + serve the Worker locally with wrangler dev
pnpm run deploy             # deploy with wrangler
```

`pnpm run build` also writes a redirected Wrangler configuration so
`wrangler deploy` picks up the built Worker automatically.

Bundle-size budgets are enforced by `size-limit` from `.size-limit.json`: client
JS, CSS, and fonts are measured with Brotli, and the Worker bundle
(`dist/ssr/index.mjs`) with gzip. Run `pnpm run check:bundle-size` after a
production build; adjust the limits intentionally when a justified size increase
exceeds the current budget.

`pnpm run analyze` runs a production build with `rollup-plugin-visualizer` and
writes reports for both the client and Worker JS bundles to
`dist/bundle-report/`:

- `client.html`, `worker.html` — interactive treemaps to open in a browser.
- `client.md`, `worker.md` — full visualizer reports with hot modules, per-chunk
  slices, and duplicate-module sections.
- `summary.md` — combined overview with actual delivered asset sizes, normalized
  package totals, top modules, and modules shared by client and Worker; useful
  for agents and quick review.
- `client.json`, `worker.json` — raw visualizer data for tooling.

CSS and font totals are not part of the Rollup module reports; check them with
`pnpm run check:bundle-size`.

## Cloudflare types

`wrangler types` generates `worker-configuration.d.ts` with:

- `Cloudflare.Env` bindings from `wrangler.jsonc` (`PUBLIC_BUCKET`,
  `ADMIN_BUCKET`, vars)
- Workers runtime globals matching the configured compatibility date and flags

Run `pnpm run generate-types` after changing `wrangler.jsonc`. The generated
file is committed; `wrangler types --check` can verify it in CI. Source-owned
augmentations (such as the adapter's `ASSETS` binding and the Marko Run
`CloudflareEnv` bridge) live in `src/env.d.ts`.

## Design System

See [docs/design-system.md](docs/design-system.md) for component conventions, recipes, and testing.

## Storybook

Run `pnpm run storybook` to develop design system components in isolation, and
`pnpm run build-storybook` to build the static Storybook. Every design system
component must include a `<name>.stories.ts` story file; see
[docs/design-system.md](docs/design-system.md#stories).

## Adding Pages

Pages map to the directory structure. You can add additional pages by creating files/directories under `src/routes` with `+page.marko` files. Learn more in the [`@marko/run` docs](https://github.com/marko-js/run/#file-based-routing).
