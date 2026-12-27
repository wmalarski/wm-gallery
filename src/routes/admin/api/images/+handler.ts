import * as v from "valibot";
import { getViewer, isAdminViewer } from "@/integrations/auth/viewer";
import { ADMIN_COLLECTION, listImages, putImage } from "@/integrations/gallery";
import { generateImageDerivatives } from "@/integrations/gallery/derivatives";
import { parseListImagesQuery } from "@/integrations/gallery/query";
import {
  bucketForCollection,
  MAX_IMAGE_UPLOAD_BODY_BYTES,
  parseUploadForm,
  readValidatedImageBytes,
} from "@/integrations/gallery/upload";
import {
  jsonErrorResponse,
  jsonForbiddenResponse,
  jsonUnauthorizedResponse,
} from "@/utils/errors/responses";

const contentLengthSchema = v.pipe(
  v.string(),
  v.regex(/^\d+$/),
  v.transform(Number),
  v.integer(),
  v.minValue(0),
);

function wantsJson(request: Request): boolean {
  const accept = request.headers.get("accept");
  return !accept || !accept.toLowerCase().includes("text/html");
}

export const GET = Run.GET({ search: parseListImagesQuery }, async (ctx) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return jsonUnauthorizedResponse();
  }
  if (!isAdminViewer(viewer)) {
    return jsonForbiddenResponse();
  }

  const page = await listImages(ctx.platform.env.ADMIN_BUCKET, {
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

    const contentLength = ctx.request.headers.get("content-length");
    if (contentLength !== null) {
      const size = v.safeParse(contentLengthSchema, contentLength);
      if (size.success && size.output > MAX_IMAGE_UPLOAD_BODY_BYTES) {
        return jsonErrorResponse(413, "payload_too_large", "Request body is too large.");
      }
    }

    const upload = await ctx.body;
    const bytes = await readValidatedImageBytes(upload);
    const processed = await generateImageDerivatives(ctx.platform.env.IMAGES, bytes);
    const bucket = bucketForCollection(ctx.platform.env, upload.collection);
    const image = await putImage(bucket, {
      contentType: upload.contentType,
      body: bytes,
      derivatives: processed.derivatives,
      metadata: {
        title: upload.title,
        alt: upload.alt,
        width: processed.width,
        height: processed.height,
      },
    });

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
