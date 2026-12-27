import * as v from "valibot";

export const PUBLIC_COLLECTION = "public" as const;
export const ADMIN_COLLECTION = "admin" as const;

export type Collection = typeof PUBLIC_COLLECTION | typeof ADMIN_COLLECTION;

const DEFAULT_PAGE_SIZE = 24;
export const MAX_PAGE_SIZE = 100;
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
// Keep authenticated media out of shared caches and limit how long a browser
// keeps it after a guest invitation or admin session expires.
export const IMAGE_CACHE_CONTROL = "private, max-age=3600, immutable";

export const IMAGE_DERIVATIVE_WIDTHS = [320, 640, 960, 1280] as const;
export type ImageDerivativeWidth = (typeof IMAGE_DERIVATIVE_WIDTHS)[number];

export type ImageContentType = "image/jpeg" | "image/png" | "image/webp";
export type ImageDerivativeContentType = "image/webp";
type ImageExtension = "jpg" | "png" | "webp";

const CONTENT_TYPE_BY_EXTENSION: Record<ImageExtension, ImageContentType> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const EXTENSION_BY_CONTENT_TYPE: Record<ImageContentType, ImageExtension> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// The largest 13-digit timestamp; subtracting Date.now() yields a value that
// sorts newest-first when R2 lists keys lexicographically ascending.
const MAX_TIMESTAMP = 9_999_999_999_999;
const ULID_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const IMAGE_KEY_PATTERN = /^(\d{13})-([0-9A-HJKMNP-TV-Z]{26})\.(jpg|png|webp)$/;
const DERIVATIVES_PREFIX = "_derivatives/";
const IMAGE_DERIVATIVE_KEY_PATTERN =
  /^_derivatives\/((\d{13})-([0-9A-HJKMNP-TV-Z]{26})\.(?:jpg|png|webp))\/(320|640|960|1280)\.webp$/;
const LIST_INCLUDE = ["customMetadata", "httpMetadata"] as ("customMetadata" | "httpMetadata")[];

export interface ParsedImageKey {
  key: string;
  reverseTimestamp: string;
  ulid: string;
  extension: ImageExtension;
  contentType: ImageContentType;
}

interface ImageDerivative {
  key: string;
  width: ImageDerivativeWidth;
  contentType: ImageDerivativeContentType;
}

export interface ParsedImageDerivativeKey extends ImageDerivative {
  originalKey: string;
}

const imageContentTypeSchema = v.picklist(["image/jpeg", "image/png", "image/webp"]);
const imageDerivativeContentTypeSchema = v.picklist(["image/webp"]);
const imageDerivativeWidthSchema = v.picklist(IMAGE_DERIVATIVE_WIDTHS);
const derivativeWidthInputSchema = v.pipe(
  v.string(),
  v.regex(/^\d+$/),
  v.transform(Number),
  imageDerivativeWidthSchema,
);

const imageDerivativeKeyStringSchema = v.pipe(v.string(), v.regex(IMAGE_DERIVATIVE_KEY_PATTERN));

const imageDerivativeKeySchema = v.pipe(
  imageDerivativeKeyStringSchema,
  v.transform((key): ParsedImageDerivativeKey => {
    const match = IMAGE_DERIVATIVE_KEY_PATTERN.exec(key);
    if (!match) {
      throw new TypeError("Image derivative key does not match the expected pattern");
    }
    const [, originalKey, , , width] = match;
    return {
      key,
      originalKey,
      width: v.parse(imageDerivativeWidthSchema, Number(width)),
      contentType: "image/webp",
    };
  }),
);

const imageDerivativeSchema = v.object({
  key: imageDerivativeKeyStringSchema,
  width: imageDerivativeWidthSchema,
  contentType: imageDerivativeContentTypeSchema,
});

const imageKeySchema = v.pipe(
  v.string(),
  v.regex(IMAGE_KEY_PATTERN),
  v.transform((key): ParsedImageKey => {
    const match = IMAGE_KEY_PATTERN.exec(key);
    if (!match) {
      throw new TypeError("Image key does not match the expected pattern");
    }
    const [, reverseTimestamp, ulid, extension] = match;
    const parsedExtension = v.parse(v.picklist(["jpg", "png", "webp"]), extension);
    return {
      key,
      reverseTimestamp,
      ulid,
      extension: parsedExtension,
      contentType: CONTENT_TYPE_BY_EXTENSION[parsedExtension],
    };
  }),
);

