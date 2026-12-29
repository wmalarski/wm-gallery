type ViewerRole = "admin" | "guest";

/**
 * Authenticated identity attached to `ctx.data.viewer` by route middleware.
 */
export interface Viewer {
  role: ViewerRole;
  email?: string;
  jti?: string;
}

/** Unauthenticated visitor: no Access identity and no valid guest cookie. */
export interface AnonUser {
  role: "anon";
}

/** Resolved identity for every request handled by an auth guard. */
export type AuthUser = AnonUser | Viewer;

export interface AuthEnv {
  ADMIN_EMAIL: string;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  SESSION_SECRET: string;
  INVITE_SECRET: string;
  ENVIRONMENT?: string;
  DEV_PREVIEW?: string;
  DEV_AUTH_EMAIL?: string;
  DEV_GUEST_JTI?: string;
}

export interface GuestTokenPayload {
  typ: "guest";
  jti: string;
  iat: number;
  exp: number;
}
