import * as v from "valibot";

export const PUBLIC_COLLECTION = "public" as const;
export const ADMIN_COLLECTION = "admin" as const;

export type Collection = typeof PUBLIC_COLLECTION | typeof ADMIN_COLLECTION;

export const DEFAULT_PAGE_SIZE = 24;
export const MAX_PAGE_SIZE = 100;
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
export const IMAGE_CACHE_CONTROL = "private, max-age=31536000, immutable";

export type ImageContentType = "image/jpeg" | "image/png";
export type ImageExtension = "jpg" | "png";

const CONTENT_TYPE_BY_EXTENSION: Record<ImageExtension, ImageContentType> = {
  jpg: "image/jpeg",
  png: "image/png",
};

const EXTENSION_BY_CONTENT_TYPE: Record<ImageContentType, ImageExtension> = {
  "image/jpeg": "jpg",
  "image/png": "png",
};

// The largest 13-digit timestamp; subtracting Date.now() yields a value that
// sorts newest-first when R2 lists keys lexicographically ascending.
const MAX_TIMESTAMP = 9_999_999_999_999;
const ULID_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const IMAGE_KEY_PATTERN = /^(\d{13})-([0-9A-HJKMNP-TV-Z]{26})\.(jpg|png)$/;
const LIST_INCLUDE = ["customMetadata", "httpMetadata"] as ("customMetadata" | "httpMetadata")[];

export interface ParsedImageKey {
  key: string;
  reverseTimestamp: string;
  ulid: string;
  extension: ImageExtension;
  contentType: ImageContentType;
}

export interface ImageMetadata {
  title: string;
  alt: string;
  width: number;
  height: number;
  uploadedAt: string;
}

export interface GalleryImage extends ImageMetadata {
  key: string;
  contentType: ImageContentType;
  size: number;
  etag: string;
}

export interface ImageMetadataInput {
  title?: string;
  alt?: string;
  width?: number;
  height?: number;
  uploadedAt?: string;
}

export type ImageBody = ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob;

export interface PutImageInput {
  contentType: ImageContentType;
  body: ImageBody;
  metadata?: ImageMetadataInput;
  nowMs?: number;
  randomBytes?: Uint8Array;
}

export interface ListImagesOptions {
  cursor?: string | null;
  limit?: number;
}

export interface ImagePage {
  items: GalleryImage[];
  nextCursor: string | null;
}

export interface ListImagesPageOptions {
  page?: number;
  limit?: number;
}

export interface PaginatedImages {
  items: GalleryImage[];
  page: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

const metadataInputSchema = v.object({
  title: v.optional(v.pipe(v.string(), v.trim())),
  alt: v.optional(v.pipe(v.string(), v.trim())),
  width: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))),
  height: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))),
  uploadedAt: v.optional(v.pipe(v.string(), v.isoDateTime())),
});

export function reverseTimestamp(nowMs = Date.now()): string {
  if (!Number.isInteger(nowMs) || nowMs < 0 || nowMs > MAX_TIMESTAMP) {
    throw new RangeError("Timestamp must be an integer between 0 and 9999999999999");
  }
  return String(MAX_TIMESTAMP - nowMs).padStart(13, "0");
}

function encodeUlidTime(nowMs: number): string {
  let value = BigInt(nowMs);
  let encoded = "";
  for (let i = 0; i < 10; i++) {
    encoded = ULID_ALPHABET[Number(value & 31n)] + encoded;
    value >>= 5n;
  }
  return encoded;
}

function encodeUlidRandomBytes(bytes: Uint8Array): string {
  if (bytes.length !== 10) {
    throw new RangeError("ULID randomness must be exactly 10 bytes");
  }
  let buffer = 0;
  let bits = 0;
  let encoded = "";
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      encoded += ULID_ALPHABET[(buffer >>> bits) & 31];
    }
  }
  return encoded;
}

export function createUlid(nowMs = Date.now(), randomBytes?: Uint8Array): string {
  if (!Number.isInteger(nowMs) || nowMs < 0 || nowMs > 2 ** 48 - 1) {
    throw new RangeError("ULID timestamp must be a 48-bit unsigned integer");
  }
  const bytes = randomBytes ?? crypto.getRandomValues(new Uint8Array(10));
  return encodeUlidTime(nowMs) + encodeUlidRandomBytes(bytes);
}

export function extensionForContentType(contentType: string): ImageExtension {
  if (contentType === "image/jpeg" || contentType === "image/png") {
    return EXTENSION_BY_CONTENT_TYPE[contentType];
  }
  throw new RangeError(`Unsupported image content type: ${contentType}`);
}

export function contentTypeForExtension(extension: ImageExtension): ImageContentType {
  return CONTENT_TYPE_BY_EXTENSION[extension];
}

