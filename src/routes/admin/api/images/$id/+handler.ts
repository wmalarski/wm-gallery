import { getViewer } from "@/integrations/auth/viewer";
import {
  ADMIN_COLLECTION,
  PUBLIC_COLLECTION,
  deleteImage,
  isImageKey,
  type Collection,
} from "@/integrations/gallery";
import {
  badRequest,
  jsonForbiddenResponse,
  jsonUnauthorizedResponse,
} from "@/utils/errors/responses";

function parseCollection(value: string | null): Collection | null {
  return value === PUBLIC_COLLECTION || value === ADMIN_COLLECTION ? value : null;
}

export const DELETE = Run.DELETE(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return jsonUnauthorizedResponse();
  }
  if (viewer.role !== "admin") {
    return jsonForbiddenResponse();
  }

  const key = ctx.params.id;
  if (!isImageKey(key)) {
    return badRequest("invalid_image_key", "The image key is invalid.");
  }

  const collection = parseCollection(ctx.url.searchParams.get("collection"));
  if (!collection) {
    return badRequest("invalid_collection", 'Collection must be "public" or "admin".');
  }

  const env = ctx.platform.env;
  const bucket = collection === ADMIN_COLLECTION ? env.ADMIN_BUCKET : env.PUBLIC_BUCKET;
  const deleted = await deleteImage(bucket, key);
  if (!deleted) {
    return badRequest("invalid_image_key", "The image key is invalid.");
  }

  return Response.json(
    { key, collection },
    { status: 200, headers: { "cache-control": "no-store" } },
  );
});
