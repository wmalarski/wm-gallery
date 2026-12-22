import { isApiPath } from "@/integration/router/routes";
import ErrorPage from "./error-page.marko";

export interface ErrorPageContext {
  render(
    template: typeof ErrorPage,
    input: { status: number; title: string; message: string },
    init?: ResponseInit,
  ): Response;
}

export interface AuthResponseContext extends ErrorPageContext {
  url: URL;
}

/**
 * Renders the shared Marko error page with a no-store cache policy.
 * Use this for any browser-facing HTML error response instead of returning
 * hardcoded HTML strings from route handlers or middleware.
 */
export function errorPageResponse(
  ctx: ErrorPageContext,
  status: number,
  title: string,
  message: string,
): Response {
  return ctx.render(
    ErrorPage,
    { status, title, message },
    {
      status,
      headers: { "cache-control": "no-store" },
    },
  );
}

/**
 * Returns a JSON error response with a no-store cache policy.
 * Use this for API error payloads so error responses share consistent headers.
 */
export function jsonErrorResponse(status: number, error: string, message?: string): Response {
  return Response.json(message === undefined ? { error } : { error, message }, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

/**
 * Returns a JSON 400 error response for API routes.
 */
export function badRequest(error: string, message: string): Response {
  return jsonErrorResponse(400, error, message);
}

/**
 * Returns a JSON 500 response when a required Worker secret/configuration is missing.
 */
export function serverNotConfiguredResponse(): Response {
  return jsonErrorResponse(500, "server_not_configured");
}

export function unauthorizedResponse(ctx: AuthResponseContext): Response {
  if (isApiPath(ctx.url.pathname)) {
    return jsonErrorResponse(401, "unauthorized");
  }
  return errorPageResponse(
    ctx,
    401,
    "Unauthorized",
    "Authentication is required to view this page.",
  );
}

export function forbiddenResponse(ctx: AuthResponseContext): Response {
  if (isApiPath(ctx.url.pathname)) {
    return jsonErrorResponse(403, "forbidden");
  }
  return errorPageResponse(ctx, 403, "Forbidden", "You do not have access to this resource.");
}

export function guestExpiredResponse(ctx: AuthResponseContext): Response {
  if (isApiPath(ctx.url.pathname)) {
    return jsonErrorResponse(401, "guest_session_expired");
  }
  return errorPageResponse(
    ctx,
    401,
    "Guest link expired",
    "This guest link is invalid, expired, or has already been used. Ask the gallery admin for a new link.",
  );
}