const dimensionSchema = v.pipe(
  v.string(),
  v.regex(/^\d+$/),
  v.transform(Number),
  v.integer(),
  v.minValue(1),
  v.maxValue(Number.MAX_SAFE_INTEGER),
);

const timestampSchema = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(MAX_TIMESTAMP));
const ulidTimestampSchema = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(2 ** 48 - 1));
const pageLimitSchema = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_PAGE_SIZE));
const pageNumberSchema = v.pipe(v.number(), v.integer(), v.minValue(1));

interface ImageMetadata {
  title: string;
  alt: string;
  width: number;
  height: number;
  uploadedAt: string;
  derivatives: ImageDerivative[];
}

export interface GalleryImage extends ImageMetadata {
  key: string;
  contentType: ImageContentType;
  size: number;
  etag: string;
}

interface ImageMetadataInput {
  title?: string;
  alt?: string;
  width?: number;
  height?: number;
  uploadedAt?: string;
}

type ImageBody = ReadableStream | ArrayBuffer | ArrayBufferView | string | null | Blob;

export interface ImageDerivativeUpload {
  width: ImageDerivativeWidth;
  contentType: ImageDerivativeContentType;
  body: ImageBody;
}

export interface PutImageInput {
  contentType: ImageContentType;
  body: ImageBody;
  derivatives?: ImageDerivativeUpload[];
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
  const parsed = v.safeParse(timestampSchema, nowMs);
  if (!parsed.success) {
    throw new RangeError("Timestamp must be an integer between 0 and 9999999999999");
  }
  return String(MAX_TIMESTAMP - parsed.output).padStart(13, "0");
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
  const parsed = v.safeParse(ulidTimestampSchema, nowMs);
  if (!parsed.success) {
    throw new RangeError("ULID timestamp must be a 48-bit unsigned integer");
  }
  const bytes = randomBytes ?? crypto.getRandomValues(new Uint8Array(10));
  return encodeUlidTime(parsed.output) + encodeUlidRandomBytes(bytes);
}

function extensionForContentType(contentType: string): ImageExtension {
  const parsed = v.safeParse(imageContentTypeSchema, contentType);
  if (!parsed.success) {
    throw new RangeError(`Unsupported image content type: ${contentType}`);
  }
  return EXTENSION_BY_CONTENT_TYPE[parsed.output];
}

function normalizeImageContentType(value: unknown): ImageContentType | null {
  const parsed = v.safeParse(imageContentTypeSchema, value);
  return parsed.success ? parsed.output : null;
}

export function createImageKey(
  contentType: string,
  nowMs = Date.now(),
  randomBytes?: Uint8Array,
): string {
  const extension = extensionForContentType(contentType);
  return `${reverseTimestamp(nowMs)}-${createUlid(nowMs, randomBytes)}.${extension}`;
}

export function parseImageKey(value: unknown): ParsedImageKey | null {
  const parsed = v.safeParse(imageKeySchema, value);
  return parsed.success ? parsed.output : null;
}

export function isImageKey(value: unknown): value is string {
  return v.safeParse(imageKeySchema, value).success;
}

export function parseImageDerivativeWidth(value: unknown): ImageDerivativeWidth | null {
  const parsed = v.safeParse(derivativeWidthInputSchema, value);
  return parsed.success ? parsed.output : null;
}

export function parseImageDerivativeKey(value: unknown): ParsedImageDerivativeKey | null {
  const parsed = v.safeParse(imageDerivativeKeySchema, value);
  return parsed.success ? parsed.output : null;
}

export function createImageDerivativeKey(
  originalKey: string,
  width: ImageDerivativeWidth,
  contentType: ImageDerivativeContentType = "image/webp",
): string | null {
  if (!isImageKey(originalKey)) {
    return null;
  }
  const extension = contentType === "image/webp" ? "webp" : null;
  if (!extension) {
    return null;
  }
  return `${DERIVATIVES_PREFIX}${originalKey}/${width}.${extension}`;
}

function parseDimension(value: string | undefined): number {
  if (!value) {
    return 0;
  }
  const parsed = v.safeParse(dimensionSchema, value);
  return parsed.success ? parsed.output : 0;
}

function etagOf(object: Pick<R2Object, "httpEtag" | "etag">): string {
  return object.httpEtag || (object.etag ? `"${object.etag}"` : "");
}

