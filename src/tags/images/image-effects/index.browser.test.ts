import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import ImageEffects from "./index.marko";

const INITIAL_URL = window.location.href;
const FILTER_URL_PATTERN = /url\(["']?#/;

afterEach(() => {
  cleanupMountedTemplates();
  window.history.replaceState(null, "", INITIAL_URL);
});

const KEY = "0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg";

function image(overrides: Partial<GalleryImage> = {}): GalleryImage {
  return {
    key: KEY,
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

function buttonByText(root: HTMLElement, text: string): HTMLButtonElement | undefined {
  return [...root.querySelectorAll<HTMLButtonElement>("button")].find(
    (button) => button.textContent?.trim() === text,
  );
}

describe("image-effects", () => {
  it("renders the image and adjustment controls", () => {
    const root = mountTemplate(ImageEffects, {
      image: image(),
      mediaBaseUrl: "/admin/api/media/admin",
    });

    const img = root.querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(`/admin/api/media/admin/${KEY}`);
    expect(img?.alt).toBe("Alt 1");
    expect(img?.getAttribute("width")).toBe("640");
    expect(img?.getAttribute("height")).toBe("480");
    expect(root.textContent).toContain("Image adjustments");
    expect(root.querySelector('input[name="contrast"]')).not.toBeNull();
    expect(root.querySelector('input[name="grayscale"]')).not.toBeNull();
    expect(root.querySelector('select[name="colors"]')).not.toBeNull();
    expect(buttonByText(root, "Reset")).toBeDefined();
    expect(buttonByText(root, "Fullscreen")).toBeDefined();
    expect(root.querySelector("button[aria-label='View Alt 1 fullscreen']")).not.toBeNull();
  });

  it("requests fullscreen for the image from the fullscreen button", async () => {
    const root = mountTemplate(ImageEffects, {
      image: image(),
      mediaBaseUrl: "/admin/api/media/admin",
    });
    const img = root.querySelector<HTMLImageElement>("img")!;
    const requestFullscreen = vi.spyOn(img, "requestFullscreen").mockResolvedValue(undefined);

    try {
      buttonByText(root, "Fullscreen")!.click();
      await new Promise((resolve) => {
        setTimeout(resolve, 20);
      });

      expect(requestFullscreen).toHaveBeenCalledOnce();
      expect(requestFullscreen.mock.contexts[0]).toBe(img);
    } finally {
      requestFullscreen.mockRestore();
    }
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(ImageEffects, {
      image: image(),
      mediaBaseUrl: "/admin/api/media/admin",
    });

    await expectNoAccessibilityViolations(root);
  });

  it("applies client-side adjustments and saves them in the URL", async () => {
    const root = mountTemplate(ImageEffects, {
      image: image(),
      mediaBaseUrl: "/admin/api/media/admin",
    });
    const img = root.querySelector<HTMLImageElement>("img")!;

    const contrast = root.querySelector<HTMLInputElement>('input[name="contrast"]')!;
    contrast.value = "150";
    contrast.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    expect(img.style.filter).toContain("contrast(1.5)");
    expect(new URLSearchParams(window.location.search).get("contrast")).toBe("150");

    const grayscale = root.querySelector<HTMLInputElement>('input[name="grayscale"]')!;
    grayscale.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    expect(grayscale.checked).toBe(true);
    expect(img.style.filter).toContain("grayscale(1)");
    expect(new URLSearchParams(window.location.search).get("grayscale")).toBe("1");

    const colors = root.querySelector('select[name="colors"]') as unknown as HTMLSelectElement;
    colors.value = "8";
    colors.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    expect(img.style.filter).toMatch(FILTER_URL_PATTERN);
    expect(root.querySelector("svg filter feFuncR")?.getAttribute("tableValues")).toBe("0 1");
    expect(new URLSearchParams(window.location.search).get("colors")).toBe("8");
  });

  it("restores adjustments from the URL and resets them", async () => {
    const url = new URL(INITIAL_URL);
    url.search = "?contrast=125&grayscale=1&colors=64";
    window.history.replaceState(null, "", url);

    const root = mountTemplate(ImageEffects, {
      image: image(),
      mediaBaseUrl: "/admin/api/media/admin",
    });
    const img = root.querySelector<HTMLImageElement>("img")!;

    expect(root.querySelector<HTMLInputElement>('input[name="contrast"]')?.value).toBe("125");
    expect(root.querySelector<HTMLInputElement>('input[name="grayscale"]')?.checked).toBe(true);
    expect(
      (root.querySelector('select[name="colors"]') as unknown as HTMLSelectElement | null)?.value,
    ).toBe("64");
    expect(img.style.filter).toContain("grayscale(1)");
    expect(img.style.filter).toContain("contrast(1.25)");
    expect(img.style.filter).toMatch(FILTER_URL_PATTERN);
    expect(root.querySelector("svg filter feFuncR")?.getAttribute("tableValues")).toBe(
      "0 0.3333 0.6667 1",
    );

    buttonByText(root, "Reset")!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    expect(img.style.filter).toBe("");
    expect(root.querySelector("svg filter")).toBeNull();
    expect(new URLSearchParams(window.location.search).get("contrast")).toBeNull();
    expect(new URLSearchParams(window.location.search).get("grayscale")).toBeNull();
    expect(new URLSearchParams(window.location.search).get("colors")).toBeNull();
  });
});
