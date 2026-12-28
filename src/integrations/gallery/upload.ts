import * as v from "valibot";
import { badRequest, jsonErrorResponse } from "@/utils/errors/responses";
import { generateImageDerivatives } from "./derivatives";
import { ADMIN_COLLECTION, MAX_IMAGE_SIZE_BYTES, PUBLIC_COLLECTION, putImage } from "./index";
import type { Collection, GalleryImage, ImageContentType } from "./index";

/**
 * Multipart fields, boundaries, and headers add overhead on top of the file
 * itself. Allow a small amount beyond the image limit so an oversized file can
 * still be rejected with a specific JSON error instead of an empty 413.
 */
export const MAX_IMAGE_UPLOAD_BODY_BYTES = MAX_IMAGE_SIZE_BYTES + 64 * 1024;
const MAX_IMAGE_METADATA_TEXT_LENGTH = 200;

const JPEG_MAGIC_BYTES = [0xff, 0xd8, 0xff] as const;
const PNG_MAGIC_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const WEBP_RIFF_MAGIC_BYTES = [0x52, 0x49, 0x46, 0x46] as const;
const WEBP_FORMAT_MAGIC_BYTES = [0x57, 0x45, 0x42, 0x50] as const;

const collectionSchema = v.picklist([PUBLIC_COLLECTION, ADMIN_COLLECTION]);

const contentLengthSchema = v.pipe(
  v.string(),
  v.regex(/^\d+$/),
  v.transform(Number),
  v.integer(),
  v.minValue(0),
);

const normalizedContentTypeSchema = v.pipe(
  v.string(),
  v.trim(),
  v.toLowerCase(),
  v.picklist(["image/jpeg", "image/png", "image/webp"]),
);

const uploadedFileSchema = v.custom<File>((value) => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<File>;
  return (
    typeof candidate.type === "string" &&
    typeof candidate.size === "number" &&
    typeof candidate.arrayBuffer === "function"
  );
}, "Expected an uploaded file");

const metadataTextSchema = v.pipe(
  v.string(),
  v.trim(),
  v.maxLength(MAX_IMAGE_METADATA_TEXT_LENGTH),
);

const dimensionSchema = v.pipe(
  v.string(),
  v.regex(/^\d+$/),
  v.transform(Number),
  v.integer(),
  v.minValue(1),
  v.maxValue(Number.MAX_SAFE_INTEGER),
);

const imageUpdateRecordSchema = v.custom<Record<string, unknown>>(
  (value) => typeof value === "object" && value !== null && !Array.isArray(value),
  "Expected a JSON object",
);

export interface ValidatedImageUpload {
  collection: Collection;
  file: File;
  contentType: ImageContentType;
  title: string;
  alt: string;
  width?: number;
  height?: number;
}

export function parseCollection(value: unknown): Collection | null {
  const parsed = v.safeParse(collectionSchema, value);
  return parsed.success ? parsed.output : null;
}

export function normalizeImageContentType(value: unknown): ImageContentType | null {
  const parsed = v.safeParse(normalizedContentTypeSchema, value);
  return parsed.success ? parsed.output : null;
}

