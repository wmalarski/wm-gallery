/**
 * Source-owned Cloudflare environment types.
 *
 * Bindings declared in `wrangler.jsonc` are generated into
 * `worker-configuration.d.ts` by `wrangler types` (run `pnpm run
 * generate-types` after changing Wrangler config). Runtime types for the
 * configured compatibility date/flags are generated there too.
 */

declare global {
  namespace Cloudflare {
    interface Env {
      /** Static assets binding supplied by @marko/run-adapter-cloudflare. */
      ASSETS: Fetcher;
      /** HMAC key for one-time guest invite tokens (Wrangler secret / .dev.vars). */
      INVITE_SECRET: string;
      /** HMAC key for the guest session cookie (Wrangler secret / .dev.vars). */
      SESSION_SECRET: string;
      /** Explicit local-dev opt-in (`1`) required for dev preview identities. */
      DEV_PREVIEW?: string;
      /** Email shown for dev:admin (defaults to ADMIN_EMAIL in development only). */
      DEV_AUTH_EMAIL?: string;
      /** Session id used by dev:guest; ignored outside local development. */
      DEV_GUEST_JTI?: string;
    }
  }
}

interface ImportMetaEnv {
  /**
   * Selected by the dev:admin / dev:guest scripts; only honored in development
   * builds with ENVIRONMENT=development and DEV_PREVIEW=1.
   */
  readonly VITE_DEV_PREVIEW_ROLE?: string;
}

declare module "@marko/run-adapter-cloudflare" {
  interface CloudflareEnv extends Cloudflare.Env {}
}

export {};
