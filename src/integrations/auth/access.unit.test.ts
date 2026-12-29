import { base64url } from "jose";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { buildAccessLogoutUrl, resolveAccessViewer } from "./access";
import { clearAccessCertsCache, verifyAccessJwt } from "./jwks";
import type { AuthEnv } from "./types";

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const NOW_SECONDS = Math.floor(NOW / 1000);

function base64Url(bytes: ArrayBuffer | Uint8Array): string {
  return base64url.encode(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
}

async function createAccessKeyPair() {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  const publicJwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
  return {
    privateKey: keyPair.privateKey,
    publicJwk: { ...publicJwk, kid: "test-key", alg: "RS256", use: "sig" },
  };
}

async function signJwt(
  privateKey: CryptoKey,
  claims: Record<string, unknown>,
  header: Record<string, unknown> = {},
): Promise<string> {
  const encodedHeader = base64url.encode(
    JSON.stringify({
      alg: "RS256",
      typ: "JWT",
      kid: "test-key",
      ...header,
    }),
  );
  const encodedPayload = base64url.encode(JSON.stringify(claims));
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    privateKey,
    new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`),
  );
  return `${encodedHeader}.${encodedPayload}.${base64Url(signature)}`;
}

function createEnv(overrides: Partial<AuthEnv> = {}): AuthEnv {
  return {
    ADMIN_EMAIL: "admin@example.com",
    ACCESS_TEAM_DOMAIN: "team.cloudflareaccess.com",
    ACCESS_AUD: "aud-tag",
    INVITE_SECRET: "invite-secret",
    SESSION_SECRET: "session-secret",
    ENVIRONMENT: "production",
    ...overrides,
  };
}

function accessRequest(token?: string): Request {
  const headers = new Headers();
  if (token) {
    headers.set("Cf-Access-Jwt-Assertion", token);
  }
  return new Request("https://gallery.example.com/", { headers });
}

function certFetch(publicJwk: JsonWebKey) {
  return vi.fn<typeof fetch>(async () => Response.json({ keys: [publicJwk] }));
}

afterEach(() => {
  clearAccessCertsCache();
  vi.unstubAllEnvs();
});

describe("buildAccessLogoutUrl", () => {
  it("builds the team logout URL from a hostname or URL", () => {
    expect(buildAccessLogoutUrl("team.cloudflareaccess.com")).toBe(
      "https://team.cloudflareaccess.com/cdn-cgi/access/logout",
    );
    expect(buildAccessLogoutUrl("https://team.cloudflareaccess.com/")).toBe(
      "https://team.cloudflareaccess.com/cdn-cgi/access/logout",
    );
  });

  it("rejects missing, malformed, and non-HTTPS team domains", () => {
    expect(buildAccessLogoutUrl(undefined)).toBeNull();
    expect(buildAccessLogoutUrl("  ")).toBeNull();
    expect(buildAccessLogoutUrl("http://team.cloudflareaccess.com")).toBeNull();
    expect(buildAccessLogoutUrl("not a url")).toBeNull();
  });
});

describe("Access JWT verification", () => {
  it("verifies a valid JWT and resolves only the admin role", async () => {
    const { privateKey, publicJwk } = await createAccessKeyPair();
    const token = await signJwt(privateKey, {
      iss: "https://team.cloudflareaccess.com",
      aud: ["aud-tag"],
      exp: NOW_SECONDS + 300,
      iat: NOW_SECONDS - 10,
      email: "admin@example.com",
    });
    const fetchImpl = certFetch(publicJwk);

    const claims = await verifyAccessJwt(token, {
      teamDomain: "team.cloudflareaccess.com",
      aud: "aud-tag",
      now: NOW,
      fetchImpl,
    });
    expect(claims).toEqual({ email: "admin@example.com" });

    const admin = await resolveAccessViewer(accessRequest(token), createEnv(), {
      now: NOW,
      fetchImpl,
    });
    expect(admin).toEqual({ email: "admin@example.com", role: "admin" });

    const memberToken = await signJwt(privateKey, {
      iss: "https://team.cloudflareaccess.com",
      aud: "aud-tag",
      exp: NOW_SECONDS + 300,
      email: "member@example.com",
    });
    const nonAdmin = await resolveAccessViewer(accessRequest(memberToken), createEnv(), {
      now: NOW,
      fetchImpl,
    });
    expect(nonAdmin).toBeNull();
    // JWKS response is cached per isolate/domain.
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("rejects bad signatures, claims, and missing email", async () => {
    const { privateKey, publicJwk } = await createAccessKeyPair();
    const baseClaims = {
      iss: "https://team.cloudflareaccess.com",
      aud: "aud-tag",
      exp: NOW_SECONDS + 300,
      email: "member@example.com",
    };
    const fetchImpl = certFetch(publicJwk);
    const options = {
      teamDomain: "https://team.cloudflareaccess.com/",
      aud: "aud-tag",
      now: NOW,
      fetchImpl,
    };

    const wrongAud = await signJwt(privateKey, {
      ...baseClaims,
      aud: "other-aud",
    });
    await expect(verifyAccessJwt(wrongAud, options)).resolves.toBeNull();

    const wrongIss = await signJwt(privateKey, {
      ...baseClaims,
      iss: "https://evil.cloudflareaccess.com",
    });
    await expect(verifyAccessJwt(wrongIss, options)).resolves.toBeNull();

    const expired = await signJwt(privateKey, {
      ...baseClaims,
      exp: NOW_SECONDS,
    });
    await expect(verifyAccessJwt(expired, options)).resolves.toBeNull();

    const noEmail = await signJwt(privateKey, {
      iss: baseClaims.iss,
      aud: baseClaims.aud,
      exp: baseClaims.exp,
    });
    await expect(verifyAccessJwt(noEmail, options)).resolves.toBeNull();

    const valid = await signJwt(privateKey, baseClaims);
    const parts = valid.split(".");
    const tampered = `${parts[0]}.${base64url.encode(JSON.stringify({ ...baseClaims, email: "admin@example.com" }))}.${parts[2]}`;
    await expect(verifyAccessJwt(tampered, options)).resolves.toBeNull();

    const wrongAlg = await signJwt(privateKey, baseClaims, { alg: "HS256" });
    await expect(verifyAccessJwt(wrongAlg, options)).resolves.toBeNull();

    const wrongKid = await signJwt(privateKey, baseClaims, { kid: "other" });
    await expect(verifyAccessJwt(wrongKid, options)).resolves.toBeNull();

    const malformed = await verifyAccessJwt("not.a.jwt", options);
    expect(malformed).toBeNull();
  });

  it("fails closed when certs cannot be fetched", async () => {
    const { privateKey } = await createAccessKeyPair();
    const token = await signJwt(privateKey, {
      iss: "https://team.cloudflareaccess.com",
      aud: "aud-tag",
      exp: NOW_SECONDS + 300,
      email: "member@example.com",
    });
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response("nope", { status: 500 }));
    await expect(
      verifyAccessJwt(token, {
        teamDomain: "team.cloudflareaccess.com",
        aud: "aud-tag",
        now: NOW,
        fetchImpl,
      }),
    ).resolves.toBeNull();
  });
});

describe("dev auth override", () => {
  it("uses DEV_AUTH_EMAIL only for the admin preview role in explicit local development", async () => {
    const env = createEnv({
      ENVIRONMENT: "development",
      DEV_PREVIEW: "1",
      DEV_AUTH_EMAIL: "admin@example.com",
    });

    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "admin");
    await expect(resolveAccessViewer(accessRequest(), env)).resolves.toEqual({
      email: "admin@example.com",
      role: "admin",
    });
    await expect(
      resolveAccessViewer(accessRequest(), { ...env, DEV_AUTH_EMAIL: "preview@example.com" }),
    ).resolves.toEqual({ email: "preview@example.com", role: "admin" });
    await expect(
      resolveAccessViewer(accessRequest(), { ...env, DEV_AUTH_EMAIL: "  " }),
    ).resolves.toEqual({ email: "admin@example.com", role: "admin" });

    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "guest");
    await expect(resolveAccessViewer(accessRequest(), env)).resolves.toBeNull();

    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "");
    await expect(resolveAccessViewer(accessRequest(), env)).resolves.toBeNull();

    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "admin");
    for (const nonDevEnv of [
      createEnv({
        ENVIRONMENT: "production",
        DEV_PREVIEW: "1",
        DEV_AUTH_EMAIL: "admin@example.com",
      }),
      createEnv({ ENVIRONMENT: "staging", DEV_PREVIEW: "1", DEV_AUTH_EMAIL: "admin@example.com" }),
      createEnv({
        ENVIRONMENT: undefined,
        DEV_PREVIEW: "1",
        DEV_AUTH_EMAIL: "admin@example.com",
      }),
      createEnv({ ENVIRONMENT: "development", DEV_AUTH_EMAIL: "admin@example.com" }),
      createEnv({
        ENVIRONMENT: "development",
        DEV_PREVIEW: "0",
        DEV_AUTH_EMAIL: "admin@example.com",
      }),
      createEnv({
        ENVIRONMENT: "development",
        DEV_PREVIEW: "true",
        DEV_AUTH_EMAIL: "admin@example.com",
      }),
    ]) {
      await expect(resolveAccessViewer(accessRequest(), nonDevEnv)).resolves.toBeNull();
    }

    const invalidToken = await resolveAccessViewer(accessRequest("invalid.token.value"), env);
    expect(invalidToken).toBeNull();
  });
});
