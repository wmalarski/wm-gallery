# Application architecture

## Summary

`wm-gallery` is a single Marko Run application deployed as one Cloudflare Worker.
The Worker renders the gallery and admin UI, serves images from two private R2
buckets, and enforces authorization. Cloudflare Access handles the persistent
admin identity; temporary guests receive admin-generated one-time, time-limited
links handled by the Worker.

```
Browser
  │  HTTPS (workers.dev hostname)
  ▼
Cloudflare Access (Zero Trust)
  │  identity for admin
  │  public path overrides for /assets/*, /invite/*, /guest and /guest/*
  ▼
Cloudflare Worker (Marko Run + @marko/run-adapter-cloudflare)
  ├── SSR pages, JSON API, media streaming
  ├── R2 bindings: PUBLIC_BUCKET and ADMIN_BUCKET (private, no public URLs)
  └── R2 internal prefix _internal/invites/ for one-time link consumption
```

Static assets from the Marko/Vite build are served by Cloudflare Workers Static
Assets through the `ASSETS` binding supplied by the Cloudflare adapter.

## 1. Deployment

### Runtime and adapter

- Replace `@marko/run-adapter-static` with
  `@marko/run-adapter-cloudflare` and add `wrangler` as a dev dependency.
- The adapter wraps `@cloudflare/vite-plugin`, so:
  - `marko-run dev` runs the app in `workerd` with local versions of R2 bindings.
  - `marko-run preview` runs the built Worker with `wrangler dev`.
  - `marko-run build` emits the Worker in `dist/ssr/` and static assets in
    `dist/client/`; a bare `wrangler deploy` uses the emitted configuration.
- Deploy on the free `workers.dev` hostname (`"workers_dev": true`) with a
  hostname-based Cloudflare Access application in front of it. Disable preview
  URLs (`"preview_urls": false`) so the Worker cannot be reached around Access.
  A later move to a custom domain only requires adding the zone, replacing the
  workers.dev hostname with a custom-domain route, and recreating the Access
  application for the new hostname.

### Cloudflare configuration (`wrangler.jsonc`)

Two buckets are used:

```jsonc
{
  "name": "wm-gallery",
  "compatibility_date": "2026-12-22",
  "compatibility_flags": ["nodejs_compat"],
  "workers_dev": true,
  "preview_urls": false,
  "secrets": { "required": ["INVITE_SECRET", "SESSION_SECRET"] },
  "r2_buckets": [
    { "binding": "PUBLIC_BUCKET", "bucket_name": "wm-gallery-public" },
    { "binding": "ADMIN_BUCKET", "bucket_name": "wm-gallery-admin" },
  ],
  "images": { "binding": "IMAGES" },
  "vars": {
    "ADMIN_EMAIL": "you@example.com",
    "ACCESS_TEAM_DOMAIN": "your-team.cloudflareaccess.com",
    "ACCESS_AUD": "<Access application AUD tag>",
    "ENVIRONMENT": "production",
    // Keep empty in production; `secrets.required` otherwise filters these
    // local `.dev.vars` overrides out during local development.
    "DEV_PREVIEW": "",
    "DEV_AUTH_EMAIL": "",
    "DEV_GUEST_JTI": "",
  },
  "observability": { "enabled": true },
}
```

The production deployment uses the free `workers.dev` hostname behind a
hostname-based Access application; there is no custom-domain route or zone
requirement. `ADMIN_EMAIL` should match the Access admin email, and
`ACCESS_TEAM_DOMAIN`/`ACCESS_AUD` come from that Access application.

Secrets are declared in `secrets.required` and set with `wrangler secret put`
or `wrangler deploy --secrets-file`:

- `INVITE_SECRET` — HMAC key for one-time guest link tokens.
- `SESSION_SECRET` — HMAC key for the guest session cookie.

### TypeScript types

Types are generated with Wrangler from `wrangler.jsonc`:

```sh
pnpm run generate-types   # wrangler types
```

