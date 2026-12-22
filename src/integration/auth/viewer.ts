import * as v from "valibot";
import type { Viewer } from "./types";

const viewerSchema = v.object({
  role: v.picklist(["admin", "member", "guest"]),
  email: v.optional(v.string()),
  jti: v.optional(v.string()),
});

export function viewerFromEmail(email: string, adminEmail: string): Viewer {
  return {
    email,
    role: email === adminEmail ? "admin" : "member",
  };
}

export function getViewer(ctx: { data?: Record<string, unknown> }): Viewer | null {
  const parsed = v.safeParse(viewerSchema, ctx.data?.viewer);
  return parsed.success ? parsed.output : null;
}
