import { describe, expect, it } from "vite-plus/test";
import {
  consumeInvite,
  createInviteToken,
  INVITE_MARKER_PREFIX,
  inviteMarkerKey,
  MAX_INVITE_LIFETIME_SECONDS,
  verifyInviteToken,
} from "./index";
import { signToken } from "@/utils/tokens/tokens";

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const SECRET = "invite-secret";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("invite tokens", () => {
  it("creates and verifies a signed invite payload", async () => {
    const { token, payload } = await createInviteToken(SECRET, 3600, NOW);
    expect(payload).toMatchObject({
      typ: "invite",
      iat: Math.floor(NOW / 1000),
      exp: Math.floor(NOW / 1000) + 3600,
    });
    expect(payload.jti).toMatch(UUID_PATTERN);

    await expect(verifyInviteToken(token, SECRET, NOW + 1000)).resolves.toEqual({
      ok: true,
      payload,
    });
  });

  it("reports expired links and rejects invalid or tampered tokens", async () => {
    const { token, payload } = await createInviteToken(SECRET, 60, NOW);
    await expect(verifyInviteToken(token, SECRET, NOW + 60_000)).resolves.toEqual({
      ok: false,
      reason: "expired",
    });

    await expect(verifyInviteToken(token, "wrong-secret", NOW)).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });

    const parts = token.split(".");
    await expect(
      verifyInviteToken(`${parts[0]}.${parts[1]}.${parts[2].slice(0, -1)}A`, SECRET, NOW),
    ).resolves.toEqual({ ok: false, reason: "invalid" });

    const badType = await signToken({ ...payload, typ: "guest" }, SECRET);
    await expect(verifyInviteToken(badType, SECRET, NOW)).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });

    const traversalJti = await signToken({ ...payload, jti: "../../../escape-token" }, SECRET);
    await expect(verifyInviteToken(traversalJti, SECRET, NOW)).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("validates invite lifetimes", async () => {
    await expect(createInviteToken(SECRET, 0, NOW)).rejects.toThrow(RangeError);
    await expect(createInviteToken(SECRET, 1.5, NOW)).rejects.toThrow(RangeError);
    await expect(createInviteToken(SECRET, MAX_INVITE_LIFETIME_SECONDS + 1, NOW)).rejects.toThrow(
      RangeError,
    );
  });
});

describe("invite consumption", () => {
  it("consumes a marker atomically with If-None-Match: *", async () => {
    const stored = new Set<string>();
    const calls: {
      key: string;
      value: string;
      onlyIf: Headers | undefined;
    }[] = [];
    const bucket: Pick<R2Bucket, "put"> = {
      async put(key: string, value: unknown, options?: { onlyIf?: Headers | object }) {
        calls.push({
          key,
          value: String(value),
          onlyIf: options?.onlyIf as Headers | undefined,
        });
        if (stored.has(key)) {
          return null;
        }
        stored.add(key);
        return {} as R2Object;
      },
    } as unknown as Pick<R2Bucket, "put">;

    const payload = { jti: "abcdefghijklmnop" };
    await expect(consumeInvite(bucket, payload)).resolves.toBe(true);
    await expect(consumeInvite(bucket, payload)).resolves.toBe(false);

    expect(calls).toHaveLength(2);
    expect(calls[0].key).toBe(`${INVITE_MARKER_PREFIX}abcdefghijklmnop`);
    expect(calls[0].key).toBe(inviteMarkerKey(payload.jti));
    expect(calls[0].value).toBe("");
    expect(calls[0].onlyIf?.get("If-None-Match")).toBe("*");
  });
});
