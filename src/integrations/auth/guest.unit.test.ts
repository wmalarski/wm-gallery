import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import {
  createClearedGuestSessionCookie,
  createGuestSessionCookie,
  GUEST_COOKIE_NAME,
  resolveGuestViewer,
  verifyGuestToken,
} from "./guest";

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const NOW_SECONDS = Math.floor(NOW / 1000);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("guest session cookie", () => {
  it("creates a signed HttpOnly/Secure/SameSite cookie and resolves the guest", async () => {
    const cookie = await createGuestSessionCookie(
      { jti: "abcdefghijklmnop", iat: NOW_SECONDS, exp: NOW_SECONDS + 3600 },
      "session-secret",
      NOW,
    );
    expect(cookie).toContain(`${GUEST_COOKIE_NAME}=`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=3600");

    const value = cookie.split(";")[0].slice(`${GUEST_COOKIE_NAME}=`.length);
    const request = new Request("https://gallery.example.com/guest", {
      headers: { cookie: `other=1; ${GUEST_COOKIE_NAME}=${value}` },
    });
    await expect(
      resolveGuestViewer(request, { SESSION_SECRET: "session-secret" }, { now: NOW }),
    ).resolves.toEqual({ role: "guest", jti: "abcdefghijklmnop" });

    await expect(
      resolveGuestViewer(request, { SESSION_SECRET: "wrong-secret" }, { now: NOW }),
    ).resolves.toBeNull();
    await expect(
      resolveGuestViewer(
        request,
        { SESSION_SECRET: "session-secret" },
        {
          now: NOW + 3_600_000,
        },
      ),
    ).resolves.toBeNull();
  });

  it("clears the guest cookie with an expired HttpOnly/Secure/SameSite value", () => {
    const cookie = createClearedGuestSessionCookie();
    expect(cookie).toContain(`${GUEST_COOKIE_NAME}=;`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=0");
    expect(cookie).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  });

  it("uses DEV_GUEST_JTI only for the guest preview role in explicit local development", async () => {
    const request = new Request("https://gallery.example.com/guest");
    const devEnv = {
      SESSION_SECRET: "session-secret",
      ENVIRONMENT: "development",
      DEV_PREVIEW: "1",
      DEV_GUEST_JTI: "dev-guest-preview",
    };

    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "guest");
    await expect(resolveGuestViewer(request, devEnv, { now: NOW })).resolves.toEqual({
      role: "guest",
      jti: "dev-guest-preview",
    });

    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "admin");
    await expect(resolveGuestViewer(request, devEnv, { now: NOW })).resolves.toBeNull();

    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "");
    await expect(resolveGuestViewer(request, devEnv, { now: NOW })).resolves.toBeNull();

    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "guest");
    for (const blockedEnv of [
      { ...devEnv, ENVIRONMENT: "production" },
      { ...devEnv, ENVIRONMENT: "staging" },
      { ...devEnv, ENVIRONMENT: undefined },
      { ...devEnv, DEV_PREVIEW: undefined },
      { ...devEnv, DEV_PREVIEW: "0" },
    ]) {
      await expect(resolveGuestViewer(request, blockedEnv, { now: NOW })).resolves.toBeNull();
    }
    await expect(
      resolveGuestViewer(request, { ...devEnv, DEV_GUEST_JTI: "  " }, { now: NOW }),
    ).resolves.toBeNull();

    const cookie = await createGuestSessionCookie(
      { jti: "cookie-jti-abcdefgh", iat: NOW_SECONDS, exp: NOW_SECONDS + 3600 },
      "session-secret",
      NOW,
    );
    const value = cookie.split(";")[0].slice(`${GUEST_COOKIE_NAME}=`.length);
    const cookieRequest = new Request("https://gallery.example.com/guest", {
      headers: { cookie: `${GUEST_COOKIE_NAME}=${value}` },
    });
    vi.stubEnv("VITE_DEV_PREVIEW_ROLE", "");
    await expect(resolveGuestViewer(cookieRequest, devEnv, { now: NOW })).resolves.toEqual({
      role: "guest",
      jti: "cookie-jti-abcdefgh",
    });
  });

  it("rejects tampered guest tokens and malformed payloads", async () => {
    await expect(verifyGuestToken("a.b", "session-secret", NOW)).resolves.toBeNull();

    const cookie = await createGuestSessionCookie(
      { jti: "abcdefghijklmnop", iat: NOW_SECONDS, exp: NOW_SECONDS + 3600 },
      "session-secret",
      NOW,
    );
    const value = cookie.split(";")[0].slice(`${GUEST_COOKIE_NAME}=`.length);
    const parts = value.split(".");
    const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -1)}A`;
    await expect(verifyGuestToken(tampered, "session-secret", NOW)).resolves.toBeNull();
  });
});
