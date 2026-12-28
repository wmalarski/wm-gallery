import { resolveGuestViewer } from "@/integrations/auth/guest";
import { jsonGuestExpiredResponse } from "@/utils/errors/responses";

export default Run.ALL(async (ctx, next) => {
  const viewer = await resolveGuestViewer(ctx.request, ctx.platform.env);
  if (!viewer) {
    return jsonGuestExpiredResponse();
  }
  return next({ viewer });
});
