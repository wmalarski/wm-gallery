import { ACCESS_JWT_HEADER, buildAccessLogoutUrl } from "@/integrations/auth/access";
import { createClearedGuestSessionCookie } from "@/integrations/auth/guest";
import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import { forbiddenResponse, unauthorizedResponse } from "@/utils/errors/responses";

export const POST = Run.POST(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }
  if (!isAdminViewer(viewer)) {
    return forbiddenResponse(ctx);
  }

  const env = ctx.platform.env;
  const accessLogoutUrl = ctx.request.headers.has(ACCESS_JWT_HEADER)
    ? (buildAccessLogoutUrl(env.ACCESS_TEAM_DOMAIN) ??
      new URL("/cdn-cgi/access/logout", ctx.url).href)
    : new URL(Run.href("/"), ctx.url).href;

  return new Response(null, {
    status: 303,
    headers: {
      location: accessLogoutUrl,
      "set-cookie": createClearedGuestSessionCookie(),
      "cache-control": "no-store",
    },
  });
});
