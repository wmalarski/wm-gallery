import { getViewer } from "@/integrations/auth/viewer";
import { parseImageKey } from "@/integrations/gallery";
import { createImageResponse } from "@/integrations/gallery/serve";
import { badRequest, jsonGuestExpiredResponse } from "@/utils/errors/responses";

function parseMediaParams(value: Record<string, unknown>): { rest: string } {
  const parsed = parseImageKey(value.rest);
  if (!parsed) {
    throw badRequest("invalid_image_key", "The image key is invalid.");
  }
  return { rest: parsed.key };
}

export const GET = Run.GET({ params: parseMediaParams }, async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer || (viewer.role !== "guest" && viewer.role !== "admin")) {
    return jsonGuestExpiredResponse();
  }
  return createImageResponse(ctx.platform.env.PUBLIC_BUCKET, ctx.request, ctx.params.rest);
});
