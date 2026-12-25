import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import { ADMIN_COLLECTION, deleteImage, parseImageKey, updateImage } from "@/integrations/gallery";
import type { Collection } from "@/integrations/gallery";
import { parseCollection, parseImageUpdate } from "@/integrations/gallery/upload";
import {
  badRequest,
  jsonErrorResponse,
  jsonForbiddenResponse,
  jsonUnauthorizedResponse,
} from "@/utils/errors/responses";

function parseImageParams(value: Record<string, unknown>): { id: string } {
  const parsed = parseImageKey(value.id);
  if (!parsed) {
    throw badRequest("invalid_image_key", "The image key is invalid.");
  }
  return { id: parsed.key };
}

function parseCollectionSearch(value: Record<string, unknown>): { collection: Collection } {
  const collection = parseCollection(value.collection);
  if (!collection) {
    throw badRequest("invalid_collection", 'Collection must be "public" or "admin".');
  }
  return { collection };
}

export const PATCH = Run.PATCH(
  {
    params: parseImageParams,
    search: parseCollectionSearch,
    json: parseImageUpdate,
  },
  async (ctx) => {
    const viewer = getViewer(ctx);
    if (!viewer) {
      return jsonUnauthorizedResponse();
    }
    if (!isAdminViewer(viewer)) {
      return jsonForbiddenResponse();
    }

    const key = ctx.params.id;
    const { collection } = ctx.search;
    let update: ReturnType<typeof parseImageUpdate>;
    try {
      update = await ctx.body;
    } catch (error) {
      if (error instanceof Response) {
        return error;
      }
      return badRequest("invalid_body", "Request body must be valid JSON.");
    }

    const env = ctx.platform.env;
    const bucket = collection === ADMIN_COLLECTION ? env.ADMIN_BUCKET : env.PUBLIC_BUCKET;
    const image = await updateImage(bucket, key, { metadata: update });
    if (!image) {
      return jsonErrorResponse(404, "not_found", "The image was not found.");
    }

    return Response.json({ image }, { status: 200, headers: { "cache-control": "no-store" } });
  },
);

export const DELETE = Run.DELETE(
  {
    params: parseImageParams,
    search: parseCollectionSearch,
  },
  async (ctx) => {
    const viewer = getViewer(ctx);
    if (!viewer) {
      return jsonUnauthorizedResponse();
    }
    if (!isAdminViewer(viewer)) {
      return jsonForbiddenResponse();
    }

    const key = ctx.params.id;
    const { collection } = ctx.search;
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
  },
);
