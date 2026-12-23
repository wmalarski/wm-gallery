import { resolveAccessViewer } from "@/integrations/auth/access";
import { resolveGuestViewer } from "@/integrations/auth/guest";
import { jsonGuestExpiredResponse } from "@/utils/errors/responses";

export default Run.ALL(async (ctx, next) => {
  const env = ctx.platform.env;
  const viewer =
    (await resolveAccessViewer(ctx.request, env)) ?? (await resolveGuestViewer(ctx.request, env));
  if (!viewer) {
    return jsonGuestExpiredResponse();
  }
  return next({ viewer });
});
