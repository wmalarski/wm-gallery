import type { Viewer } from "./types";

export function viewerFromEmail(email: string, adminEmail: string): Viewer {
  return {
    email,
    role: email === adminEmail ? "admin" : "member",
  };
}

export function getViewer(ctx: { data?: Record<string, unknown> }): Viewer | null {
  const viewer = ctx.data?.viewer;
  if (typeof viewer !== "object" || viewer === null) {
    return null;
  }
  const candidate = viewer as Partial<Viewer>;
  if (candidate.role !== "admin" && candidate.role !== "member" && candidate.role !== "guest") {
    return null;
  }
  return candidate as Viewer;
}
