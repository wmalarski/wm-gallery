import { afterEach, describe, expect, it } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import AdminImageDetails from "./index.marko";

afterEach(cleanupMountedTemplates);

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

describe("admin-image-details", () => {
  it("renders the image, metadata, back link, and update/remove actions", () => {
    const root = mountTemplate(AdminImageDetails, {
      image: image(),
      collection: "admin",
      mediaBaseUrl: "/admin/api/media/admin",
      backHref: "/admin",
    });

    const img = root.querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(`/admin/api/media/admin/${KEY}`);
    expect(img?.alt).toBe("Alt 1");
    expect(img?.getAttribute("width")).toBe("640");
    expect(img?.getAttribute("height")).toBe("480");
    expect(root.querySelector("time")?.getAttribute("datetime")).toBe("2026-12-22T12:00:00.000Z");
    expect(root.textContent).toContain("Image details");
    expect(root.textContent).toContain("Image 1");
    expect(root.textContent).toContain("Alt 1");
    expect(root.textContent).toContain("640 × 480");
    expect(root.textContent).toContain("image/jpeg");
    expect(root.querySelector<HTMLAnchorElement>("a")?.getAttribute("href")).toBe("/admin");
    expect(buttonByText(root, "Update")).toBeDefined();
    expect(buttonByText(root, "Remove")).toBeDefined();
    expect(buttonByText(root, "Fullscreen")).toBeDefined();
    expect(root.querySelector("button[aria-label='Update Image 1']")).not.toBeNull();
    expect(root.querySelector("button[aria-label='Remove Image 1']")).not.toBeNull();
    expect(root.querySelector("button[aria-label='View Alt 1 fullscreen']")).not.toBeNull();
    expect(root.querySelector('input[name="contrast"]')).not.toBeNull();
    expect(root.querySelector('select[name="colors"]')).not.toBeNull();
  });

  it("updates the displayed image metadata after saving in the update dialog", async () => {
    const root = mountTemplate(AdminImageDetails, {
      image: image(),
      collection: "admin",
      mediaBaseUrl: "/admin/api/media/admin",
    });

    buttonByText(root, "Update")!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    const dialog = root.querySelector<HTMLDialogElement>("dialog[open]");
    expect(dialog).not.toBeNull();
    const titleInput = dialog!.querySelector<HTMLInputElement>('input[name="title"]')!;
    const altInput = dialog!.querySelector<HTMLInputElement>('input[name="alt"]')!;
    titleInput.value = "Updated title";
    titleInput.dispatchEvent(new Event("input", { bubbles: true }));
    altInput.value = "Updated alt";
    altInput.dispatchEvent(new Event("input", { bubbles: true }));

    const originalFetch = globalThis.fetch;
    const updated = image({ title: "Updated title", alt: "Updated alt" });
    globalThis.fetch = (async () => Response.json({ image: updated })) as typeof fetch;

    try {
      buttonByText(dialog!, "Save changes")!.click();
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(root.querySelectorAll("dialog")).toHaveLength(0);
      expect(root.textContent).toContain("Updated title");
      expect(root.textContent).toContain("Updated alt");
      expect(root.querySelector("img")?.alt).toBe("Updated alt");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("confirms removal and reports the removed image key", async () => {
    const removed: string[] = [];
    const root = mountTemplate(AdminImageDetails, {
      image: image(),
      collection: "admin",
      mediaBaseUrl: "/admin/api/media/admin",
      onRemoved: (key: string) => removed.push(key),
    });

    buttonByText(root, "Remove")!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    const dialog = root.querySelector<HTMLDialogElement>("dialog[role='alertdialog']");
    expect(dialog).not.toBeNull();

    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      return Response.json({ key: KEY, collection: "admin" });
    }) as typeof fetch;

    try {
      buttonByText(dialog!, "Remove")!.click();
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe(`/admin/api/images/${encodeURIComponent(KEY)}?collection=admin`);
      expect(calls[0]?.init?.method).toBe("DELETE");
      expect(removed).toEqual([KEY]);
      expect(root.querySelectorAll("dialog")).toHaveLength(0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("keeps serving the original image in the detail view", () => {
    const root = mountTemplate(AdminImageDetails, {
      image: image({
        derivatives: [
          { key: `_derivatives/${KEY}/320.webp`, width: 320, contentType: "image/webp" },
        ],
      }),
      collection: "admin",
      mediaBaseUrl: "/admin/api/media/admin",
    });

    const img = root.querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(`/admin/api/media/admin/${KEY}`);
    expect(img?.hasAttribute("srcset")).toBe(false);
    expect(img?.getAttribute("fetchpriority")).toBe("high");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(AdminImageDetails, {
      image: image(),
      collection: "admin",
      mediaBaseUrl: "/admin/api/media/admin",
      backHref: "/admin",
    });

    await expectNoAccessibilityViolations(root);
  });
});