function normalizeImageContentType(value: string | undefined): ImageContentType | null {
  return value === "image/jpeg" || value === "image/png" ? value : null;
}

export function createImageKey(
  contentType: string,
  nowMs = Date.now(),
  randomBytes?: Uint8Array,
): string {
  const extension = extensionForContentType(contentType);
  return `${reverseTimestamp(nowMs)}-${createUlid(nowMs, randomBytes)}.${extension}`;
}

export function parseImageKey(key: string): ParsedImageKey | null {
  const match = IMAGE_KEY_PATTERN.exec(key);
  if (!match) {
    return null;
  }
  const extension = match[3] as ImageExtension;
  return {
    key,
    reverseTimestamp: match[1],
    ulid: match[2],
    extension,
    contentType: CONTENT_TYPE_BY_EXTENSION[extension],
  };
}

export function isImageKey(key: string): boolean {
  return IMAGE_KEY_PATTERN.test(key);
}

function parseDimension(value: string | undefined): number {
  if (!value) {
    return 0;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
}

function etagOf(object: Pick<R2Object, "httpEtag" | "etag">): string {
  return object.httpEtag || (object.etag ? `"${object.etag}"` : "");
}

export function serializeImageMetadata(metadata: ImageMetadata): Record<string, string> {
  return {
    title: metadata.title,
    alt: metadata.alt,
    width: String(metadata.width),
    height: String(metadata.height),
    uploadedAt: metadata.uploadedAt,
  };
}

export function readImageMetadata(
  object: Pick<R2Object, "customMetadata" | "uploaded">,
): ImageMetadata {
  const custom = object.customMetadata ?? {};
  const uploadedAt =
    custom.uploadedAt ??
    (object.uploaded instanceof Date && !Number.isNaN(object.uploaded.getTime())
      ? object.uploaded.toISOString()
      : "");
  return {
    title: custom.title ?? "",
    alt: custom.alt ?? "",
    width: parseDimension(custom.width),
    height: parseDimension(custom.height),
    uploadedAt,
  };
}

export function imageFromR2Object(object: R2Object): GalleryImage {
  const parsed = parseImageKey(object.key);
  const contentType =
    normalizeImageContentType(object.httpMetadata?.contentType) ??
    parsed?.contentType ??
    "image/jpeg";
  return {
    key: object.key,
    ...readImageMetadata(object),
    contentType,
    size: object.size ?? 0,
    etag: etagOf(object),
  };
}

export async function putImage(
  bucket: Pick<R2Bucket, "put">,
  input: PutImageInput,
): Promise<GalleryImage> {
  const parsedMetadata = v.safeParse(metadataInputSchema, input.metadata ?? {});
  if (!parsedMetadata.success) {
    throw new TypeError("Invalid image metadata");
  }

  const nowMs = input.nowMs ?? Date.now();
  const metadata: ImageMetadata = {
    title: parsedMetadata.output.title ?? "",
    alt: parsedMetadata.output.alt ?? "",
    width: parsedMetadata.output.width ?? 0,
    height: parsedMetadata.output.height ?? 0,
    uploadedAt: parsedMetadata.output.uploadedAt ?? new Date(nowMs).toISOString(),
  };
  const key = createImageKey(input.contentType, nowMs, input.randomBytes);
  const object = await bucket.put(key, input.body, {
    httpMetadata: {
      contentType: input.contentType,
      cacheControl: IMAGE_CACHE_CONTROL,
    },
    customMetadata: serializeImageMetadata(metadata),
  });

  return {
    key,
    ...metadata,
    contentType: input.contentType,
    size: object.size ?? 0,
    etag: etagOf(object),
  };
}

export interface UpdateImageInput {
  metadata?: {
    title?: string;
    alt?: string;
  };
}

const metadataUpdateSchema = v.object({
  title: v.optional(v.pipe(v.string(), v.trim())),
  alt: v.optional(v.pipe(v.string(), v.trim())),
});

/**
 * Updates an image's editable metadata in place while preserving its key,
 * ordering, dimensions, upload time, and image bytes.
 */
export async function updateImage(
  bucket: Pick<R2Bucket, "get" | "put">,
  key: string,
  input: UpdateImageInput,
): Promise<GalleryImage | null> {
  if (!isImageKey(key)) {
    return null;
  }
  const parsedMetadata = v.safeParse(metadataUpdateSchema, input.metadata ?? {});
  if (!parsedMetadata.success) {
    throw new TypeError("Invalid image metadata");
  }

  const existing = await bucket.get(key);
  if (!existing) {
    return null;
  }

  const current = readImageMetadata(existing);
  const metadata: ImageMetadata = {
    ...current,
    title: parsedMetadata.output.title ?? current.title,
    alt: parsedMetadata.output.alt ?? current.alt,
  };
  const parsedKey = parseImageKey(key)!;
  const contentType =
    normalizeImageContentType(existing.httpMetadata?.contentType) ?? parsedKey.contentType;
  const body = await existing.arrayBuffer();
  const stored = await bucket.put(key, body, {
    httpMetadata: {
      ...existing.httpMetadata,
      contentType,
      cacheControl: IMAGE_CACHE_CONTROL,
    },
    customMetadata: serializeImageMetadata(metadata),
  });

  return {
    key,
    ...metadata,
    contentType,
    size: stored.size ?? existing.size ?? body.byteLength,
    etag: etagOf(stored) || etagOf(existing),
  };
}

export async function getImage(
  bucket: Pick<R2Bucket, "get">,
  key: string,
  options?: R2GetOptions,
): Promise<R2ObjectBody | null> {
  if (!isImageKey(key)) {
    return null;
  }
  return bucket.get(key, options);
}

export async function deleteImage(bucket: Pick<R2Bucket, "delete">, key: string): Promise<boolean> {
  if (!isImageKey(key)) {
    return false;
  }
  await bucket.delete(key);
  return true;
}

/**
 * Moves an image between collections with a cross-bucket read → put → delete.
 * The key (and therefore ordering/metadata) is preserved.
 */
export async function moveImage(
  source: Pick<R2Bucket, "get" | "delete">,
  destination: Pick<R2Bucket, "put">,
  key: string,
): Promise<GalleryImage | null> {
  const parsedKey = isImageKey(key) ? parseImageKey(key) : null;
  if (!parsedKey) {
    return null;
  }
  const object = await source.get(key);
  if (!object) {
    return null;
  }

  const metadata = readImageMetadata(object);
  const contentType =
    normalizeImageContentType(object.httpMetadata?.contentType) ?? parsedKey.contentType;
  const stored = await destination.put(key, object.body, {
    httpMetadata: {
      ...object.httpMetadata,
      contentType,
      cacheControl: IMAGE_CACHE_CONTROL,
    },
    customMetadata: serializeImageMetadata(metadata),
  });
  await source.delete(key);

  return {
    key,
    ...metadata,
    contentType,
    size: stored.size ?? object.size ?? 0,
    etag: etagOf(stored) || etagOf(object),
  };
}

export async function listImages(
  bucket: Pick<R2Bucket, "list">,
  options: ListImagesOptions = {},
): Promise<ImagePage> {
  const limit = options.limit ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    throw new RangeError(`Page limit must be an integer between 1 and ${MAX_PAGE_SIZE}`);
  }

  let cursor = options.cursor || undefined;
  while (true) {
    const result = await bucket.list({
      ...(cursor ? { cursor } : {}),
      limit,
      include: LIST_INCLUDE,
    });

    const items: GalleryImage[] = [];
    for (const object of result.objects) {
      if (isImageKey(object.key)) {
        items.push(imageFromR2Object(object));
      }
    }

    if (items.length > 0) {
      return {
        items,
        nextCursor: result.truncated ? result.cursor : null,
      };
    }

    if (!result.truncated) {
      return { items, nextCursor: null };
    }

    // Metadata inclusion or internal marker keys can make a page empty even
    // though more objects remain. Continue until a page yields an item.
    cursor = result.cursor;
  }
}

