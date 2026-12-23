import { resolveAccessViewer } from "@/integrations/auth/access";
import { forbiddenResponse, unauthorizedResponse } from "@/utils/errors/responses";

export default Run.ALL(async (ctx, next) => {
  const viewer = await resolveAccessViewer(ctx.request, ctx.platform.env);
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }
  if (viewer.role !== "admin") {
    return forbiddenResponse(ctx);
  }
  return next({ viewer });
});
