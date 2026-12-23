import { getViewer } from "@/integrations/auth/viewer";
import { listImagesPage } from "@/integrations/gallery";
import { parseListImagesQuery } from "@/integrations/gallery/query";
import { m } from "@/integrations/paraglide/messages";
import { errorPageResponse, guestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return guestExpiredResponse(ctx);
  }

  const query = parseListImagesQuery(ctx.url.searchParams);
  if (!query.ok) {
    return errorPageResponse(ctx, 400, m.guest_gallery_title(), m.gallery_invalid_page());
  }

  const gallery = await listImagesPage(ctx.platform.env.PUBLIC_BUCKET, {
    page: query.value.page,
  });
  return next({
    gallery,
    canAddImage: viewer.role === "admin",
    canRemoveImage: viewer.role === "admin",
  });
});
