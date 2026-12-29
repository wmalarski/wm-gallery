import { afterEach, describe, expect, it } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import ImageCard from "./index.marko";

afterEach(cleanupMountedTemplates);

function image(overrides: Partial<GalleryImage> = {}): GalleryImage {
  return {
    key: "0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
    title: "Image 1",
    alt: "Alt 1",
    width: 640,
    height: 480,
    uploadedAt: "2026-12-22T12:00:00.000Z",
    contentType: "image/jpeg",
    size: 1024,
    etag: '"etag-1"',
    derivatives: [],
    ...overrides,
  };
}

describe("image-card", () => {
  it("renders an image in a ds-card with metadata and lazy loading", () => {
    const root = mountTemplate(ImageCard, {
      image: image(),
      mediaBaseUrl: "/admin/api/media/admin",
    });

    expect(root.querySelectorAll(".card")).toHaveLength(1);
    const img = root.querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(
      "/admin/api/media/admin/0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
    );
    expect(img?.alt).toBe("Alt 1");
    expect(img?.getAttribute("width")).toBe("640");
    expect(img?.getAttribute("height")).toBe("480");
    expect(img?.getAttribute("loading")).toBe("lazy");
    expect(img?.getAttribute("decoding")).toBe("async");
    expect(root.querySelector(".card > figure img")).toBe(img);
    const body = root.querySelector(".card-body");
    expect(body?.querySelector("p")?.textContent).toBe("Image 1");
    const time = body?.querySelector("time");
    expect(time?.getAttribute("datetime")).toBe("2026-12-22T12:00:00.000Z");
    expect(time?.textContent).toContain("2026");
    expect(root.querySelector("button")).toBeNull();
  });

  it("falls back to the title for alt text and omits empty card details", () => {
    const root = mountTemplate(ImageCard, {
      image: image({ title: "Fallback title", alt: "", uploadedAt: "", width: 0, height: 0 }),
      mediaBaseUrl: "/media",
    });

    const img = root.querySelector("img");
    expect(img?.alt).toBe("Fallback title");
    expect(img?.hasAttribute("width")).toBe(false);
    expect(img?.hasAttribute("height")).toBe(false);
    expect(root.querySelector(".card-body p")?.textContent).toBe("Fallback title");
    expect(root.querySelector(".card-body time")).toBeNull();

    cleanupMountedTemplates();

    const untitled = mountTemplate(ImageCard, {
      image: image({ title: "", alt: "", uploadedAt: "" }),
      mediaBaseUrl: "/media",
    });
    expect(untitled.querySelector("img")?.alt).toBe("Gallery image");
    expect(untitled.querySelector(".card > figure")).not.toBeNull();
    expect(untitled.querySelector(".card-body")).toBeNull();
  });

  it("uses responsive derivative sources and eager priority when requested", () => {
    const key = image().key;
    const root = mountTemplate(ImageCard, {
      image: image({
        derivatives: [
          { key: `_derivatives/${key}/320.webp`, width: 320, contentType: "image/webp" },
          { key: `_derivatives/${key}/640.webp`, width: 640, contentType: "image/webp" },
        ],
      }),
      mediaBaseUrl: "/media",
      priority: true,
    });

    const img = root.querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(`/media/${key}?w=640`);
    expect(img?.getAttribute("srcset")).toBe(`/media/${key}?w=320 320w, /media/${key}?w=640 640w`);
    expect(img?.getAttribute("sizes")).toContain("min-width: 1024px");
    expect(img?.getAttribute("loading")).toBe("eager");
    expect(img?.getAttribute("fetchpriority")).toBe("high");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(ImageCard, {
      image: image(),
      mediaBaseUrl: "/media",
    });

    await expectNoAccessibilityViolations(root);
  });
});
