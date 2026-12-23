import * as v from "valibot";

export type DevPreviewRole = "admin" | "guest";

const devPreviewRoleSchema = v.picklist(["admin", "guest"]);

/**
 * Returns the preview role selected for the current dev server run.
 *
 * `VITE_DEV_PREVIEW_ROLE` is set by the `dev:admin` / `dev:guest` scripts and
 * exposed through Vite's `import.meta.env`. It is ignored in production.
 */
export function getDevPreviewRole(environment: string | undefined): DevPreviewRole | null {
  if (environment === "production") {
    return null;
  }
  const parsed = v.safeParse(devPreviewRoleSchema, import.meta.env.VITE_DEV_PREVIEW_ROLE);
  return parsed.success ? parsed.output : null;
}
