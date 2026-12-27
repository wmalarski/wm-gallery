import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";
import * as v from "valibot";

const JWKS_CACHE_MAX_AGE_MS = 60 * 60 * 1000;
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
const PROTOCOL_PATTERN = /^https?:\/\//i;
const TRAILING_SLASHES_PATTERN = /\/+$/g;
const INVALID_HOST_PATTERN = /[\s/?#]/;

/** Clears the in-isolate Access JWKS cache (used by tests). */
export function clearAccessCertsCache(): void {
  jwksCache.clear();
}

function normalizeTeamDomain(teamDomain: string): string {
  return teamDomain.trim().replace(PROTOCOL_PATTERN, "").replaceAll(TRAILING_SLASHES_PATTERN, "");
}

function getAccessJwks(
  host: string,
  fetchImpl?: typeof fetch,
): ReturnType<typeof createRemoteJWKSet> {
  let jwks = jwksCache.get(host);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`https://${host}/cdn-cgi/access/certs`), {
      cacheMaxAge: JWKS_CACHE_MAX_AGE_MS,
      ...(fetchImpl ? { [customFetch]: fetchImpl } : null),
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
  if (!host || INVALID_HOST_PATTERN.test(host) || !expectedAud) {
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

    const accessClaimsSchema = v.object({
      email: v.pipe(v.string(), v.trim(), v.minLength(1)),
      iat: v.optional(v.pipe(v.number(), v.finite(), v.maxValue(nowSeconds + 60))),
      nbf: v.optional(v.pipe(v.number(), v.finite(), v.maxValue(nowSeconds + 60))),
    });
    const parsed = v.safeParse(accessClaimsSchema, payload);
    if (!parsed.success) {
      return null;
    }

    return { email: parsed.output.email };
  } catch {
    return null;
  }
}
