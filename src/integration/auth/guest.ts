import { parseCookie, stringifySetCookie } from "cookie";
import { signToken, verifyToken } from "../../utils/tokens/tokens";
import type { AuthEnv, GuestTokenPayload, Viewer } from "./types";

export const GUEST_COOKIE_NAME = "wm_guest";

function isValidGuestPayload(value: unknown): value is GuestTokenPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const payload = value as Record<string, unknown>;
  return (
    payload.typ === "guest" &&
    typeof payload.jti === "string" &&
    /^[A-Za-z0-9_-]{16,64}$/.test(payload.jti) &&
    typeof payload.iat === "number" &&
    Number.isFinite(payload.iat) &&
    typeof payload.exp === "number" &&
    Number.isFinite(payload.exp)
  );
}

export async function verifyGuestToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): Promise<GuestTokenPayload | null> {
  const verification = await verifyToken<unknown>(token, secret, nowMs);
  if (!verification.ok || !isValidGuestPayload(verification.payload)) {
    return null;
  }
  const nowSeconds = Math.floor(nowMs / 1000);
  if (verification.payload.exp <= nowSeconds) {
    return null;
  }
  return verification.payload;
}

export async function createGuestSessionCookie(
  payload: Pick<GuestTokenPayload, "jti" | "iat" | "exp">,
  secret: string,
  nowMs = Date.now(),
): Promise<string> {
  const token = await signToken(
    {
      typ: "guest",
      jti: payload.jti,
      iat: payload.iat,
      exp: payload.exp,
    } satisfies GuestTokenPayload,
    secret,
  );
  const nowSeconds = Math.floor(nowMs / 1000);
  const maxAge = Math.max(0, payload.exp - nowSeconds);
  return stringifySetCookie({
    name: GUEST_COOKIE_NAME,
    value: token,
    path: "/",
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge,
    expires: new Date(payload.exp * 1000),
  });
}

export async function resolveGuestViewer(
  request: Request,
  env: Pick<AuthEnv, "SESSION_SECRET">,
  options: { now?: number } = {},
): Promise<Viewer | null> {
  if (!env.SESSION_SECRET) {
    return null;
  }
  const cookies = parseCookie(request.headers.get("cookie") ?? "");
  const token = cookies[GUEST_COOKIE_NAME];
  if (!token) {
    return null;
  }
  const payload = await verifyGuestToken(token, env.SESSION_SECRET, options.now);
  if (!payload) {
    return null;
  }
  return { role: "guest", jti: payload.jti };
}
