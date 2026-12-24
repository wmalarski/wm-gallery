import { describe, expect, it } from "vite-plus/test";
import {
  createImageKey,
  createUlid,
  deleteImage,
  getImage,
  IMAGE_CACHE_CONTROL,
  imageFromR2Object,
  isImageKey,
  listImages,
  listImagesPage,
  moveImage,
  parseImageKey,
  putImage,
  reverseTimestamp,
  updateImage,
} from "./index";

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const RANDOM = new Uint8Array(10).fill(0);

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

    expect(older).toMatch(/^\d{13}-[0-9A-HJKMNP-TV-Z]{26}\.jpg$/);
    expect(newer).toMatch(/^\d{13}-[0-9A-HJKMNP-TV-Z]{26}\.png$/);
    expect(newest).toMatch(/^\d{13}-[0-9A-HJKMNP-TV-Z]{26}\.webp$/);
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
      isImageKey(
        key.replace(/-([0-9A-Z]{26})/, (_match, ulid: string) => `-${ulid.toLowerCase()}`),
      ),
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
    });
  });
});

describe("image writes", () => {
  it("stores generated keys with immutable caching and custom metadata", async () => {
    const calls: Array<{
      key: string;
      body: unknown;
      options: R2PutOptions | undefined;
    }> = [];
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
    });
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
    const puts: Array<{ key: string; body: unknown; options: R2PutOptions | undefined }> = [];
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
    const calls: string[] = [];
    const bucket = {
      async get(requested: string) {
        calls.push(`get:${requested}`);
        return requested === key ? object : null;
      },
      async delete(requested: string) {
        calls.push(`delete:${requested}`);
      },
    } as unknown as Pick<R2Bucket, "get" | "delete">;

    await expect(getImage(bucket, "../secret")).resolves.toBeNull();
    await expect(deleteImage(bucket, "_internal/invites/x")).resolves.toBe(false);
    expect(calls).toEqual([]);

    await expect(getImage(bucket, key)).resolves.toBe(object);
    await expect(deleteImage(bucket, key)).resolves.toBe(true);
    expect(calls).toEqual([`get:${key}`, `delete:${key}`]);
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
    const seenCursors: Array<string | undefined> = [];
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

describe("moving images", () => {
  it("copies the object and metadata before deleting the source", async () => {
    const key = createImageKey("image/jpeg", NOW, RANDOM);
    const events: string[] = [];
    const body = new ReadableStream();
    const sourceObject = createObject(key, { body });
    const source = {
      async get() {
        events.push("get");
        return sourceObject;
      },
      async delete(requested: string) {
        events.push(`delete:${requested}`);
      },
    } as unknown as Pick<R2Bucket, "get" | "delete">;
    const destination = {
      async put(requested: string, putBody: unknown, options?: R2PutOptions) {
        events.push(`put:${requested}`);
        expect(putBody).toBe(body);
        expect(options).toMatchObject({
          httpMetadata: {
            contentType: "image/jpeg",
            cacheControl: IMAGE_CACHE_CONTROL,
          },
          customMetadata: {
            title: "Title",
            alt: "Alt",
            width: "640",
            height: "480",
            uploadedAt: new Date(NOW).toISOString(),
          },
        });
        return createObject(requested, { size: 2048 });
      },
    } as unknown as Pick<R2Bucket, "put">;

    const moved = await moveImage(source, destination, key);
    expect(moved).toMatchObject({ key, size: 2048, title: "Title" });
    expect(events).toEqual(["get", `put:${key}`, `delete:${key}`]);
  });

  it("does not write or delete when the source is missing or the key is invalid", async () => {
    const events: string[] = [];
    const source = {
      async get() {
        events.push("get");
        return null;
      },
      async delete() {
        events.push("delete");
      },
    } as unknown as Pick<R2Bucket, "get" | "delete">;
    const destination = {
      async put() {
        events.push("put");
        return createObject("x");
      },
    } as unknown as Pick<R2Bucket, "put">;

    await expect(moveImage(source, destination, "../escape")).resolves.toBeNull();
    expect(events).toEqual([]);

    const key = createImageKey("image/png", NOW, RANDOM);
    await expect(moveImage(source, destination, key)).resolves.toBeNull();
    expect(events).toEqual(["get"]);
  });
});
