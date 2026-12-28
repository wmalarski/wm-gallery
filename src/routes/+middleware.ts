import { checkCrossOriginRequest } from "@/utils/csrf";
import {
  crossOriginRequestResponse,
  jsonCrossOriginRequestResponse,
} from "@/utils/errors/responses";
import { applySecurityHeaders, createCspNonce } from "@/utils/security/headers";

const API_PATH_PATTERN = /(?:^|\/)api(?:\/|$)/;

function isApiRoute(route: string, pathname: string): boolean {
  return route.includes("/api/") || route.endsWith("/api") || API_PATH_PATTERN.test(pathname);
}

/**
 * Enforces same-origin state-changing requests and applies security, cache,
 * and referrer headers to every response, including error pages returned by
 * middleware. Authentication is handled by each route group's own middleware.
 */
export default Run.ALL(async (ctx, next) => {
  const nonce = createCspNonce();
  // Marko reads $global.cspNonce when emitting inline hydration scripts/styles.
  Object.assign(ctx, { cspNonce: nonce });

  const crossOrigin = checkCrossOriginRequest(ctx.request, { url: ctx.url });
  const response = !crossOrigin.ok
    ? isApiRoute(ctx.route, ctx.url.pathname)
      ? jsonCrossOriginRequestResponse()
      : crossOriginRequestResponse(ctx)
    : await next();

  return applySecurityHeaders(response, {
    pathname: ctx.url.pathname,
    nonce,
    environment: ctx.platform.env.ENVIRONMENT,
    accessTeamDomain: ctx.platform.env.ACCESS_TEAM_DOMAIN,
  });
});
