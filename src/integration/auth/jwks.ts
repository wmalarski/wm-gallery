import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";

const JWKS_CACHE_MAX_AGE_MS = 60 * 60 * 1000;
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/** Clears the in-isolate Access JWKS cache (used by tests). */
export function clearAccessCertsCache(): void {
  jwksCache.clear();
}

function normalizeTeamDomain(teamDomain: string): string {
  return teamDomain
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/g, "");
}

function getAccessJwks(
  host: string,
  fetchImpl?: typeof fetch,
): ReturnType<typeof createRemoteJWKSet> {
  let jwks = jwksCache.get(host);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`https://${host}/cdn-cgi/access/certs`), {
      cacheMaxAge: JWKS_CACHE_MAX_AGE_MS,
      ...(fetchImpl ? { [customFetch]: fetchImpl } : {}),
    });
    jwksCache.set(host, jwks);
  }
  return jwks;
}

export interface VerifyAccessJwtOptions {
  teamDomain: string;
  aud: string;
  now?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Verifies a Cloudflare Access application JWT (`Cf-Access-Jwt-Assertion`):
 * RS256 signature against the team's JWKS endpoint, plus `iss`, `aud`, `exp`,
 * `nbf`, `iat`, and a non-empty `email` claim.
 */
export async function verifyAccessJwt(
  token: string,
  options: VerifyAccessJwtOptions,
): Promise<{ email: string } | null> {
  const host = normalizeTeamDomain(options.teamDomain);
  const expectedAud = options.aud;
  if (!host || /[\s/?#]/.test(host) || !expectedAud) {
    return null;
  }

  const nowMs = options.now ?? Date.now();
  const nowSeconds = Math.floor(nowMs / 1000);

  try {
    const { payload } = await jwtVerify(token, getAccessJwks(host, options.fetchImpl), {
      algorithms: ["RS256"],
      issuer: `https://${host}`,
      audience: expectedAud,
      currentDate: new Date(nowMs),
      requiredClaims: ["exp", "email"],
    });

    if (
      payload.iat !== undefined &&
      (typeof payload.iat !== "number" ||
        !Number.isFinite(payload.iat) ||
        payload.iat > nowSeconds + 60)
    ) {
      return null;
    }
    if (
      payload.nbf !== undefined &&
      (typeof payload.nbf !== "number" ||
        !Number.isFinite(payload.nbf) ||
        payload.nbf > nowSeconds + 60)
    ) {
      return null;
    }

    const email = typeof payload.email === "string" ? payload.email.trim() : "";
    if (!email) {
      return null;
    }

    return { email };
  } catch {
    return null;
  }
}
