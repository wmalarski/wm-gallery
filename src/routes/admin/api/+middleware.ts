import { resolveAccessViewer } from "@/integrations/auth/access";
import { jsonForbiddenResponse, jsonUnauthorizedResponse } from "@/utils/errors/responses";

export default Run.ALL(async (ctx, next) => {
  const viewer = await resolveAccessViewer(ctx.request, ctx.platform.env);
  if (!viewer) {
    return jsonUnauthorizedResponse();
  }
  if (viewer.role !== "admin") {
    return jsonForbiddenResponse();
  }
  return next({ viewer });
});
