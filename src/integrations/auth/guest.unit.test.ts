import { describe, expect, it } from "vite-plus/test";
import {
  createGuestSessionCookie,
  GUEST_COOKIE_NAME,
  resolveGuestViewer,
  verifyGuestToken,
} from "./guest";

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const NOW_SECONDS = Math.floor(NOW / 1000);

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
