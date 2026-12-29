import { afterEach, describe, expect, it } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import ImageGallery from "./index.marko";

afterEach(cleanupMountedTemplates);

function image(index: number, overrides: Partial<GalleryImage> = {}): GalleryImage {
  return {
    key: `000000000000${index}-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg`,
    title: `Image ${index}`,
    alt: `Alt ${index}`,
    width: 640,
    height: 480,
    uploadedAt: "2026-12-22T12:00:00.000Z",
    contentType: "image/jpeg",
    size: 1024,
    etag: `"etag-${index}"`,
    derivatives: [],
    ...overrides,
  };
}

function buttonByText(root: HTMLElement, text: string): HTMLButtonElement | undefined {
  return [...root.querySelectorAll<HTMLButtonElement>("button")].find(
    (button) => button.textContent?.trim() === text,
  );
}

function wait(ms = 30): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

describe("image-gallery", () => {
  it("renders images in ds-cards with eager priority loading", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
    });

    expect(root.querySelectorAll(".card")).toHaveLength(1);
    const img = root.querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(
      "/guest/api/media/0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
    );
    expect(img?.alt).toBe("Alt 1");
    expect(img?.getAttribute("loading")).toBe("eager");
    expect(img?.getAttribute("fetchpriority")).toBe("high");
    expect(img?.getAttribute("decoding")).toBe("async");
    expect(img?.getAttribute("width")).toBe("640");
    expect(img?.getAttribute("height")).toBe("480");
    expect(root.querySelector(".card-body p")?.textContent).toBe("Image 1");
    expect(root.querySelector(".card-body time")?.getAttribute("datetime")).toBe(
      "2026-12-22T12:00:00.000Z",
    );
    expect(root.querySelector(".grid")?.className).toContain("sm:grid-cols-2");
    expect(root.querySelector(".grid")?.className).toContain("lg:grid-cols-3");
    expect(buttonByText(root, "Load more")).toBeUndefined();
    expect(root.querySelector("nav")).toBeNull();
    expect(root.querySelector("dialog")).toBeNull();
  });

  it("omits the title but still shows the upload date when an image has no title", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1, { title: "" })],
    });

    expect(root.querySelector(".card-body p")).toBeNull();
    expect(root.querySelector(".card-body time")).not.toBeNull();
    expect(root.querySelector("img")?.alt).toBe("Alt 1");
  });

  it("loads more images from the cursor endpoint and appends them", async () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
      nextCursor: "cursor-1",
    });

    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const originalFetch = globalThis.fetch;
    const responses = [
      Response.json({ items: [image(2)], nextCursor: "cursor-2" }),
      Response.json({ items: [image(3)], nextCursor: null }),
    ];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      return responses.shift()!;
    }) as typeof fetch;

    try {
      buttonByText(root, "Load more")!.click();
      await wait();

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe("/guest/api/images?cursor=cursor-1");
      expect(calls[0]?.init?.method).toBe("GET");
      expect(root.querySelectorAll(".card")).toHaveLength(2);
      expect(root.querySelectorAll(".card-body p")[1]?.textContent).toBe("Image 2");
      expect(buttonByText(root, "Load more")).toBeDefined();

      buttonByText(root, "Load more")!.click();
      await wait();

      expect(calls).toHaveLength(2);
      expect(calls[1]?.url).toBe("/guest/api/images?cursor=cursor-2");
      expect(root.querySelectorAll(".card")).toHaveLength(3);
      expect(buttonByText(root, "Load more")).toBeUndefined();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("shows an error and keeps the button available when loading more fails", async () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
      nextCursor: "cursor-1",
    });

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(null, { status: 500 })) as typeof fetch;

    try {
      buttonByText(root, "Load more")!.click();
      await wait();

      expect(root.querySelector("[role='alert']")?.textContent).toContain(
        "Could not load more images. Please try again.",
      );
      expect(buttonByText(root, "Load more")).toBeDefined();
      expect(root.querySelectorAll(".card")).toHaveLength(1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("supports a custom media path", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
      mediaBaseUrl: "/custom/media",
    });

    expect(root.querySelector("img")?.getAttribute("src")).toBe(
      "/custom/media/0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
    );
  });

  it("renders an empty state in a ds-card without a load more button", () => {
    const root = mountTemplate(ImageGallery, {
      images: [],
    });

    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelectorAll(".card")).toHaveLength(1);
    expect(root.textContent).toContain("No images have been added yet.");
    expect(root.querySelector("button")).toBeNull();
    expect(root.querySelector("nav")).toBeNull();
  });

  it("marks only the first visible row as high priority and lazy-loads later images", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1), image(2), image(3), image(4)],
    });

    const images = root.querySelectorAll<HTMLImageElement>("img");
    expect(images).toHaveLength(4);
    for (const img of [...images].slice(0, 3)) {
      expect(img.getAttribute("loading")).toBe("eager");
      expect(img.getAttribute("fetchpriority")).toBe("high");
    }
    expect(images[3]?.getAttribute("loading")).toBe("lazy");
    expect(images[3]?.hasAttribute("fetchpriority")).toBe(false);
  });

  it("uses derivative thumbnails with srcset and sizes for grid cards", () => {
    const key = "0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg";
    const root = mountTemplate(ImageGallery, {
      images: [
        image(1, {
          key,
          width: 4000,
          height: 3000,
          derivatives: [
            { key: `_derivatives/${key}/320.webp`, width: 320, contentType: "image/webp" },
            { key: `_derivatives/${key}/640.webp`, width: 640, contentType: "image/webp" },
            { key: `_derivatives/${key}/960.webp`, width: 960, contentType: "image/webp" },
            { key: `_derivatives/${key}/1280.webp`, width: 1280, contentType: "image/webp" },
          ],
        }),
      ],
    });

    const img = root.querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(`/guest/api/media/${key}?w=640`);
    expect(img?.getAttribute("srcset")).toBe(
      `/guest/api/media/${key}?w=320 320w, /guest/api/media/${key}?w=640 640w, /guest/api/media/${key}?w=960 960w, /guest/api/media/${key}?w=1280 1280w`,
    );
    expect(img?.getAttribute("sizes")).toContain("min-width: 1024px");
    expect(img?.getAttribute("sizes")).toContain("100vw");
    expect(img?.getAttribute("width")).toBe("4000");
    expect(img?.getAttribute("height")).toBe("3000");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1), image(2)],
      nextCursor: "cursor-1",
    });

    await expectNoAccessibilityViolations(root);
  });
});
