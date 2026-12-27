import { describe, expect, it } from "vite-plus/test";
import {
  createImageDerivativeKey,
  createImageKey,
  createUlid,
  deleteImage,
  getImage,
  IMAGE_CACHE_CONTROL,
  IMAGE_DERIVATIVE_WIDTHS,
  imageFromR2Object,
  isImageKey,
  listImages,
  listImagesPage,
  parseImageDerivativeKey,
  parseImageDerivativeWidth,
  parseImageKey,
  putImage,
  reverseTimestamp,
  updateImage,
} from "./index";

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const RANDOM = new Uint8Array(10).fill(0);
const JPEG_KEY_PATTERN = /^\d{13}-[0-9A-HJKMNP-TV-Z]{26}\.jpg$/;
const PNG_KEY_PATTERN = /^\d{13}-[0-9A-HJKMNP-TV-Z]{26}\.png$/;
const WEBP_KEY_PATTERN = /^\d{13}-[0-9A-HJKMNP-TV-Z]{26}\.webp$/;
const KEY_ULID_PATTERN = /-([0-9A-Z]{26})/;

function createObject(
  key: string,
  overrides: Partial<{
    size: number;
    etag: string;
    httpEtag: string;
    uploaded: Date;
    httpMetadata: R2HTTPMetadata;
    customMetadata: Record<string, string>;
    body: ReadableStream;
  }> = {},
): R2Object & { body?: ReadableStream } {
  return {
    key,
    size: 1024,
    etag: "etag-1",
    httpEtag: '"etag-1"',
    uploaded: new Date(NOW),
    httpMetadata:
      "httpMetadata" in overrides
        ? overrides.httpMetadata
        : {
            contentType: key.endsWith(".png")
              ? "image/png"
              : key.endsWith(".webp")
                ? "image/webp"
                : "image/jpeg",
          },
    customMetadata: overrides.customMetadata ?? {
      title: "Title",
      alt: "Alt",
      width: "640",
      height: "480",
      uploadedAt: new Date(NOW).toISOString(),
    },
    ...overrides,
  } as unknown as R2Object & { body?: ReadableStream };
}

describe("image keys", () => {
  it("creates newest-first reverse timestamp keys with ULIDs and MIME-derived extensions", () => {
    const older = createImageKey("image/jpeg", NOW, RANDOM);
    const newer = createImageKey("image/png", NOW + 1000, RANDOM);
    const newest = createImageKey("image/webp", NOW + 2000, RANDOM);

    expect(older).toMatch(JPEG_KEY_PATTERN);
    expect(newer).toMatch(PNG_KEY_PATTERN);
    expect(newest).toMatch(WEBP_KEY_PATTERN);
    expect(newest < newer).toBe(true);
    expect(older.startsWith(reverseTimestamp(NOW))).toBe(true);
    expect(newer < older).toBe(true);
    expect(createUlid(NOW, RANDOM)).toHaveLength(26);
    expect(createUlid(NOW, RANDOM)).toBe(createUlid(NOW, RANDOM));
    expect(createUlid(NOW + 1, RANDOM).slice(0, 10) > createUlid(NOW, RANDOM).slice(0, 10)).toBe(
      true,
    );
  });

  it("parses valid keys and rejects traversal or non-image keys", () => {
    const key = createImageKey("image/png", NOW, RANDOM);
    expect(parseImageKey(key)).toMatchObject({
      key,
      ulid: createUlid(NOW, RANDOM),
      extension: "png",
      contentType: "image/png",
    });
    expect(isImageKey(key)).toBe(true);

    const webpKey = createImageKey("image/webp", NOW, RANDOM);
    expect(parseImageKey(webpKey)).toMatchObject({
      extension: "webp",
      contentType: "image/webp",
    });
    expect(isImageKey(webpKey)).toBe(true);

    expect(isImageKey("_internal/invites/abc")).toBe(false);
    expect(isImageKey(`../${key}`)).toBe(false);
    expect(isImageKey(key.replace(".png", ".gif"))).toBe(false);
    expect(isImageKey(key.replace("-", "/"))).toBe(false);
    expect(
      isImageKey(key.replace(KEY_ULID_PATTERN, (_match, ulid: string) => `-${ulid.toLowerCase()}`)),
    ).toBe(false);
    expect(() => createImageKey("image/gif", NOW, RANDOM)).toThrow(RangeError);
  });

  it("reads metadata from R2 objects with safe fallbacks", () => {
    const key = createImageKey("image/png", NOW, RANDOM);
    const image = imageFromR2Object(
      createObject(key, {
        httpMetadata: undefined,
        customMetadata: { title: "T" },
      }),
    );
    expect(image).toMatchObject({
      key,
      title: "T",
      alt: "",
      width: 0,
      height: 0,
      uploadedAt: new Date(NOW).toISOString(),
      contentType: "image/png",
      size: 1024,
      etag: '"etag-1"',
      derivatives: [],
    });
  });

  it("creates, parses, and validates derivative keys and widths", () => {
    const key = createImageKey("image/jpeg", NOW, RANDOM);
    const derivativeKey = createImageDerivativeKey(key, 640);
    expect(derivativeKey).toBe(`_derivatives/${key}/640.webp`);
    expect(createImageDerivativeKey("../secret", 640)).toBeNull();
    expect(parseImageDerivativeWidth("320")).toBe(320);
    expect(parseImageDerivativeWidth("640")).toBe(640);
    expect(parseImageDerivativeWidth("500")).toBeNull();
    expect(parseImageDerivativeWidth("abc")).toBeNull();
    expect(parseImageDerivativeKey(derivativeKey)).toEqual({
      key: derivativeKey,
      originalKey: key,
      width: 640,
      contentType: "image/webp",
    });
    expect(parseImageDerivativeKey(`_derivatives/${key}/500.webp`)).toBeNull();
    expect(parseImageDerivativeKey(key)).toBeNull();
  });

  it("reads stored derivatives sorted and ignores malformed metadata", () => {
    const key = createImageKey("image/jpeg", NOW, RANDOM);
    const large = createImageDerivativeKey(key, 640)!;
    const small = createImageDerivativeKey(key, 320)!;
    const image = imageFromR2Object(
      createObject(key, {
        customMetadata: {
          title: "T",
          derivatives: JSON.stringify([
            { key: large, width: 640, contentType: "image/webp" },
            { key: small, width: 320, contentType: "image/webp" },
            { key: large, width: 640, contentType: "image/webp" },
            { key: "../bad", width: 320, contentType: "image/webp" },
          ]),
        },
      }),
    );
    expect(image.derivatives).toEqual([
      { key: small, width: 320, contentType: "image/webp" },
      { key: large, width: 640, contentType: "image/webp" },
    ]);

    const malformed = imageFromR2Object(
      createObject(key, { customMetadata: { derivatives: "not-json" } }),
    );
    expect(malformed.derivatives).toEqual([]);
  });
});

