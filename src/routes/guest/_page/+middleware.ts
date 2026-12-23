import { resolveGuestViewer } from "@/integrations/auth/guest";
import { guestExpiredResponse } from "@/utils/errors/responses";

export default Run.ALL(async (ctx, next) => {
  const viewer = await resolveGuestViewer(ctx.request, ctx.platform.env);
  if (!viewer) {
    return guestExpiredResponse(ctx);
  }
  return next({ viewer });
});
