import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import {
  ADMIN_COLLECTION,
  getImage,
  imageFromR2Object,
  parseImageKey,
} from "@/integrations/gallery";
import type { Collection } from "@/integrations/gallery";
import { bucketForCollection, parseCollection } from "@/integrations/gallery/upload";
import { m } from "@/integrations/paraglide/messages";
import {
  errorPageResponse,
  forbiddenResponse,
  unauthorizedResponse,
} from "@/utils/errors/responses";

function parseCollectionSearch(value: Record<string, unknown>): {
  collection: Collection | null;
} {
  if (value.collection === undefined) {
    return { collection: ADMIN_COLLECTION };
  }
  return { collection: parseCollection(value.collection) };
}

export const GET = Run.GET({ search: parseCollectionSearch }, async (ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }
  if (!isAdminViewer(viewer)) {
    return forbiddenResponse(ctx);
  }

  const parsedKey = parseImageKey(ctx.params.id);
  if (!parsedKey) {
    return errorPageResponse(
      ctx,
      404,
      m.admin_image_details_not_found_title(),
      m.admin_image_details_not_found_message(),
    );
  }

  const { collection } = ctx.search;
  if (!collection) {
    return errorPageResponse(
      ctx,
      404,
      m.admin_image_details_not_found_title(),
      m.admin_image_details_not_found_message(),
    );
  }

  const object = await getImage(bucketForCollection(ctx.platform.env, collection), parsedKey.key);
  if (!object) {
    return errorPageResponse(
      ctx,
      404,
      m.admin_image_details_not_found_title(),
      m.admin_image_details_not_found_message(),
    );
  }

  return next({
    image: imageFromR2Object(object),
    collection,
  });
});
