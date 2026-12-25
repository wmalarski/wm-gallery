import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import {
  ADMIN_COLLECTION,
  getImage,
  imageFromR2Object,
  parseImageKey,
} from "@/integrations/gallery";
import { m } from "@/integrations/paraglide/messages";
import {
  errorPageResponse,
  forbiddenResponse,
  unauthorizedResponse,
} from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx, next) => {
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

  const object = await getImage(ctx.platform.env.ADMIN_BUCKET, parsedKey.key);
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
    collection: ADMIN_COLLECTION,
  });
});