function matchesAt(bytes: Uint8Array, signature: readonly number[], offset: number): boolean {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

export function hasImageMagicBytes(contentType: ImageContentType, bytes: Uint8Array): boolean {
  if (contentType === "image/jpeg") {
    return bytes.length >= JPEG_MAGIC_BYTES.length && matchesAt(bytes, JPEG_MAGIC_BYTES, 0);
  }
  if (contentType === "image/png") {
    return bytes.length >= PNG_MAGIC_BYTES.length && matchesAt(bytes, PNG_MAGIC_BYTES, 0);
  }
  return (
    bytes.length >= 12 &&
    matchesAt(bytes, WEBP_RIFF_MAGIC_BYTES, 0) &&
    matchesAt(bytes, WEBP_FORMAT_MAGIC_BYTES, 8)
  );
}

function parseMetadataText(value: unknown, field: "title" | "alt"): string {
  const parsed = v.safeParse(metadataTextSchema, value);
  if (!parsed.success) {
    const message =
      typeof value !== "string"
        ? `The ${field} field must be a string.`
        : `The ${field} field must be ${MAX_IMAGE_METADATA_TEXT_LENGTH} characters or fewer.`;
    throw badRequest(`invalid_${field}`, message);
  }
  return parsed.output;
}

function parseOptionalText(value: unknown, field: "title" | "alt"): string {
  if (value === undefined || value === null) {
    return "";
  }
  return parseMetadataText(value, field);
}

function parseOptionalDimension(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  const parsed = v.safeParse(dimensionSchema, value);
  if (!parsed.success) {
    throw badRequest("invalid_dimensions", "Image width and height must be positive integers.");
  }
  return parsed.output;
}

/**
 * Validates the non-binary fields of the admin upload multipart form. File
 * magic bytes are verified after the async `File.arrayBuffer()` read.
 */
export function parseUploadForm(value: Record<string, unknown>): ValidatedImageUpload {
  const collection = parseCollection(value.collection);
  if (!collection) {
    throw badRequest("invalid_collection", 'Collection must be "public" or "admin".');
  }

  const parsedFile = v.safeParse(uploadedFileSchema, value.file);
  if (!parsedFile.success) {
    throw badRequest("missing_file", "Provide an image file in the file field.");
  }
  const file = parsedFile.output;
  if (file.size === 0) {
    throw badRequest("empty_file", "The image file is empty.");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw jsonErrorResponse(413, "image_too_large", "Image files must be 10 MB or smaller.");
  }
  const contentType = normalizeImageContentType(file.type);
  if (!contentType) {
    throw badRequest("unsupported_image_type", "Only JPEG, PNG, and WebP images are supported.");
  }

  return {
    collection,
    file,
    contentType,
    title: parseOptionalText(value.title, "title"),
    alt: parseOptionalText(value.alt, "alt"),
    width: parseOptionalDimension(value.width),
    height: parseOptionalDimension(value.height),
  };
}

export interface ValidatedImageUpdate {
  title?: string;
  alt?: string;
}

/**
 * Validates a JSON metadata update for an existing image. Omitted fields keep
 * their current values; at least one field must be provided.
 */
export function parseImageUpdate(value: unknown): ValidatedImageUpdate {
  const parsed = v.safeParse(imageUpdateRecordSchema, value);
  if (!parsed.success) {
    throw badRequest("invalid_body", "Request body must be a JSON object.");
  }
  const record = parsed.output;
  const update: ValidatedImageUpdate = {};
  if (record.title !== undefined) {
    update.title = parseMetadataText(record.title, "title");
  }
  if (record.alt !== undefined) {
    update.alt = parseMetadataText(record.alt, "alt");
  }
  if (update.title === undefined && update.alt === undefined) {
    throw badRequest("invalid_update", "Provide a title or alt field to update.");
  }
  return update;
}

export async function readValidatedImageBytes(
  upload: Pick<ValidatedImageUpload, "file" | "contentType">,
): Promise<Uint8Array<ArrayBuffer>> {
  const bytes = new Uint8Array(await upload.file.arrayBuffer());
  if (bytes.byteLength === 0) {
    throw badRequest("empty_file", "The image file is empty.");
  }
  if (bytes.byteLength > MAX_IMAGE_SIZE_BYTES) {
    throw jsonErrorResponse(413, "image_too_large", "Image files must be 10 MB or smaller.");
  }
  if (!hasImageMagicBytes(upload.contentType, bytes)) {
    throw badRequest(
      "invalid_image_content",
      "The file content does not match a JPEG, PNG, or WebP image.",
    );
  }
  return bytes;
}

export function bucketForCollection<T>(
  env: { PUBLIC_BUCKET: T; ADMIN_BUCKET: T },
  collection: Collection,
): T {
  return collection === ADMIN_COLLECTION ? env.ADMIN_BUCKET : env.PUBLIC_BUCKET;
}

export function checkUploadContentLength(request: Request): Response | null {
  const contentLength = request.headers.get("content-length");
  if (contentLength === null) {
    return null;
  }
  const size = v.safeParse(contentLengthSchema, contentLength);
  if (size.success && size.output > MAX_IMAGE_UPLOAD_BODY_BYTES) {
    return jsonErrorResponse(413, "payload_too_large", "Request body is too large.");
  }
  return null;
}

export async function storeUploadedImage(
  env: {
    PUBLIC_BUCKET: Pick<R2Bucket, "put">;
    ADMIN_BUCKET: Pick<R2Bucket, "put">;
    IMAGES: Pick<ImagesBinding, "info" | "input">;
  },
  upload: ValidatedImageUpload,
): Promise<GalleryImage> {
  const bytes = await readValidatedImageBytes(upload);
  const processed = await generateImageDerivatives(env.IMAGES, bytes);
  const bucket = bucketForCollection(env, upload.collection);
  return putImage(bucket, {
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
}