describe("image writes", () => {
  it("stores generated keys with immutable caching and custom metadata", async () => {
    const calls: {
      key: string;
      body: unknown;
      options: R2PutOptions | undefined;
    }[] = [];
    const bucket = {
      async put(key: string, body: unknown, options?: R2PutOptions): Promise<R2Object> {
        calls.push({ key, body, options });
        return createObject(key, { size: 3, etag: "stored-etag", httpEtag: '"stored-etag"' });
      },
    } as unknown as Pick<R2Bucket, "put">;

    const body = new Uint8Array([1, 2, 3]);
    const image = await putImage(bucket, {
      contentType: "image/jpeg",
      body,
      metadata: { title: "  My photo  ", alt: " A cat ", width: 640, height: 480 },
      nowMs: NOW,
      randomBytes: RANDOM,
    });

    const expectedKey = createImageKey("image/jpeg", NOW, RANDOM);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual({
      key: expectedKey,
      body,
      options: {
        httpMetadata: {
          contentType: "image/jpeg",
          cacheControl: IMAGE_CACHE_CONTROL,
        },
        customMetadata: {
          title: "My photo",
          alt: "A cat",
          width: "640",
          height: "480",
          uploadedAt: new Date(NOW).toISOString(),
          derivatives: "[]",
        },
      },
    });
    expect(image).toMatchObject({
      key: expectedKey,
      title: "My photo",
      alt: "A cat",
      width: 640,
      height: 480,
      uploadedAt: new Date(NOW).toISOString(),
      contentType: "image/jpeg",
      size: 3,
      etag: '"stored-etag"',
      derivatives: [],
    });
  });

  it("stores derivative objects before the original and records their keys in metadata", async () => {
    const calls: {
      key: string;
      body: unknown;
      options: R2PutOptions | undefined;
    }[] = [];
    const bucket = {
      async put(key: string, body: unknown, options?: R2PutOptions): Promise<R2Object> {
        calls.push({ key, body, options });
        return createObject(key, { size: 3, etag: "stored-etag", httpEtag: '"stored-etag"' });
      },
    } as unknown as Pick<R2Bucket, "put">;

    const originalBody = new Uint8Array([1, 2, 3]);
    const smallBody = new Uint8Array([4, 5]);
    const largeBody = new Uint8Array([6, 7, 8]);
    const image = await putImage(bucket, {
      contentType: "image/jpeg",
      body: originalBody,
      derivatives: [
        { width: 640, contentType: "image/webp", body: largeBody },
        { width: 320, contentType: "image/webp", body: smallBody },
      ],
      nowMs: NOW,
      randomBytes: RANDOM,
    });

    const originalKey = createImageKey("image/jpeg", NOW, RANDOM);
    const smallKey = createImageDerivativeKey(originalKey, 320)!;
    const largeKey = createImageDerivativeKey(originalKey, 640)!;
    expect(calls.map((call) => call.key)).toEqual([largeKey, smallKey, originalKey]);
    expect(calls[0]).toEqual({
      key: largeKey,
      body: largeBody,
      options: {
        httpMetadata: {
          contentType: "image/webp",
          cacheControl: IMAGE_CACHE_CONTROL,
        },
        customMetadata: { originalKey, width: "640" },
      },
    });
    expect(calls[2]?.options?.customMetadata?.derivatives).toBe(
      JSON.stringify([
        { key: smallKey, width: 320, contentType: "image/webp" },
        { key: largeKey, width: 640, contentType: "image/webp" },
      ]),
    );
    expect(image.derivatives).toEqual([
      { key: smallKey, width: 320, contentType: "image/webp" },
      { key: largeKey, width: 640, contentType: "image/webp" },
    ]);
  });

  it("rejects invalid metadata before writing", async () => {
    const put = () => {
      throw new Error("should not be called");
    };
    const bucket = { put } as unknown as Pick<R2Bucket, "put">;
    await expect(
      putImage(bucket, {
        contentType: "image/png",
        body: "",
        metadata: { width: 0 },
        nowMs: NOW,
      }),
    ).rejects.toBeInstanceOf(TypeError);
  });

  it("updates metadata in place while preserving the key, bytes, and original metadata", async () => {
    const key = createImageKey("image/jpeg", NOW, RANDOM);
    const bodyBytes = new Uint8Array([1, 2, 3]);
    const existing = {
      key,
      size: 3,
      etag: "etag-1",
      httpEtag: '"etag-1"',
      uploaded: new Date(NOW),
      httpMetadata: { contentType: "image/jpeg" },
      customMetadata: {
        title: "Old title",
        alt: "Old alt",
        width: "640",
        height: "480",
        uploadedAt: new Date(NOW).toISOString(),
      },
      async arrayBuffer() {
        return bodyBytes.buffer.slice(0);
      },
    } as unknown as R2ObjectBody;
    const puts: { key: string; body: unknown; options: R2PutOptions | undefined }[] = [];
    const bucket = {
      async get(requested: string) {
        if (requested !== key) {
          return null;
        }
        return existing;
      },
      async put(requested: string, body: unknown, options?: R2PutOptions) {
        puts.push({ key: requested, body, options });
        return createObject(requested, {
          customMetadata: options?.customMetadata,
          etag: "new-etag",
          httpEtag: '"new-etag"',
        });
      },
    } as unknown as Pick<R2Bucket, "get" | "put">;

    const updated = await updateImage(bucket, key, { metadata: { title: "  New title  " } });

    expect(puts).toHaveLength(1);
    expect(puts[0]?.key).toBe(key);
    expect(new Uint8Array(puts[0]?.body as ArrayBuffer)).toEqual(bodyBytes);
    expect(puts[0]?.options?.customMetadata).toEqual({
      title: "New title",
      alt: "Old alt",
      width: "640",
      height: "480",
      uploadedAt: new Date(NOW).toISOString(),
      derivatives: "[]",
    });
    expect(puts[0]?.options?.httpMetadata).toEqual({
      contentType: "image/jpeg",
      cacheControl: IMAGE_CACHE_CONTROL,
    });
    expect(updated).toMatchObject({
      key,
      title: "New title",
      alt: "Old alt",
      width: 640,
      height: 480,
      uploadedAt: new Date(NOW).toISOString(),
      contentType: "image/jpeg",
      etag: '"new-etag"',
      derivatives: [],
    });
  });

  it("returns null when updating an invalid or missing image key", async () => {
    const getCalls: string[] = [];
    const bucket = {
      async get(key: string) {
        getCalls.push(key);
        return null;
      },
      async put() {
        throw new Error("should not be called");
      },
    } as unknown as Pick<R2Bucket, "get" | "put">;

    await expect(
      updateImage(bucket, "../secret", { metadata: { title: "x" } }),
    ).resolves.toBeNull();
    expect(getCalls).toEqual([]);

    const key = createImageKey("image/jpeg", NOW, RANDOM);
    await expect(updateImage(bucket, key, { metadata: { title: "x" } })).resolves.toBeNull();
    expect(getCalls).toEqual([key]);
  });

  it("gets and deletes only keys matching the generated pattern", async () => {
    const key = createImageKey("image/jpeg", NOW, RANDOM);
    const object = createObject(key);
    const getCalls: string[] = [];
    const deleteCalls: (string | string[])[] = [];
    const bucket = {
      async get(requested: string) {
        getCalls.push(requested);
        return requested === key ? object : null;
      },
      async delete(requested: string | string[]) {
        deleteCalls.push(requested);
      },
    } as unknown as Pick<R2Bucket, "get" | "delete">;

    await expect(getImage(bucket, "../secret")).resolves.toBeNull();
    await expect(deleteImage(bucket, "_internal/invites/x")).resolves.toBe(false);
    expect(getCalls).toEqual([]);
    expect(deleteCalls).toEqual([]);

    await expect(getImage(bucket, key)).resolves.toBe(object);
    await expect(deleteImage(bucket, key)).resolves.toBe(true);
    expect(getCalls).toEqual([key]);
    expect(deleteCalls).toEqual([
      [key, ...IMAGE_DERIVATIVE_WIDTHS.map((width) => createImageDerivativeKey(key, width))],
    ]);
  });
});

