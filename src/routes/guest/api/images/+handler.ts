import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import { listImages, PUBLIC_COLLECTION } from "@/integrations/gallery";
import { parseListImagesQuery } from "@/integrations/gallery/query";
import {
  checkUploadContentLength,
  MAX_IMAGE_UPLOAD_BODY_BYTES,
  parseUploadForm,
  storeUploadedImage,
} from "@/integrations/gallery/upload";
import {
  badRequest,
  jsonForbiddenResponse,
  jsonGuestExpiredResponse,
  jsonUnauthorizedResponse,
} from "@/utils/errors/responses";

function wantsJson(request: Request): boolean {
  const accept = request.headers.get("accept");
  return !accept || !accept.toLowerCase().includes("text/html");
}

export const GET = Run.GET({ search: parseListImagesQuery }, async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer || (viewer.role !== "guest" && viewer.role !== "admin")) {
    return jsonGuestExpiredResponse();
  }

  const page = await listImages(ctx.platform.env.PUBLIC_BUCKET, {
    cursor: ctx.search.cursor,
    limit: ctx.search.limit,
  });
  return Response.json(page, { status: 200, headers: { "cache-control": "no-store" } });
});

export const POST = Run.POST(
  {
    form: {
      maxFiles: 1,
      maxParts: 10,
      maxFileBytes: MAX_IMAGE_UPLOAD_BODY_BYTES,
      maxBytes: MAX_IMAGE_UPLOAD_BODY_BYTES,
      validator: parseUploadForm,
    },
  },
  async (ctx) => {
    const viewer = getViewer(ctx);
    if (!viewer) {
      return jsonUnauthorizedResponse();
    }
    if (!isAdminViewer(viewer)) {
      return jsonForbiddenResponse();
    }

    const contentLengthError = checkUploadContentLength(ctx.request);
    if (contentLengthError) {
      return contentLengthError;
    }

    const upload = await ctx.body;
    if (upload.collection !== PUBLIC_COLLECTION) {
      return badRequest("invalid_collection", 'Collection must be "public".');
    }

    const image = await storeUploadedImage(ctx.platform.env, upload);

    if (wantsJson(ctx.request)) {
      return Response.json({ image }, { status: 201, headers: { "cache-control": "no-store" } });
    }

    return new Response(null, {
      status: 303,
      headers: {
        location: new URL(Run.href("/"), ctx.url).href,
        "cache-control": "no-store",
      },
    });
  },
);
