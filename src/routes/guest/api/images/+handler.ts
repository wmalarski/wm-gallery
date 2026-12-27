import { getViewer } from "@/integrations/auth/viewer";
import { listImages } from "@/integrations/gallery";
import { parseListImagesQuery } from "@/integrations/gallery/query";
import { jsonGuestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET({ search: parseListImagesQuery }, async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer || (viewer.role !== "guest" && viewer.role !== "admin")) {
    return jsonGuestExpiredResponse();
  }

  const page = await listImages(ctx.platform.env.PUBLIC_BUCKET, {
    cursor: ctx.search.cursor,
    limit: ctx.search.limit,
  });
  return Response.json(page, { status: 200, headers: { "cache-control": "no-store" } });
});
