import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import { parseImageKey } from "@/integrations/gallery";
import type { Collection } from "@/integrations/gallery";
import { createImageResponse } from "@/integrations/gallery/serve";
import { bucketForCollection, parseCollection } from "@/integrations/gallery/upload";
import {
  badRequest,
  jsonForbiddenResponse,
  jsonUnauthorizedResponse,
} from "@/utils/errors/responses";

function parseMediaParams(value: Record<string, unknown>): {
  collection: Collection;
  rest: string;
} {
  const collection = parseCollection(value.collection);
  if (!collection) {
    throw badRequest("invalid_collection", 'Collection must be "public" or "admin".');
  }
  const parsedKey = parseImageKey(value.rest);
  if (!parsedKey) {
    throw badRequest("invalid_image_key", "The image key is invalid.");
  }
  return { collection, rest: parsedKey.key };
}

export const GET = Run.GET({ params: parseMediaParams }, async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return jsonUnauthorizedResponse();
  }
  if (!isAdminViewer(viewer)) {
    return jsonForbiddenResponse();
  }

  const { collection, rest } = ctx.params;
  const bucket = bucketForCollection(ctx.platform.env, collection);
  return createImageResponse(bucket, ctx.request, rest);
});
