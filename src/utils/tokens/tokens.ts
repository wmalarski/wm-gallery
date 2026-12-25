import { errors, SignJWT, jwtVerify } from "jose";
import type { JWTPayload } from "jose";

const encoder = new TextEncoder();

export type TokenVerification<T> =
  | { ok: true; payload: T }
  | { ok: false; reason: "expired" | "invalid" };

function hmacKey(secret: string): Uint8Array<ArrayBuffer> {
  if (!secret) {
    throw new Error("HMAC secret must not be empty");
  }
  return encoder.encode(secret);
}

export async function signToken(payload: object, secret: string): Promise<string> {
  return new SignJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .sign(hmacKey(secret));
}

export async function verifyToken<T = unknown>(
  token: string,
  secret: string,
  nowMs = Date.now(),
): Promise<TokenVerification<T>> {
  if (!secret) {
    return { ok: false, reason: "invalid" };
  }

  try {
    const { payload } = await jwtVerify(token, hmacKey(secret), {
      algorithms: ["HS256"],
      currentDate: new Date(nowMs),
    });
    return { ok: true, payload: payload as T };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof errors.JWTExpired ? "expired" : "invalid",
    };
  }
}
