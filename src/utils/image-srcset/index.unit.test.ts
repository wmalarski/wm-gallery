import { describe, expect, it } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import { CARD_IMAGE_SIZES, imageSrc, imageSrcSet } from "./index";

const KEY = "0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg";

function image(overrides: Partial<GalleryImage> = {}): GalleryImage {
  return {
    key: KEY,
    title: "Image 1",
    alt: "Alt 1",
    width: 4000,
    height: 3000,
    uploadedAt: "2026-12-22T12:00:00.000Z",
    contentType: "image/jpeg",
    size: 1024,
    etag: '"etag-1"',
    derivatives: [],
    ...overrides,
  };
}

describe("responsive image sources", () => {
  it("falls back to the original when derivatives are unavailable", () => {
    expect(imageSrc(image(), "/media")).toBe(`/media/${KEY}`);
    expect(imageSrcSet(image(), "/media")).toBeUndefined();
  });

  it("builds a WebP srcset and picks a medium fallback src", () => {
    const withDerivatives = image({
      derivatives: [
        { key: `_derivatives/${KEY}/1280.webp`, width: 1280, contentType: "image/webp" },
        { key: `_derivatives/${KEY}/320.webp`, width: 320, contentType: "image/webp" },
        { key: `_derivatives/${KEY}/640.webp`, width: 640, contentType: "image/webp" },
        { key: `_derivatives/${KEY}/960.webp`, width: 960, contentType: "image/webp" },
      ],
    });

    expect(imageSrc(withDerivatives, "/media")).toBe(`/media/${KEY}?w=640`);
    expect(imageSrcSet(withDerivatives, "/media")).toBe(
      `/media/${KEY}?w=320 320w, /media/${KEY}?w=640 640w, /media/${KEY}?w=960 960w, /media/${KEY}?w=1280 1280w`,
    );
    expect(CARD_IMAGE_SIZES).toContain("min-width: 1024px");
    expect(CARD_IMAGE_SIZES).toContain("100vw");
  });

  it("uses the closest available fallback and encodes special key characters", () => {
    const withSmallDerivative = image({
      key: "0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
      derivatives: [{ key: `_derivatives/${KEY}/320.webp`, width: 320, contentType: "image/webp" }],
    });

    expect(imageSrc(withSmallDerivative, "/media")).toBe(`/media/${KEY}?w=320`);
    expect(
      imageSrc(
        image({
          key: "spaced key.jpg",
          derivatives: [{ key: "d", width: 320, contentType: "image/webp" }],
        }),
        "/media",
      ),
    ).toBe("/media/spaced%20key.jpg?w=320");
  });
});
