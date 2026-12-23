import { getDevPreviewRole } from "./dev-preview";
import { verifyAccessJwt } from "./jwks";
import type { AuthEnv, Viewer } from "./types";
import { viewerFromEmail } from "./viewer";

export const ACCESS_JWT_HEADER = "Cf-Access-Jwt-Assertion";

/**
 * Resolves an Access-authenticated (or local dev preview) viewer.
 *
 * `dev:admin` selects the dev admin viewer via `VITE_DEV_PREVIEW_ROLE`; its
 * email is `DEV_AUTH_EMAIL` or falls back to `ADMIN_EMAIL`. The override is
 * ignored when `ENVIRONMENT === "production"`.
 */
export async function resolveAccessViewer(
  request: Request,
  env: AuthEnv,
  options: { now?: number; fetchImpl?: typeof fetch } = {},
): Promise<Viewer | null> {
  const token = request.headers.get(ACCESS_JWT_HEADER);
  if (token) {
    const claims = await verifyAccessJwt(token, {
      teamDomain: env.ACCESS_TEAM_DOMAIN,
      aud: env.ACCESS_AUD,
      now: options.now,
      fetchImpl: options.fetchImpl,
    });
    if (!claims) {
      return null;
    }
    return viewerFromEmail(claims.email, env.ADMIN_EMAIL);
  }

  if (getDevPreviewRole(env.ENVIRONMENT) === "admin") {
    const devEmail = env.DEV_AUTH_EMAIL?.trim() || env.ADMIN_EMAIL?.trim();
    if (devEmail) {
      return { email: devEmail, role: "admin" };
    }
  }

  return null;
}
