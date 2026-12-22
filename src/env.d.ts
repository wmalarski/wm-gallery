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
    }
  }
}

declare module "@marko/run-adapter-cloudflare" {
  interface CloudflareEnv extends Cloudflare.Env {}
}

export {};
