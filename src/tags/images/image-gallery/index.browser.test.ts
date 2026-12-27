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

function linksByText(root: HTMLElement): Record<string, HTMLAnchorElement> {
  return Object.fromEntries(
    Array.from(root.querySelectorAll<HTMLAnchorElement>("a"), (link) => [
      link.textContent?.trim() ?? "",
      link,
    ]),
  );
}

describe("image-gallery", () => {
  it("renders images in ds-cards with eager priority loading and numbered page links", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
      page: 2,
      totalPages: 3,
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
    expect(root.querySelector(".card-body")?.textContent).toBe("Image 1");
    expect(root.querySelector(".grid")?.className).toContain("sm:grid-cols-2");
    expect(root.querySelector(".grid")?.className).toContain("lg:grid-cols-3");

    const nav = root.querySelector("nav");
    expect(nav?.getAttribute("aria-label")).toBe("Gallery pagination");
    const links = linksByText(root);
    expect(links.Previous?.getAttribute("href")).toBe("/?page=1");
    expect(links.Previous?.rel).toBe("prev");
    expect(links["1"]?.getAttribute("href")).toBe("/?page=1");
    expect(links["1"]?.getAttribute("aria-label")).toBe("Page 1");
    expect(links["3"]?.getAttribute("href")).toBe("/?page=3");
    expect(links.Next?.getAttribute("href")).toBe("/?page=3");
    expect(links.Next?.rel).toBe("next");

    const current = root.querySelector("[aria-current='page']");
    expect(current?.textContent).toBe("2");
    expect(root.querySelector("button")).toBeNull();
    expect(root.querySelector("dialog")).toBeNull();
  });

  it("omits the caption when an image has no title", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1, { title: "" })],
    });

    expect(root.querySelector(".card-body")).toBeNull();
    expect(root.querySelector("img")?.alt).toBe("Alt 1");
  });

  it("disables previous on the first page and next on the last page", () => {
    const first = mountTemplate(ImageGallery, {
      images: [image(1)],
      page: 1,
      totalPages: 2,
    });

    const firstLinks = linksByText(first);
    expect(firstLinks.Previous).toBeUndefined();
    expect(firstLinks.Next?.getAttribute("href")).toBe("/?page=2");
    const firstDisabled = first.querySelector("[aria-disabled='true']");
    expect(firstDisabled?.textContent?.trim()).toBe("Previous");

    cleanupMountedTemplates();

    const last = mountTemplate(ImageGallery, {
      images: [image(2)],
      page: 2,
      totalPages: 2,
    });

    const lastLinks = linksByText(last);
    expect(lastLinks.Previous?.getAttribute("href")).toBe("/?page=1");
    expect(lastLinks.Next).toBeUndefined();
    const lastDisabled = last.querySelector("[aria-disabled='true']");
    expect(lastDisabled?.textContent?.trim()).toBe("Next");
  });

  it("supports custom base and media paths", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
      page: 1,
      totalPages: 2,
      basePath: "/guest",
      mediaBaseUrl: "/custom/media",
    });

    expect(root.querySelector("img")?.getAttribute("src")).toBe(
      "/custom/media/0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
    );
    const links = linksByText(root);
    expect(links.Next?.getAttribute("href")).toBe("/guest?page=2");
  });

  it("renders an empty state in a ds-card without pagination for a single empty page", () => {
    const root = mountTemplate(ImageGallery, {
      images: [],
      page: 1,
      totalPages: 1,
    });

    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelectorAll(".card")).toHaveLength(1);
    expect(root.textContent).toContain("No images have been added yet.");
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
      page: 2,
      totalPages: 3,
    });

    await expectNoAccessibilityViolations(root);
  });
});
