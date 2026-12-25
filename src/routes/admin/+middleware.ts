import { resolveAccessViewer } from "@/integrations/auth/access";
import { isAdminViewer } from "@/integrations/auth/viewer";
import {
  forbiddenResponse,
  jsonForbiddenResponse,
  jsonUnauthorizedResponse,
  unauthorizedResponse,
} from "@/utils/errors/responses";

function isAdminApiPath(pathname: string): boolean {
  return pathname === "/admin/api" || pathname.startsWith("/admin/api/");
}

/**
 * Guards every `/admin/*` route. API paths receive JSON errors while browser
 * pages receive the shared Marko error page.
 */
export default Run.ALL(async (ctx, next) => {
  const isApi = isAdminApiPath(ctx.url.pathname);
  const viewer = await resolveAccessViewer(ctx.request, ctx.platform.env);
  if (!viewer) {
    return isApi ? jsonUnauthorizedResponse() : unauthorizedResponse(ctx);
  }
  if (!isAdminViewer(viewer)) {
    return isApi ? jsonForbiddenResponse() : forbiddenResponse(ctx);
  }
  return next({ viewer });
});
