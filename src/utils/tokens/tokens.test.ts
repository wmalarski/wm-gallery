import { decodeProtectedHeader } from "jose";
import { describe, expect, it } from "vite-plus/test";
import { signToken, verifyToken } from "./tokens";

describe("signed tokens", () => {
  it("round-trips a payload and rejects tampering or a wrong secret", async () => {
    const token = await signToken({ typ: "test", value: 42 }, "secret-a");
    expect(token.split(".")).toHaveLength(3);
    expect(decodeProtectedHeader(token)).toEqual({ alg: "HS256", typ: "JWT" });

    await expect(verifyToken(token, "secret-a")).resolves.toEqual({
      ok: true,
      payload: { typ: "test", value: 42 },
    });
    await expect(verifyToken(token, "secret-b")).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });

    const parts = token.split(".");
    const tampered = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -1)}A`;
    await expect(verifyToken(tampered, "secret-a")).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("reports expired tokens and rejects malformed tokens or empty secrets", async () => {
    const expired = await signToken({ exp: 100 }, "secret");
    await expect(verifyToken(expired, "secret")).resolves.toEqual({
      ok: false,
      reason: "expired",
    });

    await expect(verifyToken("", "secret")).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
    await expect(verifyToken("a.b.c", "secret")).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
    await expect(verifyToken("not-a-token", "secret")).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
    await expect(signToken({ ok: true }, "")).rejects.toThrow("HMAC secret");
    await expect(verifyToken("a.b.c", "")).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
  });
});
