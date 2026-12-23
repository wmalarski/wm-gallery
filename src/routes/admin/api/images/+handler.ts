import { getViewer } from "@/integrations/auth/viewer";
import {
  ADMIN_COLLECTION,
  listImagesPage,
  PUBLIC_COLLECTION,
  type Collection,
} from "@/integrations/gallery";
import { parseListImagesQuery } from "@/integrations/gallery/query";
import {
  badRequest,
  jsonForbiddenResponse,
  jsonUnauthorizedResponse,
} from "@/utils/errors/responses";

function parseCollection(value: string | null): Collection | null {
  if (value === null) {
    return PUBLIC_COLLECTION;
  }
  return value === PUBLIC_COLLECTION || value === ADMIN_COLLECTION ? value : null;
}

export const GET = Run.GET(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return jsonUnauthorizedResponse();
  }
  if (viewer.role !== "admin") {
    return jsonForbiddenResponse();
  }

  const collection = parseCollection(ctx.url.searchParams.get("collection"));
  if (!collection) {
    return badRequest("invalid_collection", 'Collection must be "public" or "admin".');
  }

  const query = parseListImagesQuery(ctx.url.searchParams);
  if (!query.ok) {
    return badRequest("invalid_query", query.message);
  }

  const bucket =
    collection === ADMIN_COLLECTION
      ? ctx.platform.env.ADMIN_BUCKET
      : ctx.platform.env.PUBLIC_BUCKET;
  const page = await listImagesPage(bucket, query.value);
  return Response.json(page, {
    headers: { "cache-control": "private, no-store" },
  });
});
