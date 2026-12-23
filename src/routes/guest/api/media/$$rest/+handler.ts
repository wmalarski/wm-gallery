import { getViewer } from "@/integration/auth/viewer";
import { createImageResponse } from "@/integration/gallery/serve";
import { guestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer || viewer.role !== "guest") {
    return guestExpiredResponse(ctx);
  }
  return createImageResponse(ctx.platform.env.PUBLIC_BUCKET, ctx.request, ctx.params.rest);
});