This writes `worker-configuration.d.ts` containing `Cloudflare.Env` bindings
and Workers runtime globals matching the compatibility date/flags. The file is
committed and ignored by formatters/linters; run `wrangler types --check` in CI
to detect stale types.

Source-owned types live in `src/env.d.ts`: it adds the adapter-supplied
`ASSETS` binding to `Cloudflare.Env` and bridges the generated env into the
Marko Run Cloudflare adapter:

```ts
declare global {
  namespace Cloudflare {
    interface Env {
      ASSETS: Fetcher;
    }
  }
}

declare module "@marko/run-adapter-cloudflare" {
  interface CloudflareEnv extends Cloudflare.Env {}
}
```

Route handlers read fully typed bindings from `ctx.platform.env` (for example
`ctx.platform.env.PUBLIC_BUCKET` is `R2Bucket`). `tsconfig.json` includes
`./worker-configuration.d.ts` in `compilerOptions.types`.

### Delivery pipeline

1. `vp check`, `vp test`, `vp run check:marko`, `vp run knip`, `vp run check:unused-tags`, `vp run check:unused-messages`, `pnpm run build`, `pnpm run check:bundle-size`
2. `wrangler deploy` (or Cloudflare Workers Builds / GitHub Actions with a
   scoped API token)
3. Separate staging and production Wrangler environments if needed.

