import { getViewer } from "@/integrations/auth/viewer";
import { listImagesPage } from "@/integrations/gallery";
import { parseListImagesQuery } from "@/integrations/gallery/query";
import { m } from "@/integrations/paraglide/messages";
import { errorPageResponse, unauthorizedResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }

  const query = parseListImagesQuery(ctx.url.searchParams);
  if (!query.ok) {
    return errorPageResponse(ctx, 400, m.admin_gallery_title(), m.admin_gallery_invalid_page());
  }

  const gallery = await listImagesPage(ctx.platform.env.ADMIN_BUCKET, {
    page: query.value.page,
  });
  return next({
    gallery,
    canAddImage: viewer.role === "admin",
    canRemoveImage: viewer.role === "admin",
  });
});
