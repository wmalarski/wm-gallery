import { getViewer } from "@/integrations/auth/viewer";
import { listImagesPage } from "@/integrations/gallery";
import { listImagesQuerySchema } from "@/integrations/gallery/query";
import { m } from "@/integrations/paraglide/messages";
import { errorPageResponse, guestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET({ search: listImagesQuerySchema }, async (ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return guestExpiredResponse(ctx);
  }

  const [query, issues] = ctx.search;
  if (issues) {
    return errorPageResponse(ctx, 400, m.guest_gallery_title(), m.gallery_invalid_page());
  }

  const gallery = await listImagesPage(ctx.platform.env.PUBLIC_BUCKET, {
    page: query.page,
  });
  return next({
    gallery,
    isAdmin: viewer.role === "admin",
    canAddImage: viewer.role === "admin",
  });
});
