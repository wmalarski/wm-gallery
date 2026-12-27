import { getViewer } from "@/integrations/auth/viewer";
import { listImages } from "@/integrations/gallery";
import { unauthorizedResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }

  const gallery = await listImages(ctx.platform.env.PUBLIC_BUCKET);
  return next({
    gallery,
    isAdmin: viewer.role === "admin",
  });
});