function serializeImageMetadata(metadata: ImageMetadata): Record<string, string> {
  return {
    title: metadata.title,
    alt: metadata.alt,
    width: String(metadata.width),
    height: String(metadata.height),
    uploadedAt: metadata.uploadedAt,
    derivatives: JSON.stringify(metadata.derivatives),
  };
}

function parseStoredDerivatives(value: string | undefined): ImageDerivative[] {
  if (!value) {
    return [];
  }
  let parsedValue: unknown;
  try {
    parsedValue = JSON.parse(value);
  } catch {
    return [];
  }
  const parsed = v.safeParse(v.array(v.unknown()), parsedValue);
  if (!parsed.success) {
    return [];
  }
  const byWidth = new Map<ImageDerivativeWidth, ImageDerivative>();
  for (const item of parsed.output) {
    const derivative = v.safeParse(imageDerivativeSchema, item);
    if (derivative.success) {
      byWidth.set(derivative.output.width, derivative.output);
    }
  }
  return [...byWidth.values()].sort((a, b) => a.width - b.width);
}

function readImageMetadata(object: Pick<R2Object, "customMetadata" | "uploaded">): ImageMetadata {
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
    derivatives: parseStoredDerivatives(custom.derivatives),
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
  const key = createImageKey(input.contentType, nowMs, input.randomBytes);

  const derivativesByWidth = new Map<ImageDerivativeWidth, ImageDerivative>();
  for (const derivative of input.derivatives ?? []) {
    if (derivativesByWidth.has(derivative.width)) {
      throw new TypeError("Duplicate image derivative width");
    }
    if (derivative.width <= 0) {
      throw new TypeError("Invalid image derivative width");
    }
    const derivativeKey = createImageDerivativeKey(key, derivative.width, derivative.contentType);
    if (!derivativeKey) {
      throw new TypeError("Invalid image derivative key");
    }
    await bucket.put(derivativeKey, derivative.body, {
      httpMetadata: {
        contentType: derivative.contentType,
        cacheControl: IMAGE_CACHE_CONTROL,
      },
      customMetadata: {
        originalKey: key,
        width: String(derivative.width),
      },
    });
    derivativesByWidth.set(derivative.width, {
      key: derivativeKey,
      width: derivative.width,
      contentType: derivative.contentType,
    });
  }
  const derivatives = [...derivativesByWidth.values()].sort((a, b) => a.width - b.width);

  const metadata: ImageMetadata = {
    title: parsedMetadata.output.title ?? "",
    alt: parsedMetadata.output.alt ?? "",
    width: parsedMetadata.output.width ?? 0,
    height: parsedMetadata.output.height ?? 0,
    uploadedAt: parsedMetadata.output.uploadedAt ?? new Date(nowMs).toISOString(),
    derivatives,
  };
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
  const parsedKey = parseImageKey(key);
  if (!parsedKey) {
    return null;
  }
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
  const derivativeKeys = IMAGE_DERIVATIVE_WIDTHS.flatMap((width) => {
    const derivativeKey = createImageDerivativeKey(key, width);
    return derivativeKey ? [derivativeKey] : [];
  });
  await bucket.delete([key, ...derivativeKeys]);
  return true;
}

export async function listImages(
  bucket: Pick<R2Bucket, "list">,
  options: ListImagesOptions = {},
): Promise<ImagePage> {
  const parsedLimit = v.safeParse(pageLimitSchema, options.limit ?? DEFAULT_PAGE_SIZE);
  if (!parsedLimit.success) {
    throw new RangeError(`Page limit must be an integer between 1 and ${MAX_PAGE_SIZE}`);
  }
  const limit = parsedLimit.output;

  let cursor = options.cursor || undefined;
  while (true) {
    const result = await bucket.list({
      ...(cursor ? { cursor } : null),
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
  const parsedLimit = v.safeParse(pageLimitSchema, options.limit ?? DEFAULT_PAGE_SIZE);
  if (!parsedLimit.success) {
    throw new RangeError(`Page limit must be an integer between 1 and ${MAX_PAGE_SIZE}`);
  }
  const parsedPage = v.safeParse(pageNumberSchema, options.page ?? 1);
  if (!parsedPage.success) {
    throw new RangeError("Page must be a positive integer");
  }
  const limit = parsedLimit.output;
  const requestedPage = parsedPage.output;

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
