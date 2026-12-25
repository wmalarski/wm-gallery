import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import { listImagesPage } from "@/integrations/gallery";
import { listImagesQuerySchema } from "@/integrations/gallery/query";
import { m } from "@/integrations/paraglide/messages";
import {
  errorPageResponse,
  forbiddenResponse,
  unauthorizedResponse,
} from "@/utils/errors/responses";

export const GET = Run.GET({ search: listImagesQuerySchema }, async (ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }
  if (!isAdminViewer(viewer)) {
    return forbiddenResponse(ctx);
  }

  const [query, issues] = ctx.search;
  if (issues) {
    return errorPageResponse(ctx, 400, m.admin_gallery_title(), m.admin_gallery_invalid_page());
  }

  const gallery = await listImagesPage(ctx.platform.env.ADMIN_BUCKET, {
    page: query.page,
  });
  return next({
    gallery,
  });
});
