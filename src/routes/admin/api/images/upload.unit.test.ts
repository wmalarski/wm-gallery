import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import type * as UploadModule from "@/integrations/gallery/upload";

const { storeUploadedImage } = vi.hoisted(() => ({ storeUploadedImage: vi.fn() }));

vi.mock("@/integrations/gallery/upload", async (importOriginal) => {
  const actual = await importOriginal<typeof UploadModule>();
  return { ...actual, storeUploadedImage };
});

vi.stubGlobal("Run", {
  GET: (optionsOrHandler: unknown, handler?: unknown) => handler ?? optionsOrHandler,
  POST: (_options: unknown, handler: unknown) => handler,
  href: (path: string) => path,
});

const { GET, POST } = await import("./+handler");

interface HandlerContext {
  data?: { viewer?: { role: string; email?: string } };
  request: Request;
  url: URL;
  search?: { cursor?: string; limit?: number; collection?: "public" | "admin" };
  body: unknown;
  platform: { env: Record<string, unknown> };
}

type Handler = (ctx: HandlerContext) => Promise<Response>;

const listImages = GET as unknown as Handler;
const uploadImage = POST as unknown as Handler;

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
    data: { viewer: { role: "admin", email: "admin@example.com" } },
    request: new Request("https://gallery.example.com/admin/api/images", {
      method: "POST",
      headers: { accept: "application/json" },
    }),
    url: new URL("https://gallery.example.com/admin/api/images"),
    search: { collection: "public" },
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

function fakeBucket() {
  const list = vi.fn(async () => ({ objects: [], truncated: false, cursor: undefined }));
  return { list };
}

describe("admin image API handler", () => {
  beforeEach(() => {
    storeUploadedImage.mockReset();
    storeUploadedImage.mockResolvedValue(image);
  });

  it("lists the selected collection bucket", async () => {
    const publicBucket = fakeBucket();
    const adminBucket = fakeBucket();
    const ctx = createContext({
      request: new Request("https://gallery.example.com/admin/api/images?collection=public"),
      search: { collection: "public" },
      platform: { env: { PUBLIC_BUCKET: publicBucket, ADMIN_BUCKET: adminBucket } },
    });

    const response = await listImages(ctx);

    expect(response.status).toBe(200);
    expect(publicBucket.list).toHaveBeenCalledTimes(1);
    expect(adminBucket.list).not.toHaveBeenCalled();
  });

  it("stores public collection uploads and returns JSON", async () => {
    const ctx = createContext();
    const response = await uploadImage(ctx);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ image });
    expect(storeUploadedImage).toHaveBeenCalledWith(
      ctx.platform.env,
      expect.objectContaining({ collection: "public" }),
    );
  });

  it("redirects public form submissions back to the public gallery", async () => {
    const ctx = createContext({
      request: new Request("https://gallery.example.com/admin/api/images", {
        method: "POST",
        headers: { accept: "text/html" },
      }),
    });
    const response = await uploadImage(ctx);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://gallery.example.com/");
  });

  it("redirects admin form submissions back to the admin gallery", async () => {
    const ctx = createContext({
      request: new Request("https://gallery.example.com/admin/api/images", {
        method: "POST",
        headers: { accept: "text/html" },
      }),
      body: { ...(createContext().body as object), collection: "admin" },
    });
    const response = await uploadImage(ctx);

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://gallery.example.com/admin");
    expect(storeUploadedImage).toHaveBeenCalledWith(
      ctx.platform.env,
      expect.objectContaining({ collection: "admin" }),
    );
  });

  it("rejects requests without a viewer", async () => {
    const ctx = createContext({ data: {} });
    const response = await uploadImage(ctx);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
    expect(storeUploadedImage).not.toHaveBeenCalled();
  });

  it("rejects guest viewers", async () => {
    const ctx = createContext({ data: { viewer: { role: "guest" } } });
    const response = await uploadImage(ctx);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden" });
    expect(storeUploadedImage).not.toHaveBeenCalled();
  });
});
