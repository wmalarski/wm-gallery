import { resolveAccessViewer } from "@/integration/auth/access";
import { resolveGuestViewer } from "@/integration/auth/guest";
import { isAdminPath, isGuestPath, isInvitePath } from "@/integration/router/routes";
import { paraglideMiddleware } from "@/integration/paraglide/server";
import {
  forbiddenResponse,
  guestExpiredResponse,
  unauthorizedResponse,
} from "@/utils/errors/responses";

/**
 * Resolves the viewer for every request and enforces the Access/guest split.
 * `/invite/*` is the Access public path override for one-time invite links and
 * is validated by the invite routes themselves.
 *
 * The whole chain runs inside Paraglide's request-scoped locale context so
 * templates, middleware, and handlers can call `m.*()` for the request locale.
 */
export default Run.ALL((ctx, next) => {
  return paraglideMiddleware(ctx.request, async () => {
    const env = ctx.platform.env;
    const { pathname } = ctx.url;

    if (isInvitePath(pathname)) {
      return next();
    }

    if (isGuestPath(pathname)) {
      const viewer = await resolveGuestViewer(ctx.request, env);
      if (!viewer) {
        return guestExpiredResponse(ctx);
      }
      return next({ viewer });
    }

    const viewer = await resolveAccessViewer(ctx.request, env);
    if (!viewer) {
      return unauthorizedResponse(ctx);
    }
    if (isAdminPath(pathname) && viewer.role !== "admin") {
      return forbiddenResponse(ctx);
    }

    return next({ viewer });
  });
});
