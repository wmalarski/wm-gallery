import { describe, expect, it } from "vite-plus/test";
import { MAX_IMAGE_SIZE_BYTES } from "./index";
import {
  bucketForCollection,
  hasImageMagicBytes,
  MAX_IMAGE_UPLOAD_BODY_BYTES,
  normalizeImageContentType,
  parseCollection,
  parseImageUpdate,
  parseUploadForm,
  readValidatedImageBytes,
} from "./upload";

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38,
]);

function fileOf(bytes: Uint8Array<ArrayBuffer>, type: string, size = bytes.byteLength): File {
  return {
    type,
    size,
    async arrayBuffer() {
      return bytes.buffer;
    },
  } as unknown as File;
}

async function thrownResponse(action: () => unknown): Promise<Response> {
  try {
    await action();
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    throw error;
  }
  throw new Error("Expected action to throw a Response");
}

describe("collection parsing", () => {
  it("accepts only public and admin collections", () => {
    expect(parseCollection("public")).toBe("public");
    expect(parseCollection("admin")).toBe("admin");
    expect(parseCollection("guest")).toBeNull();
    expect(parseCollection(undefined)).toBeNull();
  });

  it("selects the matching R2 bucket", () => {
    const env = { PUBLIC_BUCKET: { name: "public" }, ADMIN_BUCKET: { name: "admin" } };
    expect(bucketForCollection(env, "public")).toBe(env.PUBLIC_BUCKET);
    expect(bucketForCollection(env, "admin")).toBe(env.ADMIN_BUCKET);
  });
});

describe("image content validation", () => {
  it("normalizes supported content types", () => {
    expect(normalizeImageContentType("image/jpeg")).toBe("image/jpeg");
    expect(normalizeImageContentType(" IMAGE/PNG ")).toBe("image/png");
    expect(normalizeImageContentType("image/webp")).toBe("image/webp");
    expect(normalizeImageContentType(" IMAGE/WEBP ")).toBe("image/webp");
    expect(normalizeImageContentType("image/gif")).toBeNull();
  });

  it("checks JPEG, PNG, and WebP magic bytes", () => {
    expect(hasImageMagicBytes("image/jpeg", JPEG_BYTES)).toBe(true);
    expect(hasImageMagicBytes("image/png", JPEG_BYTES)).toBe(false);
    expect(hasImageMagicBytes("image/png", PNG_BYTES)).toBe(true);
    expect(hasImageMagicBytes("image/jpeg", new Uint8Array([0xff]))).toBe(false);
    expect(hasImageMagicBytes("image/webp", WEBP_BYTES)).toBe(true);
    expect(hasImageMagicBytes("image/webp", PNG_BYTES)).toBe(false);
    expect(hasImageMagicBytes("image/webp", WEBP_BYTES.slice(0, 11))).toBe(false);
    expect(
      hasImageMagicBytes(
        "image/webp",
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45]),
      ),
    ).toBe(false);
  });
});

