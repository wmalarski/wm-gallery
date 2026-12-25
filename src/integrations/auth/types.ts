type ViewerRole = "admin" | "guest";

/**
 * Authenticated identity attached to `ctx.data.viewer` by the root middleware.
 */
export interface Viewer {
  role: ViewerRole;
  email?: string;
  jti?: string;
}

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
