import { getViewer } from "@/integrations/auth/viewer";
import { ADMIN_COLLECTION, putImage } from "@/integrations/gallery";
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

function wantsJson(request: Request): boolean {
  const accept = request.headers.get("accept");
  return !accept || !accept.toLowerCase().includes("text/html");
}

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
    if (viewer.role !== "admin") {
      return jsonForbiddenResponse();
    }

    const contentLength = ctx.request.headers.get("content-length");
    if (contentLength !== null) {
      const size = Number(contentLength);
      if (Number.isFinite(size) && size > MAX_IMAGE_UPLOAD_BODY_BYTES) {
        return jsonErrorResponse(413, "payload_too_large", "Request body is too large.");
      }
    }

    const upload = await ctx.body;
    const bytes = await readValidatedImageBytes(upload);
    const bucket = bucketForCollection(ctx.platform.env, upload.collection);
    const image = await putImage(bucket, {
      contentType: upload.contentType,
      body: bytes,
      metadata: {
        title: upload.title,
        alt: upload.alt,
        ...(upload.width !== undefined ? { width: upload.width } : {}),
        ...(upload.height !== undefined ? { height: upload.height } : {}),
      },
    });

    if (wantsJson(ctx.request)) {
      return Response.json({ image }, { status: 201, headers: { "cache-control": "no-store" } });
    }

    const redirectTo = upload.collection === ADMIN_COLLECTION ? "/admin" : "/";
    return new Response(null, {
      status: 303,
      headers: {
        location: new URL(redirectTo, ctx.url).href,
        "cache-control": "no-store",
      },
    });
  },
);