For size investigation, `pnpm run analyze` writes interactive HTML treemaps,
Markdown summaries, and raw JSON to `dist/bundle-report/` for the client and
Worker JS bundles. `summary.md` is the agent-friendly overview; see
[README.md](../README.md#build-and-deploy) for details.

## 2. Authentication and authorization

### Roles

Every request is resolved into one of three roles by
`resolveAuthUser(request, env)` (`src/integrations/auth/resolve.ts`):

1. `admin` — verified Cloudflare Access JWT whose email equals `ADMIN_EMAIL`
   (plus the local `dev:admin` preview override). Requires Cloudflare Access.
2. `guest` — valid HMAC-signed `wm_guest` invitation cookie (plus the local
   `dev:guest` preview override). Requires only the invite; no Cloudflare
   Access session.
3. `anon` — no valid Access identity and no valid guest cookie.

| Role    | How identity is established                                 | Allowed access                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `anon`  | No valid Access session or guest cookie                     | Invite confirmation/acceptance pages (`/invite/*`) only. Cannot read any images or gallery APIs; any other page/API returns an error page/JSON error. Accepting an invite sets the signed guest cookie and promotes the visitor to `guest`.                                                                                                                                                                                        |
| `guest` | Valid one-time invite link → signed guest cookie            | Read-only guest gallery at `/guest` and its GET APIs (`/guest/api/images`, `/guest/api/media/*`) for the public collection only. Cannot upload, update, or remove images, cannot generate invites, and cannot access `/`, `/admin`, or `/admin/*`.                                                                                                                                                                                 |
| `admin` | Email equals `ADMIN_EMAIL` env var; authenticated by Access | Admin management/preview of the guest (public) collection at `/`, the admin collection at `/admin`, and all `/admin/*` APIs: upload, update, and remove images in both collections, stream media for both collections, and generate guest invite links (`/admin/invites`, `POST /admin/api/invites`). The Worker also lets an admin viewer preview `/guest` when an admin identity is resolved (for example in local `dev:admin`). |

Route-to-role policy is enforced in each route group's middleware and re-checked
inside handlers as defense in depth:

| Route group               | Allowed roles            | Enforcement                                                                             |
| ------------------------- | ------------------------ | --------------------------------------------------------------------------------------- |
| `/invite`, `/invite/*`    | `anon`, `guest`, `admin` | Signed invite token validation in handlers; invite config guard in middleware           |
| `/guest`, `/guest/*`      | `guest`, `admin`         | `canViewGuestGallery`; GET-only routes for the public collection; nested 403/401 errors |
| `/`, `/admin`, `/admin/*` | `admin`                  | `isAdminViewer`; anonymous gets 401, guests get 403; API paths get JSON errors          |

In production, `/` and `/admin/*` are Access-protected, while `/guest` and
`/invite/*` are public Access path overrides. Because Access does not inject a
JWT on public overrides, the production admin preview of the guest/public
collection is `/` (Access-protected and editable); `/guest` is the guest-facing
read-only view.

### Persistent users: Cloudflare Access

Use a hostname-based Cloudflare Access self-hosted application on the
`workers.dev` hostname with an Allow policy allowing only the admin email. Login uses the built-in One-time
PIN (OTP) identity provider or an IdP. The admin email lives in Cloudflare Zero
Trust, not in the project.

### Temporary guests: admin-generated one-time links

Admin UI creates a link; the guest opens it once and receives a time-limited
session.

**Token creation**

- Admin UI calls `POST /admin/api/invites` with a chosen lifetime (for example
  1 hour, 24 hours, or 7 days).
- Worker generates a random `jti` and signs a payload
  `{ typ: "invite", jti, iat, exp }` with HMAC-SHA256 using `INVITE_SECRET`.
- Link format: `https://wm-gallery.<account-subdomain>.workers.dev/invite/<base64url-payload>.<sig>`.
- The link's `exp` is also the guest session expiry.
- The guest gallery lives under `/guest` (a public Access path), so invite
  redemption never redirects through the Access-protected `/` admin route.

**Redemption (two-step to avoid link-preview consumption)**

Email scanners and chat previews issue GET requests; consuming the token on GET
would burn the link before the guest clicks it.

1. `GET /invite/:token` verifies signature and expiry and renders a small
   confirmation page ("Continue to gallery"). It does **not** consume the token.
2. `POST /invite/:token` verifies again and atomically marks the token used by
   writing an R2 marker:
   - Key: `_internal/invites/<jti>` in `PUBLIC_BUCKET`.
   - `put(key, "", { onlyIf: new Headers({ "If-None-Match": "*" }) })`.
   - R2 conditional writes are atomic; a `null` result means the link was already
     used → return `410 Gone`.
3. On success, set `wm_guest` cookie:
   - Value: HMAC-signed payload `{ typ: "guest", jti, iat, exp }` using
     `SESSION_SECRET`.
   - `HttpOnly; Secure; SameSite=Lax; Path=/`.
4. Redirect to `/guest`.

Markers are tiny and cleaned up by an R2 lifecycle rule on prefix
`_internal/invites/` (for example expire after 30 days). Rotating
`INVITE_SECRET` invalidates all unused links; rotating `SESSION_SECRET`
invalidates all guest sessions.

**Route split with Access**

Because Access blocks everything by default, guest routes must be explicitly
public path overrides in the Access application:

| Path                   | Access               | Worker auth                                                                                    |
| ---------------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| `/`                    | Access-protected     | `role === "admin"` (Access JWT or dev admin preview)                                           |
| `/admin`, `/admin/*`   | Access-protected     | `role === "admin"` (Access JWT + `ADMIN_EMAIL`)                                                |
| `/assets/*`            | Public path override | Static build assets (CSS, JS, fonts)                                                           |
| `/invite`, `/invite/*` | Public path override | signed invite token (allowed for `anon`, `guest`, and `admin`)                                 |
| `/guest`               | Public path override | signed `wm_guest` cookie (`guest`), or `admin` preview if resolved                             |
| `/guest/*`             | Public path override | signed `wm_guest` cookie (`guest`), or `admin` preview if resolved; GET-only public collection |

Guest routes reuse the same gallery components and public-collection service,
with guest-specific URLs under `/guest`:

- `GET /guest` — guest gallery page for the public collection
- `GET /guest/api/images` — load the next public gallery cursor page
- `GET /guest/api/media/*` — stream public image bytes

Because `/guest` and `/guest/*` are public path overrides, Access does not
validate sessions or inject `Cf-Access-Jwt-Assertion` on those requests. The
Worker authenticates them with the signed guest cookie (or an admin viewer if
one is otherwise resolved, such as local `dev:admin` preview); without a valid
identity it renders the guest-expired error page for `/guest` and returns
`guest_session_expired` for the APIs. The guest gallery page at `GET /guest`
reuses the same read-only gallery components with `/guest/api/*` URLs and never
exposes any mutation endpoint. Admin pages on `/` and `/admin` call the
Access-protected `/admin/api/*` routes for both collections, including
`/admin/api/media/public/*`, `/admin/api/images?collection=public`, and
`POST /admin/api/images`. Guest routes never touch `ADMIN_BUCKET` or the admin
collection.

### Worker-side guard

Authentication is scoped to each route group instead of being decided by the
root middleware:

1. The root `+middleware.ts` enforces cross-origin request protection on
   state-changing methods and applies security, cache, and referrer headers to
   every response (including middleware-rendered error pages) with a
   per-response CSP nonce. Paraglide's single `en` locale is resolved
   statically without request middleware.
2. The top-level `/admin/+middleware.ts` covers every `/admin/*` route. It
   resolves the request with `resolveAuthUser`, verifying an Access JWT
   (`Cf-Access-Jwt-Assertion`) against the team's Access certs (`iss`, `aud`,
   `exp`) and matching `ADMIN_EMAIL` — never trusting the email header alone.
   Anonymous users get `401`; guests get `403`. `/admin/api/*` paths receive
   JSON errors while browser pages render the shared error page. Admin handlers
   re-check `viewer.role === "admin"` as defense in depth.
