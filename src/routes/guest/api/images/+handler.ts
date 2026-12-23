import { getViewer } from "@/integration/auth/viewer";
import { listImages } from "@/integration/gallery";
import { parseListImagesQuery } from "@/integration/gallery/query";
import { badRequest, guestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer || viewer.role !== "guest") {
    return guestExpiredResponse(ctx);
  }

  const query = parseListImagesQuery(ctx.url.searchParams);
  if (!query.ok) {
    return badRequest("invalid_query", query.message);
  }

  const page = await listImages(ctx.platform.env.PUBLIC_BUCKET, query.value);
  return Response.json(page, {
    headers: { "cache-control": "private, no-store" },
  });
});