/**
 * Resolves a 1-based page number by walking R2's forward-only cursor pages.
 * Scanning the remaining cursors also gives the total page count needed for
 * numbered page links. Out-of-range pages clamp to the last page.
 */
export async function listImagesPage(
  bucket: Pick<R2Bucket, "list">,
  options: ListImagesPageOptions = {},
): Promise<PaginatedImages> {
  const limit = options.limit ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    throw new RangeError(`Page limit must be an integer between 1 and ${MAX_PAGE_SIZE}`);
  }
  const requestedPage = options.page ?? 1;
  if (!Number.isInteger(requestedPage) || requestedPage < 1) {
    throw new RangeError("Page must be a positive integer");
  }

  let cursor: string | null = null;
  let currentPage = 1;
  let requestedItems: GalleryImage[] | null = null;
  let lastItems: GalleryImage[] = [];

  while (true) {
    const result = await listImages(bucket, { cursor, limit });
    lastItems = result.items;
    if (currentPage === requestedPage) {
      requestedItems = result.items;
    }
    if (!result.nextCursor) {
      break;
    }
    cursor = result.nextCursor;
    currentPage++;
  }

  const totalPages = currentPage;
  const page = Math.min(requestedPage, totalPages);
  return {
    items: requestedItems ?? lastItems,
    page,
    totalPages,
    hasPreviousPage: page > 1,
    hasNextPage: page < totalPages,
  };
}
