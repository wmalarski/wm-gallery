import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import type * as UploadModule from "@/integrations/gallery/upload";

const { storeUploadedImage } = vi.hoisted(() => ({ storeUploadedImage: vi.fn() }));

vi.mock("@/integrations/gallery/upload", async (importOriginal) => {
  const actual = await importOriginal<typeof UploadModule>();
  return { ...actual, storeUploadedImage };
});

vi.stubGlobal("Run", {
  GET: (handler: unknown) => handler,
  POST: (_options: unknown, handler: unknown) => handler,
  href: (path: string) => path,
});

const { POST } = await import("./+handler");

interface HandlerContext {
  data?: { viewer?: { role: string } };
  request: Request;
  url: URL;
  body: unknown;
  platform: { env: Record<string, unknown> };
}

type UploadHandler = (ctx: HandlerContext) => Promise<Response>;

const upload = POST as unknown as UploadHandler;

const image: GalleryImage = {
  key: "0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
  title: "Uploaded",
  alt: "",
  width: 640,
  height: 480,
  uploadedAt: "2026-12-28T12:00:00.000Z",
  contentType: "image/jpeg",
  size: 1024,
  etag: '"etag"',
  derivatives: [],
};

function createContext(overrides: Partial<HandlerContext> = {}): HandlerContext {
  return {
    data: { viewer: { role: "admin" } },
    request: new Request("https://gallery.example.com/guest/api/images", {
      method: "POST",
      headers: { accept: "application/json" },
    }),
    url: new URL("https://gallery.example.com/guest/api/images"),
    body: {
      collection: "public",
      file: { type: "image/jpeg", size: 1024, arrayBuffer: async () => new ArrayBuffer(0) },
      contentType: "image/jpeg",
      title: "Uploaded",
      alt: "",
    },
    platform: { env: { PUBLIC_BUCKET: {}, ADMIN_BUCKET: {} } },
    ...overrides,
  };
}

describe("guest image upload handler", () => {
  beforeEach(() => {
    storeUploadedImage.mockReset();
    storeUploadedImage.mockResolvedValue(image);
  });

  it("stores admin uploads from the gallery in the public collection and returns JSON", async () => {
    const ctx = createContext();
    const response = await upload(ctx);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ image });
    expect(storeUploadedImage).toHaveBeenCalledWith(
      ctx.platform.env,
      expect.objectContaining({ collection: "public" }),
    );
  });

  it("redirects browser form submissions back to the gallery", async () => {
    const ctx = createContext({
      request: new Request("https://gallery.example.com/guest/api/images", {
        method: "POST",
        headers: { accept: "text/html" },
      }),
    });
    const response = await upload(ctx);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://gallery.example.com/");
  });

  it("rejects attempts to upload into the admin collection", async () => {
    const ctx = createContext({
      body: { ...(createContext().body as object), collection: "admin" },
    });
    const response = await upload(ctx);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "invalid_collection" });
    expect(storeUploadedImage).not.toHaveBeenCalled();
  });

  it("rejects requests without a viewer", async () => {
    const ctx = createContext({ data: {} });
    const response = await upload(ctx);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
    expect(storeUploadedImage).not.toHaveBeenCalled();
  });

  it("rejects guest viewers", async () => {
    const ctx = createContext({ data: { viewer: { role: "guest" } } });
    const response = await upload(ctx);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden" });
    expect(storeUploadedImage).not.toHaveBeenCalled();
  });
});