3. `/guest` and `/guest/*` middleware resolves the request and allows only
   `guest` (valid signed `wm_guest` cookie + `exp`) or `admin` preview roles.
   Anonymous/expired sessions get the guest-expired page for `/guest` and the
   JSON `guest_session_expired` response for `/guest/api/*`. No Cloudflare
   Access session is required for guests, and there are no mutation handlers on
   `/guest/*`.
4. `/` middleware is admin-only: anonymous users get `401`, guests get `403`.
   `/` is the admin preview/management view of the guest (public) collection;
   guests use the read-only `/guest` route instead.
5. `/invite/*` middleware requires invite configuration; signed invite tokens
   are validated by the invite handlers themselves. Anonymous visitors can
   access the invite confirmation page and accept the invite, which consumes
   the token, sets `wm_guest`, and promotes them to `guest`.
6. Each authenticated middleware resolves `{ email?, role, jti? }` and attaches
   it to the request context via `next({ viewer })` only after the role policy
   allows the request.

### Logout

Both navbars include a POST-only logout form (protected by the same-origin
CSRF guard). Logout clears the signed `wm_guest` cookie with an expired
`Set-Cookie` header and responds `303`:

- `POST /guest/logout` (guarded by the `/guest` middleware) redirects guests
  to `/guest`, which then shows the guest-expired page.
- `POST /admin/logout` (guarded by the `/admin` middleware) redirects admins
  to the Cloudflare Access team logout endpoint
  (`https://<ACCESS_TEAM_DOMAIN>/cdn-cgi/access/logout`), ending the Access
  session. In local `dev:admin` preview, where there is no Access JWT, it
  redirects to `/`; dev preview identities themselves are not cookie-backed,
  so they remain active until the dev server is restarted with another role.

### CSRF / cross-origin request protection

All state-changing methods (`POST`, `PUT`, `PATCH`, `DELETE`, and any other
method outside `GET`, `HEAD`, `OPTIONS`, `TRACE`) are checked in the root
middleware before authentication and handlers run:

- Fetch Metadata (`Sec-Fetch-Site`) is required to be `same-origin` when
  present; `cross-site`, `same-site`, and `none` are rejected.
- When `Origin` is present, it must match the request URL's origin; `null`,
  malformed, and mismatched origins are rejected.
- When `Origin` is absent but `Referer` is present, its origin must match the
  request URL.
- Requests carrying none of these browser headers (for example CLI or
  server-to-server clients) are allowed because they do not carry a victim
  browser's ambient credentials.

