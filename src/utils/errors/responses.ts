import { isApiPath } from "../../integrations/router/routes";
import AuthErrorPage from "./error-page.marko";

export interface AuthResponseContext {
  url: URL;
  render(
    template: typeof AuthErrorPage,
    input: { status: number; title: string; message: string },
    init?: ResponseInit,
  ): Response;
}

function htmlErrorResponse(
  ctx: AuthResponseContext,
  status: 401 | 403,
  title: string,
  message: string,
): Response {
  return ctx.render(
    AuthErrorPage,
    { status, title, message },
    {
      status,
      headers: { "cache-control": "no-store" },
    },
  );
}

export function unauthorizedResponse(ctx: AuthResponseContext): Response {
  if (isApiPath(ctx.url.pathname)) {
    return Response.json(
      { error: "unauthorized" },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }
  return htmlErrorResponse(
    ctx,
    401,
    "Unauthorized",
    "Authentication is required to view this page.",
  );
}

export function forbiddenResponse(ctx: AuthResponseContext): Response {
  if (isApiPath(ctx.url.pathname)) {
    return Response.json(
      { error: "forbidden" },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  return htmlErrorResponse(ctx, 403, "Forbidden", "You do not have access to this resource.");
}

export function guestExpiredResponse(ctx: AuthResponseContext): Response {
  if (isApiPath(ctx.url.pathname)) {
    return Response.json(
      { error: "guest_session_expired" },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }
  return htmlErrorResponse(
    ctx,
    401,
    "Guest link expired",
    "This guest link is invalid, expired, or has already been used. Ask the gallery admin for a new link.",
  );
}
