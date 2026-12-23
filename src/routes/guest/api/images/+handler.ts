import { getViewer } from "@/integrations/auth/viewer";
import { listImagesPage } from "@/integrations/gallery";
import { parseListImagesQuery } from "@/integrations/gallery/query";
import { badRequest, jsonGuestExpiredResponse } from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer || (viewer.role !== "guest" && viewer.role !== "admin")) {
    return jsonGuestExpiredResponse();
  }

  const query = parseListImagesQuery(ctx.url.searchParams);
  if (!query.ok) {
    return badRequest("invalid_query", query.message);
  }

  const page = await listImagesPage(ctx.platform.env.PUBLIC_BUCKET, query.value);
  return Response.json(page, {
    headers: { "cache-control": "private, no-store" },
  });
});