describe("upload form parsing", () => {
  it("accepts WebP uploads", () => {
    const upload = parseUploadForm({
      collection: "public",
      file: fileOf(WEBP_BYTES, "image/webp"),
    });
    expect(upload).toMatchObject({
      collection: "public",
      contentType: "image/webp",
    });
  });

  it("parses multipart fields and trims metadata", () => {
    const upload = parseUploadForm({
      collection: "admin",
      file: fileOf(JPEG_BYTES, "image/jpeg"),
      title: "  Summer  ",
      alt: "  A sunny day  ",
      width: "640",
      height: "480",
    });

    expect(upload).toMatchObject({
      collection: "admin",
      contentType: "image/jpeg",
      title: "Summer",
      alt: "A sunny day",
      width: 640,
      height: 480,
    });
  });

  it("requires a valid collection and file", async () => {
    const missingCollection = await thrownResponse(() =>
      parseUploadForm({ file: fileOf(JPEG_BYTES, "image/jpeg") }),
    );
    expect(missingCollection.status).toBe(400);
    expect(await missingCollection.json()).toMatchObject({ error: "invalid_collection" });

    const missingFile = await thrownResponse(() => parseUploadForm({ collection: "public" }));
    expect(missingFile.status).toBe(400);
    expect(await missingFile.json()).toMatchObject({ error: "missing_file" });
  });

  it("rejects empty, oversized, and unsupported files", async () => {
    const empty = await thrownResponse(() =>
      parseUploadForm({
        collection: "public",
        file: fileOf(new Uint8Array(), "image/png"),
      }),
    );
    expect(empty.status).toBe(400);
    expect(await empty.json()).toMatchObject({ error: "empty_file" });

    const oversized = await thrownResponse(() =>
      parseUploadForm({
        collection: "public",
        file: fileOf(JPEG_BYTES, "image/jpeg", MAX_IMAGE_SIZE_BYTES + 1),
      }),
    );
    expect(oversized.status).toBe(413);
    expect(await oversized.json()).toMatchObject({ error: "image_too_large" });

    const unsupported = await thrownResponse(() =>
      parseUploadForm({
        collection: "public",
        file: fileOf(JPEG_BYTES, "image/gif"),
      }),
    );
    expect(unsupported.status).toBe(400);
    expect(await unsupported.json()).toMatchObject({ error: "unsupported_image_type" });
  });

  it("rejects invalid metadata text and dimensions", async () => {
    const longTitle = await thrownResponse(() =>
      parseUploadForm({
        collection: "public",
        file: fileOf(JPEG_BYTES, "image/jpeg"),
        title: "x".repeat(201),
      }),
    );
    expect(longTitle.status).toBe(400);
    expect(await longTitle.json()).toMatchObject({ error: "invalid_title" });

    const badWidth = await thrownResponse(() =>
      parseUploadForm({
        collection: "public",
        file: fileOf(JPEG_BYTES, "image/jpeg"),
        width: "0",
      }),
    );
    expect(badWidth.status).toBe(400);
    expect(await badWidth.json()).toMatchObject({ error: "invalid_dimensions" });
  });
});

describe("image update parsing", () => {
  it("parses and trims provided metadata fields", () => {
    expect(parseImageUpdate({ title: "  New title  ", alt: "  New alt  " })).toEqual({
      title: "New title",
      alt: "New alt",
    });
    expect(parseImageUpdate({ title: "Only title" })).toEqual({ title: "Only title" });
    expect(parseImageUpdate({ title: "", alt: "" })).toEqual({ title: "", alt: "" });
  });

  it("rejects non-objects, empty updates, and invalid metadata", async () => {
    const notObject = await thrownResponse(() => parseImageUpdate(null));
    expect(notObject.status).toBe(400);
    expect(await notObject.json()).toMatchObject({ error: "invalid_body" });

    const empty = await thrownResponse(() => parseImageUpdate({}));
    expect(empty.status).toBe(400);
    expect(await empty.json()).toMatchObject({ error: "invalid_update" });

    const wrongType = await thrownResponse(() => parseImageUpdate({ alt: 42 }));
    expect(wrongType.status).toBe(400);
    expect(await wrongType.json()).toMatchObject({ error: "invalid_alt" });

    const tooLong = await thrownResponse(() => parseImageUpdate({ title: "x".repeat(201) }));
    expect(tooLong.status).toBe(400);
    expect(await tooLong.json()).toMatchObject({ error: "invalid_title" });
  });
});

describe("upload byte validation", () => {
  it("returns bytes when the magic bytes match the content type", async () => {
    const bytes = await readValidatedImageBytes({
      file: fileOf(PNG_BYTES, "image/png"),
      contentType: "image/png",
    });
    expect(Array.from(bytes)).toEqual(Array.from(PNG_BYTES));

    const webpBytes = await readValidatedImageBytes({
      file: fileOf(WEBP_BYTES, "image/webp"),
      contentType: "image/webp",
    });
    expect(Array.from(webpBytes)).toEqual(Array.from(WEBP_BYTES));
  });

  it("rejects files whose bytes do not match the declared type", async () => {
    const response = await thrownResponse(() =>
      readValidatedImageBytes({
        file: fileOf(JPEG_BYTES, "image/png"),
        contentType: "image/png",
      }),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "invalid_image_content" });
  });

  it("keeps the upload body limit above the per-file limit for multipart overhead", () => {
    expect(MAX_IMAGE_UPLOAD_BODY_BYTES).toBeGreaterThan(MAX_IMAGE_SIZE_BYTES);
  });
});
