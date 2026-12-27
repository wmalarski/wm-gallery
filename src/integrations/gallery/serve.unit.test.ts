import { describe, expect, it } from "vite-plus/test";
import { createImageKey, IMAGE_CACHE_CONTROL } from "./index";
import { createImageResponse } from "./serve";

const NOW = Date.UTC(2026, 11, 22, 12, 0, 0);
const RANDOM = new Uint8Array(10).fill(1);
const KEY = createImageKey("image/jpeg", NOW, RANDOM);

function bytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function stream(text: string): ReadableStream {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes(text));
      controller.close();
    },
  });
}

function object(
  content: string,
  overrides: Partial<
    Pick<R2Object, "key" | "size" | "etag" | "httpEtag" | "httpMetadata" | "customMetadata">
  > & { body?: ReadableStream } = {},
) {
  const body = overrides.body ?? stream(content);
  return {
    key: overrides.key ?? KEY,
    size: overrides.size ?? bytes(content).byteLength,
    etag: overrides.etag ?? "etag-1",
    httpEtag: overrides.httpEtag ?? '"etag-1"',
    httpMetadata:
      "httpMetadata" in overrides ? overrides.httpMetadata : { contentType: "image/jpeg" },
    customMetadata: overrides.customMetadata,
    uploaded: new Date(NOW),
    body,
  };
}

describe("image responses", () => {
  it("rejects keys outside the generated pattern without touching R2", async () => {
    let called = false;
    const bucket = {
      async get() {
        called = true;
        return null;
      },
      async head() {
        called = true;
        return null;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];

    const response = await createImageResponse(
      bucket,
      new Request(
        `https://gallery.example.com/admin/api/media/public/${encodeURIComponent("../secret")}`,
      ),
      "../secret",
    );
    expect(called).toBe(false);
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      error: "invalid_image_key",
      message: "The image key is invalid.",
    });
  });

  it("returns JSON 404 for missing objects", async () => {
    const bucket = {
      async get() {
        return null;
      },
      async head() {
        return null;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];
    const response = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${KEY}`),
      KEY,
    );
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({ error: "not_found" });
  });

  it("streams the object with immutable private caching and ETag", async () => {
    const stored = object("image-bytes");
    const bucket = {
      async get() {
        return stored;
      },
      async head() {
        return stored;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];

    const response = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${KEY}`),
      KEY,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("etag")).toBe('"etag-1"');
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.headers.get("cache-control")).toBe(IMAGE_CACHE_CONTROL);
    expect(response.headers.get("content-length")).toBe("11");
    expect(response.headers.get("accept-ranges")).toBe("bytes");
    await expect(response.text()).resolves.toBe("image-bytes");
  });

  it("falls back to the key extension for content type", async () => {
    const stored = object("png-bytes", {
      key: createImageKey("image/png", NOW, RANDOM),
      httpMetadata: undefined,
    });
    const bucket = {
      async get() {
        return stored;
      },
      async head() {
        return stored;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];

    const response = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${stored.key}`),
      stored.key,
    );
    expect(response.headers.get("content-type")).toBe("image/png");
  });

  it("serves WebP objects with the WebP content type", async () => {
    const stored = object("webp-bytes", {
      key: createImageKey("image/webp", NOW, RANDOM),
      httpMetadata: { contentType: "image/webp" },
    });
    const bucket = {
      async get() {
        return stored;
      },
      async head() {
        return stored;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];

    const response = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${stored.key}`),
      stored.key,
    );
    expect(response.headers.get("content-type")).toBe("image/webp");
  });

  it("honors If-None-Match for 304 responses", async () => {
    const stored = object("image-bytes");
    const bucket = {
      async get() {
        return stored;
      },
      async head() {
        return stored;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];

    const response = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${KEY}`, {
        headers: { "if-none-match": 'W/"etag-1"' },
      }),
      KEY,
    );
    expect(response.status).toBe(304);
    expect(response.body).toBeNull();
    expect(response.headers.get("etag")).toBe('"etag-1"');
    expect(response.headers.get("cache-control")).toBe(IMAGE_CACHE_CONTROL);
  });

  it("serves stored derivatives selected by the w query parameter", async () => {
    const derivativeKey = `_derivatives/${KEY}/640.webp`;
    const stored = object("webp-thumb", {
      key: derivativeKey,
      httpMetadata: undefined,
    });
    const requestedKeys: string[] = [];
    const bucket = {
      async get(requestedKey: string) {
        requestedKeys.push(requestedKey);
        return stored;
      },
      async head() {
        return stored;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];

    const response = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${KEY}?w=640`),
      KEY,
    );
    expect(requestedKeys).toEqual([derivativeKey]);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(response.headers.get("cache-control")).toBe(IMAGE_CACHE_CONTROL);
    await expect(response.text()).resolves.toBe("webp-thumb");
  });

  it("rejects unsupported derivative widths without touching R2", async () => {
    let called = false;
    const bucket = {
      async get() {
        called = true;
        return null;
      },
      async head() {
        called = true;
        return null;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];

    const response = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${KEY}?w=500`),
      KEY,
    );
    expect(called).toBe(false);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: "invalid_image_width" });
  });

  it("serves single byte ranges and rejects unsatisfiable ranges", async () => {
    const full = object("0123456789");
    const rangeCalls: R2GetOptions[] = [];
    const bucket = {
      async get(_key: string, options?: R2GetOptions) {
        if (options) {
          rangeCalls.push(options);
          return object("2345", { body: stream("2345") });
        }
        return full;
      },
      async head() {
        return full;
      },
    } as unknown as Parameters<typeof createImageResponse>[0];

    const partial = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${KEY}`, {
        headers: { range: "bytes=2-5" },
      }),
      KEY,
    );
    expect(partial.status).toBe(206);
    expect(partial.headers.get("content-range")).toBe("bytes 2-5/10");
    expect(partial.headers.get("content-length")).toBe("4");
    expect(rangeCalls[0]).toEqual({ range: { offset: 2, length: 4 } });
    await expect(partial.text()).resolves.toBe("2345");

    const unsatisfiable = await createImageResponse(
      bucket,
      new Request(`https://gallery.example.com/admin/api/media/public/${KEY}`, {
        headers: { range: "bytes=10-20" },
      }),
      KEY,
    );
    expect(unsatisfiable.status).toBe(416);
    expect(unsatisfiable.headers.get("content-range")).toBe("bytes */10");
    await expect(unsatisfiable.json()).resolves.toEqual({ error: "range_not_satisfiable" });
  });
});
