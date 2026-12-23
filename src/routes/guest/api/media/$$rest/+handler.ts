import { getViewer } from "@/integrations/auth/viewer";
import { createImageResponse } from "@/integrations/gallery/serve";
import { jsonGuestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer || (viewer.role !== "guest" && viewer.role !== "admin")) {
    return jsonGuestExpiredResponse();
  }
  return createImageResponse(ctx.platform.env.PUBLIC_BUCKET, ctx.request, ctx.params.rest);
});
