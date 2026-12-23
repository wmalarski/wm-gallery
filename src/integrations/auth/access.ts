import { verifyAccessJwt } from "./jwks";
import type { AuthEnv, Viewer } from "./types";
import { viewerFromEmail } from "./viewer";

export const ACCESS_JWT_HEADER = "Cf-Access-Jwt-Assertion";

/**
 * Resolves an Access-authenticated (or local dev override) viewer.
 *
 * In non-production environments `DEV_AUTH_EMAIL` provides an identity when no
 * Access JWT is present. It is ignored when `ENVIRONMENT === "production"`.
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

  if (env.ENVIRONMENT !== "production") {
    const devEmail = env.DEV_AUTH_EMAIL?.trim();
    if (devEmail) {
      return viewerFromEmail(devEmail, env.ADMIN_EMAIL);
    }
  }

  return null;
}
