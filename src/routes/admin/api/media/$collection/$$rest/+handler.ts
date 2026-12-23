import { getViewer } from "@/integrations/auth/viewer";
import { ADMIN_COLLECTION, PUBLIC_COLLECTION } from "@/integrations/gallery";
import { createImageResponse } from "@/integrations/gallery/serve";
import {
  badRequest,
  jsonForbiddenResponse,
  jsonUnauthorizedResponse,
} from "@/utils/errors/responses";

export const GET = Run.GET(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return jsonUnauthorizedResponse();
  }
  if (viewer.role !== "admin") {
    return jsonForbiddenResponse();
  }

  const { collection, rest } = ctx.params;
  if (collection === PUBLIC_COLLECTION) {
    return createImageResponse(ctx.platform.env.PUBLIC_BUCKET, ctx.request, rest);
  }
  if (collection === ADMIN_COLLECTION) {
    return createImageResponse(ctx.platform.env.ADMIN_BUCKET, ctx.request, rest);
  }
  return badRequest("invalid_collection", 'Collection must be "public" or "admin".');
});
