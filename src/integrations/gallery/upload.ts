import { badRequest, jsonErrorResponse } from "@/utils/errors/responses";
import {
  ADMIN_COLLECTION,
  MAX_IMAGE_SIZE_BYTES,
  PUBLIC_COLLECTION,
  type Collection,
  type ImageContentType,
} from "./index";

/**
 * Multipart fields, boundaries, and headers add overhead on top of the file
 * itself. Allow a small amount beyond the image limit so an oversized file can
 * still be rejected with a specific JSON error instead of an empty 413.
 */
export const MAX_IMAGE_UPLOAD_BODY_BYTES = MAX_IMAGE_SIZE_BYTES + 64 * 1024;
export const MAX_IMAGE_METADATA_TEXT_LENGTH = 200;

const JPEG_MAGIC_BYTES = [0xff, 0xd8, 0xff] as const;
const PNG_MAGIC_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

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
  return value === PUBLIC_COLLECTION || value === ADMIN_COLLECTION ? value : null;
}

export function normalizeImageContentType(value: unknown): ImageContentType | null {
  if (typeof value !== "string") {
    return null;
  }
  const contentType = value.trim().toLowerCase();
  return contentType === "image/jpeg" || contentType === "image/png" ? contentType : null;
}

export function hasImageMagicBytes(contentType: ImageContentType, bytes: Uint8Array): boolean {
  const signature = contentType === "image/jpeg" ? JPEG_MAGIC_BYTES : PNG_MAGIC_BYTES;
  if (bytes.length < signature.length) {
    return false;
  }
  return signature.every((byte, index) => bytes[index] === byte);
}

function isUploadedFile(value: unknown): value is File {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Partial<File>;
  return (
    typeof candidate.type === "string" &&
    typeof candidate.size === "number" &&
    typeof candidate.arrayBuffer === "function"
  );
}

function parseMetadataText(value: unknown, field: "title" | "alt"): string {
  if (typeof value !== "string") {
    throw badRequest(`invalid_${field}`, `The ${field} field must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > MAX_IMAGE_METADATA_TEXT_LENGTH) {
    throw badRequest(
      `invalid_${field}`,
      `The ${field} field must be ${MAX_IMAGE_METADATA_TEXT_LENGTH} characters or fewer.`,
    );
  }
  return trimmed;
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
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw badRequest("invalid_dimensions", "Image width and height must be positive integers.");
  }
  const dimension = Number(value);
  if (!Number.isSafeInteger(dimension) || dimension < 1) {
    throw badRequest("invalid_dimensions", "Image width and height must be positive integers.");
  }
  return dimension;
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

  const file = value.file;
  if (!isUploadedFile(file)) {
    throw badRequest("missing_file", "Provide an image file in the file field.");
  }
  if (file.size === 0) {
    throw badRequest("empty_file", "The image file is empty.");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw jsonErrorResponse(413, "image_too_large", "Image files must be 10 MB or smaller.");
  }
  const contentType = normalizeImageContentType(file.type);
  if (!contentType) {
    throw badRequest("unsupported_image_type", "Only JPEG and PNG images are supported.");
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
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw badRequest("invalid_body", "Request body must be a JSON object.");
  }
  const record = value as Record<string, unknown>;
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
): Promise<Uint8Array> {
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
      "The file content does not match a JPEG or PNG image.",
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
