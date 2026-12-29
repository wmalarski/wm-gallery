import { resolveAuthUser } from "@/integrations/auth/resolve";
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
 * Guards every `/admin/*` route. Anonymous requests get 401, authenticated
 * guests get 403, and only Access-backed admins pass. API paths receive JSON
 * errors while browser pages receive the shared Marko error page.
 */
export default Run.ALL(async (ctx, next) => {
  const isApi = isAdminApiPath(ctx.url.pathname);
  const user = await resolveAuthUser(ctx.request, ctx.platform.env);
  if (user.role === "anon") {
    return isApi ? jsonUnauthorizedResponse() : unauthorizedResponse(ctx);
  }
  if (!isAdminViewer(user)) {
    return isApi ? jsonForbiddenResponse() : forbiddenResponse(ctx);
  }
  return next({ viewer: user });
});
