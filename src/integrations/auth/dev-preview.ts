export type DevPreviewRole = "admin" | "guest";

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
  const role = import.meta.env.VITE_DEV_PREVIEW_ROLE;
  return role === "admin" || role === "guest" ? role : null;
}
