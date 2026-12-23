import { resolveAccessViewer } from "@/integration/auth/access";
import { resolveGuestViewer } from "@/integration/auth/guest";
import { unauthorizedResponse } from "@/utils/errors/responses";

export default Run.ALL(async (ctx, next) => {
  const env = ctx.platform.env;
  const viewer =
    (await resolveAccessViewer(ctx.request, env)) ?? (await resolveGuestViewer(ctx.request, env));
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }
  return next({ viewer });
});