Rejected API requests (paths with an `api` segment) receive the shared JSON
`403` error `cross_origin_request`; browser routes receive the shared error
page with status `403`. Together with the `SameSite=Lax` guest cookie, this
prevents cross-site form posts and fetches from performing admin writes, invite
consumption, or metadata changes in a victim's browser.

Local development has no Access in front of it, so `scripts/dev.mjs` provides
role-selected dev commands. The selected role is exposed through Vite as
`VITE_DEV_PREVIEW_ROLE`, but all dev identity overrides fail closed unless this
is a development build and the Worker has both `ENVIRONMENT === "development"`
and an explicit `DEV_PREVIEW === "1"` var:

- `vp run dev` (or `pnpm run dev`) — anonymous (`anon`) visitor: `/invite/*`
  works and real invite redemption still works; `/` and `/admin/*` return `401`,
  and `/guest` returns the guest error page.
- `vp run dev:admin` — selects the `admin` dev viewer. Its email is
  `DEV_AUTH_EMAIL` when set, otherwise `ADMIN_EMAIL` only in local development,
  so `/`, `/admin`, `/admin/invites`, `/admin/api/*`, and `/guest` preview can be
  used without an Access JWT.
- `vp run dev:guest` — selects the `guest` dev viewer with `DEV_GUEST_JTI`, so
  `/guest` and `/guest/api/*` can be previewed without redeeming an invite or
  holding a cookie; `/` and `/admin/*` return `403`.

A valid `wm_guest` cookie still takes precedence over `DEV_GUEST_JTI`.

### Error responses

All reusable error-response helpers live in `src/utils/errors/responses.ts`.
Never return hardcoded HTML strings (for example
`new Response("<!doctype html>...", { headers: { "content-type": "text/html" } })`)
from route handlers or middleware. Browser-facing errors must render the shared
Marko template `src/utils/errors/error-page.marko` through the helpers:

- `unauthorizedResponse(ctx)`, `forbiddenResponse(ctx)`, and
  `guestExpiredResponse(ctx)` render a Marko error page for browser routes.
- `jsonUnauthorizedResponse()`, `jsonForbiddenResponse()`, and
  `jsonGuestExpiredResponse()` return the matching JSON errors for API/media
  handlers and middleware.
- `errorPageResponse(ctx, status, title, message)` renders the shared error
  page for any other status, such as `400`/`410` invite errors.
- `badRequest(error, message)` returns a JSON `400` error response for API
  handlers.
- `jsonErrorResponse(status, error, message?)` returns a generic JSON error
  response with `cache-control: no-store`.
- `serverNotConfiguredResponse()` returns the JSON `500`
  `{ error: "server_not_configured" }` response for missing secrets/config.

These helpers use `ctx.render` or `Response.json`, set
`cache-control: no-store`, and keep API/media paths JSON-only. Do not call
`Response.json` directly for errors in route handlers, and do not define
reusable error-response helpers in route files. Route-specific Marko pages
(such as the invite confirmation page) may be used for page content, but error
responses must go through the shared error page helpers.

- Helpers set `cache-control: no-store` and require a Marko Run context with
  `ctx.render`; use the route context directly rather than `new Response(...)`.

## 3. Data: R2 bucket layout

Two private buckets provide physical isolation between the public and admin
collections. All access goes through Worker routes that select the bucket
server-side.

Bindings `PUBLIC_BUCKET` and `ADMIN_BUCKET`:

```
PUBLIC_BUCKET:
  <reverse-timestamp>-<ulid>.jpg|png|webp
  _derivatives/<image-key>/320|640|960|1280.webp
  _internal/invites/<jti>

ADMIN_BUCKET:
  <reverse-timestamp>-<ulid>.jpg|png|webp
  _derivatives/<image-key>/320|640|960|1280.webp
```

Why two buckets:

- Physical isolation: public route code is only given `PUBLIC_BUCKET`; an
  accidental prefix mistake cannot expose admin objects.
- Independent lifecycle rules, CORS, event notifications, and storage usage
  reporting per collection.
- Media/API handlers select a bucket by role/route with no key-prefix parsing.

