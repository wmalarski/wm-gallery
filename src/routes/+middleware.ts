import { paraglideMiddleware } from "@/integrations/paraglide/server";

/**
 * Runs the request chain inside Paraglide's request-scoped locale context so
 * templates, middleware, and handlers can call `m.*()` for the request locale.
 * Authentication is handled by each route group's own middleware.
 */
export default Run.ALL((ctx, next) => {
  return paraglideMiddleware(ctx.request, () => next());
});
