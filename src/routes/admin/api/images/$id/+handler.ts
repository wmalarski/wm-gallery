import { getViewer } from "@/integrations/auth/viewer";
import {
  ADMIN_COLLECTION,
  PUBLIC_COLLECTION,
  deleteImage,
  isImageKey,
  updateImage,
  type Collection,
} from "@/integrations/gallery";
import { parseImageUpdate } from "@/integrations/gallery/upload";
import {
  badRequest,
  jsonErrorResponse,
  jsonForbiddenResponse,
  jsonUnauthorizedResponse,
} from "@/utils/errors/responses";

function parseCollection(value: string | null): Collection | null {
  return value === PUBLIC_COLLECTION || value === ADMIN_COLLECTION ? value : null;
}

export const PATCH = Run.PATCH(async (ctx) => {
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

  let body: unknown;
  try {
    body = await ctx.request.json();
  } catch {
    return badRequest("invalid_body", "Request body must be valid JSON.");
  }
  let update: ReturnType<typeof parseImageUpdate>;
  try {
    update = parseImageUpdate(body);
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    throw error;
  }

  const env = ctx.platform.env;
  const bucket = collection === ADMIN_COLLECTION ? env.ADMIN_BUCKET : env.PUBLIC_BUCKET;
  const image = await updateImage(bucket, key, { metadata: update });
  if (!image) {
    return jsonErrorResponse(404, "not_found", "The image was not found.");
  }

  return Response.json({ image }, { status: 200, headers: { "cache-control": "no-store" } });
});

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
