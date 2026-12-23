import { getViewer } from "@/integration/auth/viewer";
import { createImageResponse } from "@/integration/gallery/serve";
import { jsonGuestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer || viewer.role !== "guest") {
    return jsonGuestExpiredResponse();
  }
  return createImageResponse(ctx.platform.env.PUBLIC_BUCKET, ctx.request, ctx.params.rest);
});