### Keys, ordering, and metadata

- Key format: `<reverse-timestamp>-<ulid>.<ext>`, where
  `reverse-timestamp = String(9999999999999 - Date.now()).padStart(13, "0")`.
  R2 `list()` is lexicographic ascending, so this yields **newest first**.
- `<ulid>` gives a unique, URL-safe id. `<ext>` is `jpg`, `png`, or `webp` derived from
  the verified MIME type, never from the uploaded filename.
- Metadata lives in R2 `customMetadata`: `title`, `alt`, `width`, `height`,
  `uploadedAt`, and `derivatives` (a JSON array of stored WebP derivative keys
  and widths). `httpMetadata` stores `contentType` and `cacheControl`.
- `list()` passes `include: ["customMetadata", "httpMetadata"]`. Because
  metadata can reduce the number of returned objects, pagination must use
  `truncated` and `cursor`, never `objects.length < limit`.

### Pagination

R2 exposes only forward cursors, so the galleries use cursor-based "Load more"
pagination instead of numbered pages and a total count:

- Page size: 24 (`DEFAULT_PAGE_SIZE`, max 100).
- `listImages(bucket, { cursor, limit })` uses one
  `list({ cursor, limit, include: [...] })` call per page. It loops only when
  metadata inclusion returns fewer objects than requested, and it stops when
  it reaches internal `_` keys (which sort after all digit-prefixed image keys)
  so derivative objects are never scanned just to find the end of the images.
- The initial gallery page renders the first page server-side with its
  `nextCursor`. The "Load more" button fetches the next cursor page from
  `GET /guest/api/images?cursor=<cursor>` (guest public gallery) or
  `GET /admin/api/images?cursor=<cursor>&collection=<public|admin>` (admin
  gallery) and appends the new items. There is no total page count or arbitrary
  page jump.

### Image serving

Public-collection media routes:

- Admin: `GET /admin/api/media/public/*` (Access + admin role)
- Guest: `GET /guest/api/media/*` (guest cookie)

Admin-collection media route:

- Admin: `GET /admin/api/media/admin/*` (Access + admin role)

Handler behavior:

- Authenticate and authorize before reading the object.
- Validate the key matches the generated key pattern (no traversal or arbitrary
  keys).
- Fetch from the appropriate R2 bucket, stream the body directly, return `ETag`,
  `Content-Type`, and `Cache-Control: private, max-age=3600, immutable`.
  Authenticated media uses a short browser lifetime so it does not remain
  cached long after a guest invitation or admin session expires.
- Honor `If-None-Match` for `304`; optionally support `Range`.
- `?w=320|640|960|1280` selects the stored WebP derivative for that width;
  requests without `w` serve the original.
- Grid cards use the derivative `srcset`/`sizes` with `loading="lazy"` and
  `decoding="async"`; the first visible row is `loading="eager"` with
  `fetchpriority="high"`. Detail/fullscreen views serve the original.

## 4. Admin data and upload flow

### Routes

| Route                                | Access                   | Purpose                                                         |
| ------------------------------------ | ------------------------ | --------------------------------------------------------------- |
| `GET /`                              | admin                    | Admin preview/management page for the guest (public) collection |
| `GET /guest`                         | guest (or admin preview) | Read-only guest gallery page for the public collection          |
| `POST /guest/logout`                 | guest (or admin preview) | Clear the `wm_guest` cookie and redirect to `/guest`            |
| `GET /guest/api/images`              | guest (or admin preview) | Load the next public gallery cursor page                        |
| `GET /guest/api/media/*`             | guest (or admin preview) | Stream public image bytes for guest                             |
| `GET /invite/:token`                 | public override          | Invite confirmation page (does not consume)                     |
| `POST /invite/:token`                | public override          | Consume invite, set guest cookie, redirect                      |
| `GET /admin`                         | admin                    | Admin UI: admin collection, upload form                         |
| `GET /admin/invites`                 | admin                    | Invite generator page for one-time guest links                  |
| `POST /admin/logout`                 | admin                    | Clear `wm_guest` and redirect to the Access team logout         |
| `GET /admin/api/images`              | admin                    | Load next cursor page for `collection=public\|admin`            |
| `POST /admin/api/images`             | admin                    | Upload JPEG/PNG/WebP up to 10 MB to selected collection         |
| `PATCH /admin/api/images/:id`        | admin                    | Update image title/alt metadata                                 |
| `DELETE /admin/api/images/:id`       | admin                    | Delete an image                                                 |
| `POST /admin/api/invites`            | admin                    | Generate one-time guest link                                    |
| `GET /admin/api/media/:collection/*` | admin                    | Stream image bytes (collection validated: public/admin)         |

