import * as v from "valibot";
import type { Viewer } from "./types";

const viewerSchema = v.object({
  role: v.picklist(["admin", "guest"]),
  email: v.optional(v.string()),
  jti: v.optional(v.string()),
});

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

export function isAdminViewer(viewer: Viewer | null): viewer is Viewer {
  return viewer?.role === "admin";
}