describe("image listing", () => {
  it("uses cursor pagination, includes metadata, and skips internal markers", async () => {
    const key1 = createImageKey("image/png", NOW + 1000, RANDOM);
    const key2 = createImageKey("image/jpeg", NOW, RANDOM);
    const listCalls: R2ListOptions[] = [];
    const pages = [
      {
        objects: [createObject("_internal/invites/jti", { customMetadata: {} })],
        truncated: true as const,
        cursor: "cursor-1",
        delimitedPrefixes: [],
      },
      {
        objects: [createObject(key1), createObject(key2)],
        truncated: true as const,
        cursor: "cursor-2",
        delimitedPrefixes: [],
      },
    ];
    const bucket = {
      async list(options?: R2ListOptions) {
        listCalls.push(options ?? {});
        return pages.shift()!;
      },
    } as unknown as Pick<R2Bucket, "list">;

    const page = await listImages(bucket, { limit: 2 });

    expect(listCalls).toEqual([
      { limit: 2, include: ["customMetadata", "httpMetadata"] },
      { cursor: "cursor-1", limit: 2, include: ["customMetadata", "httpMetadata"] },
    ]);
    expect(page.items.map((item) => item.key)).toEqual([key1, key2]);
    expect(page.items[0]).toMatchObject({
      title: "Title",
      alt: "Alt",
      width: 640,
      height: 480,
      contentType: "image/png",
    });
    expect(page.nextCursor).toBe("cursor-2");
  });

  it("starts from an existing cursor and only returns null when R2 is not truncated", async () => {
    const key = createImageKey("image/jpeg", NOW, RANDOM);
    const listCalls: R2ListOptions[] = [];
    const bucket = {
      async list(options?: R2ListOptions) {
        listCalls.push(options ?? {});
        return {
          objects: [createObject(key)],
          truncated: false,
          delimitedPrefixes: [],
        } satisfies R2Objects;
      },
    } as unknown as Pick<R2Bucket, "list">;

    const page = await listImages(bucket, { cursor: "opaque-cursor" });

    expect(listCalls[0]).toMatchObject({ cursor: "opaque-cursor" });
    expect(page.items).toHaveLength(1);
    expect(page.nextCursor).toBeNull();
  });

  it("loops while truncated pages contain no image keys", async () => {
    const key = createImageKey("image/jpeg", NOW, RANDOM);
    const pages: R2Objects[] = [
      { objects: [], truncated: true, cursor: "c1", delimitedPrefixes: [] },
      {
        objects: [createObject("not-an-image")],
        truncated: true,
        cursor: "c2",
        delimitedPrefixes: [],
      },
      { objects: [createObject(key)], truncated: false, delimitedPrefixes: [] },
    ];
    const seenCursors: (string | undefined)[] = [];
    const bucket = {
      async list(options?: R2ListOptions) {
        seenCursors.push(options?.cursor);
        return pages.shift()!;
      },
    } as unknown as Pick<R2Bucket, "list">;

    const page = await listImages(bucket);
    expect(seenCursors).toEqual([undefined, "c1", "c2"]);
    expect(page.items.map((item) => item.key)).toEqual([key]);
    expect(page.nextCursor).toBeNull();
  });

  it("validates page limits", async () => {
    const bucket = {
      list: () => Promise.reject(new Error("should not be called")),
    } as unknown as Pick<R2Bucket, "list">;
    await expect(listImages(bucket, { limit: 0 })).rejects.toThrow(RangeError);
    await expect(listImages(bucket, { limit: 101 })).rejects.toThrow(RangeError);
  });

  it("walks cursor pages to resolve a numbered page and total pages", async () => {
    const key1 = createImageKey("image/png", NOW + 2000, RANDOM);
    const key2 = createImageKey("image/jpeg", NOW + 1000, RANDOM);
    const key3 = createImageKey("image/jpeg", NOW, RANDOM);
    const listCalls: R2ListOptions[] = [];
    const pages: R2Objects[] = [
      {
        objects: [createObject(key1), createObject(key2)],
        truncated: true,
        cursor: "cursor-2",
        delimitedPrefixes: [],
      },
      {
        objects: [createObject(key3)],
        truncated: false,
        delimitedPrefixes: [],
      },
    ];
    const bucket = {
      async list(options?: R2ListOptions) {
        listCalls.push(options ?? {});
        return pages.shift()!;
      },
    } as unknown as Pick<R2Bucket, "list">;

    const page = await listImagesPage(bucket, { page: 2, limit: 2 });

    expect(listCalls).toEqual([
      { limit: 2, include: ["customMetadata", "httpMetadata"] },
      { cursor: "cursor-2", limit: 2, include: ["customMetadata", "httpMetadata"] },
    ]);
    expect(page).toMatchObject({
      page: 2,
      totalPages: 2,
      hasPreviousPage: true,
      hasNextPage: false,
    });
    expect(page.items.map((item) => item.key)).toEqual([key3]);
  });

  it("returns first page navigation flags", async () => {
    const keys = [3, 2, 1].map((offset) => createImageKey("image/jpeg", NOW + offset, RANDOM));
    const pages: R2Objects[] = [
      {
        objects: [createObject(keys[0]!)],
        truncated: true,
        cursor: "c2",
        delimitedPrefixes: [],
      },
      {
        objects: [createObject(keys[1]!)],
        truncated: true,
        cursor: "c3",
        delimitedPrefixes: [],
      },
      {
        objects: [createObject(keys[2]!)],
        truncated: false,
        delimitedPrefixes: [],
      },
    ];
    const bucket = {
      async list() {
        return pages.shift()!;
      },
    } as unknown as Pick<R2Bucket, "list">;

    const first = await listImagesPage(bucket, { page: 1, limit: 1 });
    expect(first).toMatchObject({
      page: 1,
      totalPages: 3,
      hasPreviousPage: false,
      hasNextPage: true,
    });
    expect(first.items.map((item) => item.key)).toEqual([keys[0]]);
  });

  it("clamps pages beyond the end to the last page and handles empty buckets", async () => {
    const key = createImageKey("image/jpeg", NOW, RANDOM);
    const singleBucket = {
      async list() {
        return {
          objects: [createObject(key)],
          truncated: false,
          delimitedPrefixes: [],
        } satisfies R2Objects;
      },
    } as unknown as Pick<R2Bucket, "list">;

    const clamped = await listImagesPage(singleBucket, { page: 5, limit: 1 });
    expect(clamped).toMatchObject({
      page: 1,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    });
    expect(clamped.items.map((item) => item.key)).toEqual([key]);

    const emptyBucket = {
      async list() {
        return {
          objects: [],
          truncated: false,
          delimitedPrefixes: [],
        } satisfies R2Objects;
      },
    } as unknown as Pick<R2Bucket, "list">;
    const empty = await listImagesPage(emptyBucket);
    expect(empty).toMatchObject({
      items: [],
      page: 1,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    });
  });

  it("validates page numbers and limits", async () => {
    const bucket = {
      list: () => Promise.reject(new Error("should not be called")),
    } as unknown as Pick<R2Bucket, "list">;
    await expect(listImagesPage(bucket, { page: 0 })).rejects.toThrow(RangeError);
    await expect(listImagesPage(bucket, { page: 1.5 })).rejects.toThrow(RangeError);
    await expect(listImagesPage(bucket, { limit: 0 })).rejects.toThrow(RangeError);
    await expect(listImagesPage(bucket, { limit: 101 })).rejects.toThrow(RangeError);
  });
});
