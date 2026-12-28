import { resolveGuestViewer } from "@/integrations/auth/guest";
import { guestExpiredResponse, jsonGuestExpiredResponse } from "@/utils/errors/responses";

function isGuestApiPath(pathname: string): boolean {
  return pathname === "/guest/api" || pathname.startsWith("/guest/api/");
}

/**
 * Guards `/guest` and `/guest/api/*` with the signed guest cookie. API paths
 * receive JSON errors while the guest gallery page receives the shared Marko
 * error page.
 */
export default Run.ALL(async (ctx, next) => {
  const viewer = await resolveGuestViewer(ctx.request, ctx.platform.env);
  if (!viewer) {
    return isGuestApiPath(ctx.url.pathname)
      ? jsonGuestExpiredResponse()
      : guestExpiredResponse(ctx);
  }
  return next({ viewer });
});
