import { parseCookie, stringifySetCookie } from "cookie";
import * as v from "valibot";
import { signToken, verifyToken } from "@/utils/tokens/tokens";
import { getDevPreviewRole } from "./dev-preview";
import type { AuthEnv, GuestTokenPayload, Viewer } from "./types";

export const GUEST_COOKIE_NAME = "wm_guest";

const guestTokenPayloadSchema = v.object({
  typ: v.literal("guest"),
  jti: v.pipe(v.string(), v.regex(/^[A-Za-z0-9_-]{16,64}$/)),
  iat: v.pipe(v.number(), v.finite()),
  exp: v.pipe(v.number(), v.finite()),
});

export async function verifyGuestToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): Promise<GuestTokenPayload | null> {
  const verification = await verifyToken<unknown>(token, secret, nowMs);
  if (!verification.ok) {
    return null;
  }
  const parsed = v.safeParse(guestTokenPayloadSchema, verification.payload);
  if (!parsed.success) {
    return null;
  }
  const nowSeconds = Math.floor(nowMs / 1000);
  if (parsed.output.exp <= nowSeconds) {
    return null;
  }
  return parsed.output;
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

/** Returns a Set-Cookie header value that expires the guest session cookie. */
export function createClearedGuestSessionCookie(): string {
  return stringifySetCookie({
    name: GUEST_COOKIE_NAME,
    value: "",
    path: "/",
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 0,
    expires: new Date(0),
  });
}

export async function resolveGuestViewer(
  request: Request,
  env: Pick<AuthEnv, "SESSION_SECRET" | "ENVIRONMENT" | "DEV_PREVIEW" | "DEV_GUEST_JTI">,
  options: { now?: number } = {},
): Promise<Viewer | null> {
  if (env.SESSION_SECRET) {
    const cookies = parseCookie(request.headers.get("cookie") ?? "");
    const token = cookies[GUEST_COOKIE_NAME];
    if (token) {
      const payload = await verifyGuestToken(token, env.SESSION_SECRET, options.now);
      if (payload) {
        return { role: "guest", jti: payload.jti };
      }
    }
  }

  if (
    env.ENVIRONMENT === "development" &&
    getDevPreviewRole(env.ENVIRONMENT, env.DEV_PREVIEW) === "guest"
  ) {
    const devJti = env.DEV_GUEST_JTI?.trim();
    if (devJti) {
      return { role: "guest", jti: devJti };
    }
  }

  return null;
}
