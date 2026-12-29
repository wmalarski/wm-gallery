import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import { listImages } from "@/integrations/gallery";
import { forbiddenResponse, unauthorizedResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }
  if (!isAdminViewer(viewer)) {
    return forbiddenResponse(ctx);
  }

  const gallery = await listImages(ctx.platform.env.PUBLIC_BUCKET);
  return next({
    gallery,
  });
});
