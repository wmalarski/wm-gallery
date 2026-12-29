import * as v from "valibot";
import type { AnonUser, AuthUser, Viewer } from "./types";

const viewerSchema = v.object({
  role: v.picklist(["admin", "guest"]),
  email: v.optional(v.string()),
  jti: v.optional(v.string()),
});

export const ANON_USER: AnonUser = { role: "anon" };

export function viewerFromEmail(email: string, adminEmail: string): Viewer | null {
  if (email !== adminEmail) {
    return null;
  }
  return {
    email,
    role: "admin",
  };
}

export function getViewer(ctx: { data?: Record<string, unknown> }): Viewer | null {
  const parsed = v.safeParse(viewerSchema, ctx.data?.viewer);
  return parsed.success ? parsed.output : null;
}

export function isAdminViewer(viewer: AuthUser | Viewer | null): viewer is Viewer {
  return viewer?.role === "admin";
}

/**
 * Guest gallery access: guests get the read-only view, while admins may also
 * preview it. Both roles are limited to GET routes for the public collection.
 */
export function canViewGuestGallery(user: AuthUser | Viewer | null): boolean {
  return user?.role === "guest" || user?.role === "admin";
}
