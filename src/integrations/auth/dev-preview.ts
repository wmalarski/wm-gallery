import * as v from "valibot";

export type DevPreviewRole = "admin" | "guest";

const devPreviewRoleSchema = v.picklist(["admin", "guest"]);

/**
 * Returns the preview role selected for the current local dev server run.
 *
 * Fails closed unless this is a development build, the Worker environment is
 * explicitly `development`, and the Worker opts in with `DEV_PREVIEW=1`.
 * `VITE_DEV_PREVIEW_ROLE` is set by the `dev:admin` / `dev:guest` scripts and
 * inlined by Vite, so it is never trusted on its own.
 */
export function getDevPreviewRole(
  environment: string | undefined,
  devPreview: string | undefined,
): DevPreviewRole | null {
  if (!import.meta.env.DEV) {
    return null;
  }
  if (environment !== "development" || devPreview !== "1") {
    return null;
  }
  const parsed = v.safeParse(devPreviewRoleSchema, import.meta.env.VITE_DEV_PREVIEW_ROLE);
  return parsed.success ? parsed.output : null;
}
