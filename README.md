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

Start the dev server with the role you want to preview:

```
pnpm run dev          # no dev identity: guarded routes return 401
pnpm run dev:admin    # admin viewer: /, /admin, /admin/api/* work
pnpm run dev:guest    # guest viewer: /, /guest/api/* work
```

The equivalent `vp run dev`, `vp run dev:admin`, and `vp run dev:guest`
commands work too. The app serves at `http://localhost:3000` (or the URL
printed by the dev server; pass `-- --port <port>` to change it). Preview roles
only work in a development build when `ENVIRONMENT=development` and
`DEV_PREVIEW=1`; production builds compile the dev identity path out. Never set
these flags in production configuration. Without a dev role, the real guest flow
still works: create an invite via `POST /admin/api/invites`, open
`/invite/<token>`, and submit the confirmation form.

Production uses Cloudflare Access in front of the custom domain. Configure
`ADMIN_EMAIL`, `ACCESS_TEAM_DOMAIN`, and `ACCESS_AUD` in `wrangler.jsonc`, set
the `INVITE_SECRET` and `SESSION_SECRET` secrets with `wrangler secret put`,
and add public path overrides for `/invite/*` and `/guest/*` to the Access
application.

## Build and deploy

```
pnpm run build            # outputs dist/ssr (Worker) and dist/client (assets)
pnpm run preview          # build + serve the Worker locally with wrangler dev
pnpm run deploy           # deploy with wrangler
```

`pnpm run build` also writes a redirected Wrangler configuration so
`wrangler deploy` picks up the built Worker automatically.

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