Suggested route files:

```
src/
  env.d.ts
  integrations/
    auth/
      access.ts        # Access admin viewer resolution + dev override
      guest.ts         # guest cookie/token create, verify, resolve
      jwks.ts          # Access JWT/JWKS verification
      resolve.ts       # resolveAuthUser -> anon | guest | admin
      types.ts         # shared auth role/viewer types
      viewer.ts        # role guards + ctx viewer lookup
    invites/
      index.ts         # sign/verify invite tokens, atomic R2 consumption
    gallery/
      index.ts         # R2 list/get/put/delete, cursor pagination
  tags/
    design-system/
      ds-<name>/       # design system components
  utils/
    errors/
      error-page.marko # shared Marko error page template
      responses.ts     # JSON + Marko error response helpers
    security/
      headers.ts       # security/CSP/cache/referrer response headers
    tokens/
      tokens.ts        # shared JWT token helpers (jose)
  routes/
    +middleware.ts          # CSRF protection and security headers
    _gallery/               # pathless group for / (admin preview/manage guest collection)
      +middleware.ts        # admin-only guard (anon 401, guest 403)
      +page.marko           # admin gallery for public collection
      +handler.ts
    invite/
      +middleware.ts        # invite config guard
      $token/+page.marko
      $token/+handler.ts
    guest/
      +middleware.ts        # guest/admin-preview guard for page + GET API
      +page.marko           # read-only guest gallery
      +handler.ts
      +layout.marko
      logout/+handler.ts    # POST guest logout (clear cookie)
      api/
        images/+handler.ts
        media/$$rest/+handler.ts
    admin/
      +middleware.ts        # admin-only guard for all /admin/* (JSON for /admin/api/*)
      _page/+page.marko
      invites/+page.marko   # invite generator
      logout/+handler.ts    # POST admin logout (Access logout)
      api/
        images/+handler.ts
        images/$id/+handler.ts
        invites/+handler.ts
        media/$collection/$$rest/+handler.ts
```

### Upload

- The add-image form on `/` is admin-only and submits to `POST /admin/api/images`
  with the `public` collection, storing in `PUBLIC_BUCKET`. The admin form on
  `/admin` submits to the same route with the `admin` collection. Admin forms
  never post to the guest API routes; guests have no upload, update, delete, or
  invite routes at all.
- Both forms submit multipart `FormData` with file, `title`, `alt`, and target
  collection.
