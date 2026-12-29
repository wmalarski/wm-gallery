import { canViewGuestGallery, getViewer } from "@/integrations/auth/viewer";
import { listImages } from "@/integrations/gallery";
import { guestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx, next) => {
  const viewer = getViewer(ctx);
  if (!canViewGuestGallery(viewer)) {
    return guestExpiredResponse(ctx);
  }

  const gallery = await listImages(ctx.platform.env.PUBLIC_BUCKET);
  return next({ gallery });
});
