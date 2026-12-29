import { resolveAuthUser } from "@/integrations/auth/resolve";
import { canViewGuestGallery } from "@/integrations/auth/viewer";
import { guestExpiredResponse, jsonGuestExpiredResponse } from "@/utils/errors/responses";

function isGuestApiPath(pathname: string): boolean {
  return pathname === "/guest/api" || pathname.startsWith("/guest/api/");
}

/**
 * Guards `/guest` and `/guest/api/*`. Guests access the read-only gallery with
 * their signed cookie (no Cloudflare Access required); admins may also preview
 * it. Anonymous visitors get the guest error page or JSON error. API paths
 * receive JSON errors while the guest gallery page receives the shared Marko
 * error page.
 */
export default Run.ALL(async (ctx, next) => {
  const user = await resolveAuthUser(ctx.request, ctx.platform.env);
  if (!canViewGuestGallery(user)) {
    return isGuestApiPath(ctx.url.pathname)
      ? jsonGuestExpiredResponse()
      : guestExpiredResponse(ctx);
  }
  return next({ viewer: user });
});
