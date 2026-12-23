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
      /** Email shown for dev:admin (defaults to ADMIN_EMAIL); ignored in production. */
      DEV_AUTH_EMAIL?: string;
      /** Session id used by dev:guest; ignored in production. */
      DEV_GUEST_JTI?: string;
    }
  }
}

interface ImportMetaEnv {
  /** Selected by the dev:admin / dev:guest scripts; ignored in production. */
  readonly VITE_DEV_PREVIEW_ROLE?: string;
}

declare module "@marko/run-adapter-cloudflare" {
  interface CloudflareEnv extends Cloudflare.Env {}
}

export {};
