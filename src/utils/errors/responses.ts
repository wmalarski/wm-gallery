import { m } from "@/integrations/paraglide/messages";
import ErrorPage from "./error-page.marko";

export interface ErrorPageContext {
  render(
    template: typeof ErrorPage,
    input: { status: number; title: string; message: string },
    init?: ResponseInit,
  ): Response;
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

export function unauthorizedResponse(ctx: ErrorPageContext): Response {
  return errorPageResponse(ctx, 401, m.error_unauthorized_title(), m.error_unauthorized_message());
}

export function jsonUnauthorizedResponse(): Response {
  return jsonErrorResponse(401, "unauthorized");
}

export function forbiddenResponse(ctx: ErrorPageContext): Response {
  return errorPageResponse(ctx, 403, m.error_forbidden_title(), m.error_forbidden_message());
}

/**
 * Renders the browser-facing error page for a rejected cross-origin
 * state-changing request.
 */
export function crossOriginRequestResponse(ctx: ErrorPageContext): Response {
  return errorPageResponse(ctx, 403, m.error_cross_origin_title(), m.error_cross_origin_message());
}

export function jsonForbiddenResponse(): Response {
  return jsonErrorResponse(403, "forbidden");
}

/**
 * Returns the JSON 403 response for a rejected cross-origin state-changing API
 * request.
 */
export function jsonCrossOriginRequestResponse(): Response {
  return jsonErrorResponse(
    403,
    "cross_origin_request",
    "Cross-origin state-changing requests are not allowed.",
  );
}

export function guestExpiredResponse(ctx: ErrorPageContext): Response {
  return errorPageResponse(
    ctx,
    401,
    m.error_guest_expired_title(),
    m.error_guest_expired_message(),
  );
}

export function jsonGuestExpiredResponse(): Response {
  return jsonErrorResponse(401, "guest_session_expired");
}
