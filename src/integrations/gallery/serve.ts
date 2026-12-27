import * as v from "valibot";
import { badRequest, jsonErrorResponse } from "@/utils/errors/responses";
import {
  createImageDerivativeKey,
  IMAGE_CACHE_CONTROL,
  isImageKey,
  parseImageDerivativeKey,
  parseImageDerivativeWidth,
  parseImageKey,
} from "./index";

type ImageBucket = Pick<R2Bucket, "get" | "head">;

type ParsedRange = { offset: number; length: number } | "unsatisfiable" | null;

const BYTES_PREFIX_PATTERN = /^bytes=/i;
const WEAK_ETAG_PREFIX_PATTERN = /^W\//i;

const byteRangeHeaderSchema = v.pipe(
  v.string(),
  v.trim(),
  v.check((value) => BYTES_PREFIX_PATTERN.test(value), "Expected a bytes range"),
  v.transform((value) => value.slice(6).trim()),
  v.check((spec) => spec.length > 0 && !spec.includes(","), "Expected a single byte range"),
  v.regex(/^(\d*)-(\d*)$/, "Invalid byte range syntax"),
  v.transform((spec) => {
    const [start, end] = spec.split("-");
    return { start, end };
  }),
  v.check(({ start, end }) => start !== "" || end !== "", "Empty byte range"),
);

const byteIndexSchema = v.pipe(
  v.string(),
  v.regex(/^\d+$/),
  v.transform(Number),
  v.integer(),
  v.maxValue(Number.MAX_SAFE_INTEGER),
);

function imageContentType(object: Pick<R2Object, "httpMetadata" | "key">): string {
  const stored = object.httpMetadata?.contentType;
  if (stored === "image/jpeg" || stored === "image/png" || stored === "image/webp") {
    return stored;
  }
  return (
    parseImageKey(object.key)?.contentType ??
    parseImageDerivativeKey(object.key)?.contentType ??
    "application/octet-stream"
  );
}

function etagOf(object: Pick<R2Object, "httpEtag" | "etag">): string {
  return object.httpEtag || (object.etag ? `"${object.etag}"` : "");
}

function normalizeEtag(value: string): string {
  return value.trim().replace(WEAK_ETAG_PREFIX_PATTERN, "");
}

function etagMatches(header: string | null, etag: string): boolean {
  if (!header) {
    return false;
  }
  const target = normalizeEtag(etag);
  return header
    .split(",")
    .map(normalizeEtag)
    .some((candidate) => candidate === "*" || candidate === target);
}

function parseByteIndex(value: string): number | null {
  const parsed = v.safeParse(byteIndexSchema, value);
  return parsed.success ? parsed.output : null;
}

function parseRangeHeader(header: string | null, size: number): ParsedRange {
  if (!header) {
    return null;
  }
  const parsed = v.safeParse(byteRangeHeaderSchema, header);
  if (!parsed.success) {
    return null;
  }
  const { start: startPart, end: endPart } = parsed.output;

  if (!startPart) {
    const suffix = parseByteIndex(endPart);
    if (suffix === null || suffix <= 0 || size === 0) {
      return "unsatisfiable";
    }
    const length = Math.min(suffix, size);
    return { offset: size - length, length };
  }

  const start = parseByteIndex(startPart);
  if (start === null || start >= size) {
    return "unsatisfiable";
  }
  if (!endPart) {
    return { offset: start, length: size - start };
  }

  const end = parseByteIndex(endPart);
  if (end === null || end < start) {
    return "unsatisfiable";
  }
  const clampedEnd = Math.min(end, size - 1);
  return { offset: start, length: clampedEnd - start + 1 };
}

function notModifiedResponse(etag: string): Response {
  return new Response(null, {
    status: 304,
    headers: {
      etag,
      "cache-control": IMAGE_CACHE_CONTROL,
    },
  });
}

/**
 * Streams an image object from a collection bucket with private caching,
 * ETag revalidation, and single-range support.
 */
export async function createImageResponse(
  bucket: ImageBucket,
  request: Request,
  key: string,
): Promise<Response> {
  if (!isImageKey(key)) {
    return badRequest("invalid_image_key", "The image key is invalid.");
  }

  const requestedWidth = new URL(request.url).searchParams.get("w");
  let objectKey = key;
  if (requestedWidth !== null) {
    const width = parseImageDerivativeWidth(requestedWidth);
    const derivativeKey = width ? createImageDerivativeKey(key, width) : null;
    if (!derivativeKey) {
      return badRequest("invalid_image_width", "The image width is invalid.");
    }
    objectKey = derivativeKey;
  }

  const ifNoneMatch = request.headers.get("if-none-match");
  const rangeHeader = request.headers.get("range");

  if (rangeHeader) {
    const head = await bucket.head(objectKey);
    if (!head) {
      return jsonErrorResponse(404, "not_found");
    }
    const headEtag = etagOf(head);
    if (etagMatches(ifNoneMatch, headEtag)) {
      return notModifiedResponse(headEtag);
    }

    const range = parseRangeHeader(rangeHeader, head.size);
    if (range === "unsatisfiable") {
      const response = jsonErrorResponse(416, "range_not_satisfiable");
      response.headers.set("content-range", `bytes */${head.size}`);
      return response;
    }
    if (range) {
      const object = await bucket.get(objectKey, { range });
      if (!object) {
        return jsonErrorResponse(404, "not_found");
      }
      const end = range.offset + range.length - 1;
      return new Response(object.body, {
        status: 206,
        headers: {
          etag: etagOf(object),
          "cache-control": IMAGE_CACHE_CONTROL,
          "content-type": imageContentType(object),
          "content-length": String(range.length),
          "content-range": `bytes ${range.offset}-${end}/${head.size}`,
          "accept-ranges": "bytes",
        },
      });
    }
  }

  const object = await bucket.get(objectKey);
  if (!object) {
    return jsonErrorResponse(404, "not_found");
  }
  const etag = etagOf(object);
  if (etagMatches(ifNoneMatch, etag)) {
    return notModifiedResponse(etag);
  }

  return new Response(object.body, {
    status: 200,
    headers: {
      etag,
      "cache-control": IMAGE_CACHE_CONTROL,
      "content-type": imageContentType(object),
      "content-length": String(object.size),
      "accept-ranges": "bytes",
    },
  });
}
