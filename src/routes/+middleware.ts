import { paraglideMiddleware } from "@/integrations/paraglide/server";
import { checkCrossOriginRequest } from "@/utils/csrf";
import {
  crossOriginRequestResponse,
  jsonCrossOriginRequestResponse,
} from "@/utils/errors/responses";

function isApiRoute(route: string, pathname: string): boolean {
  return route.includes("/api/") || route.endsWith("/api") || /(?:^|\/)api(?:\/|$)/.test(pathname);
}

/**
 * Runs the request chain inside Paraglide's request-scoped locale context so
 * templates, middleware, and handlers can call `m.*()` for the request locale.
 * State-changing requests must be same-origin; authentication is handled by
 * each route group's own middleware.
 */
export default Run.ALL((ctx, next) => {
  const crossOrigin = checkCrossOriginRequest(ctx.request, { url: ctx.url });
  if (!crossOrigin.ok) {
    return isApiRoute(ctx.route, ctx.url.pathname)
      ? jsonCrossOriginRequestResponse()
      : crossOriginRequestResponse(ctx);
  }
  return paraglideMiddleware(ctx.request, () => next());
});
