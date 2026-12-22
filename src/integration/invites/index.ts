import * as v from "valibot";
import { signToken, verifyToken } from "../../utils/tokens/tokens";

export const INVITE_MARKER_PREFIX = "_internal/invites/";
export const MAX_INVITE_LIFETIME_SECONDS = 30 * 24 * 60 * 60;

export interface InvitePayload {
  typ: "invite";
  jti: string;
  iat: number;
  exp: number;
}

export type InviteVerification =
  | { ok: true; payload: InvitePayload }
  | { ok: false; reason: "expired" | "invalid" };

const invitePayloadSchema = v.pipe(
  v.object({
    typ: v.literal("invite"),
    jti: v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]{16,64}$/)),
    iat: v.pipe(v.number(), v.finite()),
    exp: v.pipe(v.number(), v.finite()),
  }),
  v.check((payload) => payload.exp > payload.iat, "Invite expiry must be after issue time"),
);

const inviteLifetimeSchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(1),
  v.maxValue(MAX_INVITE_LIFETIME_SECONDS),
);

export interface CreatedInvite {
  token: string;
  payload: InvitePayload;
}

export async function createInviteToken(
  secret: string,
  expiresInSeconds: number,
  nowMs = Date.now(),
): Promise<CreatedInvite> {
  if (!v.safeParse(inviteLifetimeSchema, expiresInSeconds).success) {
    throw new RangeError(
      `Invite lifetime must be between 1 and ${MAX_INVITE_LIFETIME_SECONDS} seconds`,
    );
  }

  const iat = Math.floor(nowMs / 1000);
  const payload: InvitePayload = {
    typ: "invite",
    jti: crypto.randomUUID(),
    iat,
    exp: iat + expiresInSeconds,
  };
  const token = await signToken(payload, secret);
  return { token, payload };
}

export async function verifyInviteToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): Promise<InviteVerification> {
  const verification = await verifyToken<unknown>(token, secret, nowMs);
  if (!verification.ok) {
    return { ok: false, reason: verification.reason };
  }
  const parsed = v.safeParse(invitePayloadSchema, verification.payload);
  if (!parsed.success) {
    return { ok: false, reason: "invalid" };
  }

  return { ok: true, payload: parsed.output };
}

export function inviteMarkerKey(jti: string): string {
  return `${INVITE_MARKER_PREFIX}${jti}`;
}

/**
 * Atomically consumes an invite via an R2 conditional write. Returns `false`
 * when the marker already exists (the link was already used).
 */
export async function consumeInvite(
  bucket: Pick<R2Bucket, "put">,
  payload: Pick<InvitePayload, "jti">,
): Promise<boolean> {
  const result = await bucket.put(inviteMarkerKey(payload.jti), "", {
    onlyIf: new Headers({ "If-None-Match": "*" }),
  });
  return result !== null;
}