- Validate viewer role, `Content-Length`/file size ≤ 10 MB, MIME type
  `image/jpeg`, `image/png`, or `image/webp`, and file magic bytes (JPEG
  `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, WebP `RIFF` at offset 0 and `WEBP`
  at offset 8).
- Generate the key server-side; ignore the client filename except maybe for
  display metadata.
- Read source dimensions with the Cloudflare Images binding (`env.IMAGES.info`)
  and generate WebP derivatives at 320, 640, 960, and 1280 px (skipping widths
  wider than the source) with `scale-down` fit and quality 80.
- Store each derivative at `_derivatives/<image-key>/<width>.webp` before
  writing the original, and record its key in the original's `derivatives`
  metadata. Deleting an image also deletes its derivative keys.
- `put(key, body, { httpMetadata, customMetadata })` with `contentType`,
  `cacheControl: "private, max-age=3600, immutable"`, and metadata fields.
- Return `303` redirect to `/admin` (or JSON for a JS-enhanced form).
- 10 MB fits comfortably within Worker request/memory limits; no presigned
  uploads are needed.

Admin collection images are never returned by `/admin/api/media/public/*` or
`/guest/api/media/*`; those handlers use only `PUBLIC_BUCKET`. Admin handlers
validate the collection and use `ADMIN_BUCKET` only when the viewer is admin.

## 5. Security checklist

- Access on the production `workers.dev` hostname; preview URLs disabled.
- Validate Access JWT in the Worker, not just the email header.
- Admin check requires a verified Access JWT with exact email match against `ADMIN_EMAIL`.
- Role policy: anonymous visitors can only use `/invite/*`; guests can only use
  read-only GET routes under `/guest` and `/guest/api/*`; all image mutations,
  admin pages, and invite creation require `admin`.
- One-time invite tokens: HMAC verified with constant-time compare, expiry
  checked, consumed atomically via R2 `If-None-Match: *`, consumption is POST
  only.
- Guest cookie: HMAC signed, `HttpOnly; Secure; SameSite=Lax`, expiry checked.
- Logout is POST-only, protected by the same-origin CSRF guard; `/guest/logout`
  expires `wm_guest` and `/admin/logout` expires it and redirects to the
  Access team logout endpoint.
- All state-changing requests are same-origin only, enforced with Fetch
  Metadata and `Origin`/`Referer` validation in the root middleware; cross-origin
  API requests get JSON `403 cross_origin_request`.
- R2 buckets have no public access.
- Validate upload size, MIME type, and magic bytes; generate keys server-side.
- Every Worker response gets `Content-Security-Policy` (per-response nonce for
  inline Marko hydration scripts in production), HSTS,
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` with
  `frame-ancestors 'none'`, `Referrer-Policy: strict-origin`, and a restrictive
  `Permissions-Policy`; middleware-rendered error pages are included.
  (`no-referrer` would make browsers send `Origin: null` on same-origin form
  POSTs, breaking the CSRF guard.)
- Authenticated HTML and admin pages use `Cache-Control: private, no-store`;
  invite paths force `Cache-Control: no-store` on both success and error
  paths. Authenticated media uses `Cache-Control: private, max-age=3600,
  immutable` so it is not served by shared caches and expires from browser
  caches relatively quickly after a session ends.
- Secrets in Wrangler secrets / `.dev.vars`, never in `vars` or source.
- Consider rate limiting on admin write and invite endpoints.

## 6. Implementation phases

1. **Cloudflare foundation:** install Cloudflare adapter + Wrangler, replace
   static adapter, add `wrangler.jsonc`, create both R2 buckets, `CloudflareEnv`
   types, verify `marko-run dev` with local R2 and first deploy.
2. **Access auth:** create Access application and Allow policy (admin only),
   configure public path overrides for `/assets/*`, `/invite/*`, `/guest`, and
   `/guest/*`, implement Access JWT verification, roles, admin guard, dev
   identity override.
3. **One-time guest links:** invite token signing, `/invite/:token` confirmation
   - POST consumption with R2 marker, guest cookie, `/guest/api/*` routes and
     middleware.
4. **Gallery:** R2 list/pagination service, newest-first keys, public media
   streaming, server-rendered gallery pages with numbered page links and
   prev/next controls.
5. **Admin:** admin layout/UI, JPEG/PNG/WebP upload (10 MB max), list/delete,
   invite generator.

## Resolved decisions

1. **Temporary guest UX:** admin-generated one-time link with time-limited guest
   session; consumed atomically via R2 conditional write; no user database.
2. **Bucket layout:** two private R2 buckets — `PUBLIC_BUCKET` and
   `ADMIN_BUCKET`.
3. **Ordering:** newest first via reverse-timestamp + ULID keys.
4. **Uploads:** JPEG, PNG, or WebP only, max 10 MB per file; WebP thumbnails
   are generated on upload with the Cloudflare Images binding and stored in R2
   alongside the original.
