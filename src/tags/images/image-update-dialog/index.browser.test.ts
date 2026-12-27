import { afterEach, describe, expect, it } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import ImageUpdateDialog from "./index.marko";

afterEach(cleanupMountedTemplates);

const KEY = "0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg";

function image(overrides: Partial<GalleryImage> = {}): GalleryImage {
  return {
    key: KEY,
    title: "Old title",
    alt: "Old alt",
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

function clickButtonByText(root: HTMLElement, text: string): void {
  const button = [...root.querySelectorAll<HTMLButtonElement>("button")].find(
    (candidate) => candidate.textContent?.trim() === text,
  );
  expect(button).not.toBeUndefined();
  button!.click();
}

describe("image-update-dialog", () => {
  it("renders an open dialog prefilled with the image metadata", () => {
    const root = mountTemplate(ImageUpdateDialog, {
      open: true,
      image: image(),
      collection: "admin",
    });

    const dialog = root.querySelector<HTMLDialogElement>("dialog");
    expect(dialog?.hasAttribute("open")).toBe(true);
    expect(dialog?.textContent).toContain("Update image");
    expect(dialog?.textContent).toContain("Image details");

    const title = root.querySelector<HTMLInputElement>('input[name="title"]');
    const alt = root.querySelector<HTMLInputElement>('input[name="alt"]');
    expect(title?.value).toBe("Old title");
    expect(alt?.value).toBe("Old alt");
  });

  it("closes without updating when cancelled", () => {
    const changes: boolean[] = [];
    const root = mountTemplate(ImageUpdateDialog, {
      open: true,
      image: image(),
      collection: "public",
      openChange: (open: boolean) => changes.push(open),
    });

    clickButtonByText(root, "Cancel");
    expect(changes).toEqual([false]);
  });

  it("sends a PATCH request with the edited metadata and reports the updated image", async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const updatedImages: GalleryImage[] = [];
    const changes: boolean[] = [];
    const originalFetch = globalThis.fetch;
    const updated = image({ title: "New title", alt: "New alt" });
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      return Response.json({ image: updated });
    }) as typeof fetch;

    try {
      const root = mountTemplate(ImageUpdateDialog, {
        open: true,
        image: image(),
        collection: "public",
        openChange: (open: boolean) => changes.push(open),
        onUpdated: (next: GalleryImage) => updatedImages.push(next),
      });

      const title = root.querySelector<HTMLInputElement>('input[name="title"]')!;
      const alt = root.querySelector<HTMLInputElement>('input[name="alt"]')!;
      title.value = "New title";
      title.dispatchEvent(new Event("input", { bubbles: true }));
      alt.value = "New alt";
      alt.dispatchEvent(new Event("input", { bubbles: true }));

      clickButtonByText(root, "Save changes");
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe(`/admin/api/images/${encodeURIComponent(KEY)}?collection=public`);
      expect(calls[0]?.init?.method).toBe("PATCH");
      expect(new Headers(calls[0]?.init?.headers).get("content-type")).toBe("application/json");
      expect(JSON.parse(calls[0]?.init?.body as string)).toEqual({
        title: "New title",
        alt: "New alt",
      });
      expect(updatedImages).toEqual([updated]);
      expect(changes).toEqual([false]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("shows an error alert and keeps the dialog open when updating fails", async () => {
    const updatedImages: GalleryImage[] = [];
    const changes: boolean[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(null, { status: 500 })) as typeof fetch;

    try {
      const root = mountTemplate(ImageUpdateDialog, {
        open: true,
        image: image(),
        collection: "public",
        openChange: (open: boolean) => changes.push(open),
        onUpdated: (next: GalleryImage) => updatedImages.push(next),
      });

      clickButtonByText(root, "Save changes");
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(root.querySelector("[role='alert']")?.textContent?.trim()).toBe(
        "The image could not be updated. Please try again.",
      );
      expect(updatedImages).toEqual([]);
      expect(changes).toEqual([]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(ImageUpdateDialog, {
      open: true,
      image: image(),
      collection: "public",
    });

    await expectNoAccessibilityViolations(root);
  });
});
