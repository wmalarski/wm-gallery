import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import { ADMIN_COLLECTION, listImages } from "@/integrations/gallery";
import { parseAdminListImagesQuery } from "@/integrations/gallery/query";
import {
  bucketForCollection,
  checkUploadContentLength,
  MAX_IMAGE_UPLOAD_BODY_BYTES,
  parseUploadForm,
  storeUploadedImage,
} from "@/integrations/gallery/upload";
import { jsonForbiddenResponse, jsonUnauthorizedResponse } from "@/utils/errors/responses";

function wantsJson(request: Request): boolean {
  const accept = request.headers.get("accept");
  return !accept || !accept.toLowerCase().includes("text/html");
}

export const GET = Run.GET({ search: parseAdminListImagesQuery }, async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return jsonUnauthorizedResponse();
  }
  if (!isAdminViewer(viewer)) {
    return jsonForbiddenResponse();
  }

  const page = await listImages(bucketForCollection(ctx.platform.env, ctx.search.collection), {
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
    const image = await storeUploadedImage(ctx.platform.env, upload);

    if (wantsJson(ctx.request)) {
      return Response.json({ image }, { status: 201, headers: { "cache-control": "no-store" } });
    }

    const redirectTo = upload.collection === ADMIN_COLLECTION ? Run.href("/admin") : Run.href("/");
    return new Response(null, {
      status: 303,
      headers: {
        location: new URL(redirectTo, ctx.url).href,
        "cache-control": "no-store",
      },
    });
  },
);
