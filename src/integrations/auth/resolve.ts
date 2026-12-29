import { resolveAccessViewer } from "./access";
import { resolveGuestViewer } from "./guest";
import type { AuthEnv, AuthUser } from "./types";
import { ANON_USER } from "./viewer";

export interface ResolveAuthOptions {
  now?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Resolves the request identity into one of the three application roles:
 *
 * 1. `admin` — verified Cloudflare Access JWT for `ADMIN_EMAIL` (or the local
 *    `dev:admin` preview override).
 * 2. `guest` — valid HMAC-signed `wm_guest` invitation cookie (or the local
 *    `dev:guest` preview override). Does not require Cloudflare Access.
 * 3. `anon` — fallback when neither identity is present or valid.
 */
export async function resolveAuthUser(
  request: Request,
  env: AuthEnv,
  options: ResolveAuthOptions = {},
): Promise<AuthUser> {
  const adminViewer = await resolveAccessViewer(request, env, options);
  if (adminViewer) {
    return adminViewer;
  }

  const guestViewer = await resolveGuestViewer(request, env, { now: options.now });
  if (guestViewer) {
    return guestViewer;
  }

  return ANON_USER;
}
