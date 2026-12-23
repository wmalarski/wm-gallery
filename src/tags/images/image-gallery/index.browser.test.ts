import { afterEach, describe, expect, it } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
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
    ...overrides,
  };
}

function linksByText(root: HTMLElement): Record<string, HTMLAnchorElement> {
  return Object.fromEntries(
    Array.from(root.querySelectorAll<HTMLAnchorElement>("a")).map((link) => [
      link.textContent?.trim() ?? "",
      link,
    ]),
  );
}

describe("image-gallery", () => {
  it("renders images with lazy loading and numbered page links", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
      page: 2,
      totalPages: 3,
    });

    const img = root.querySelector<HTMLImageElement>("img");
    expect(img?.getAttribute("src")).toBe(
      "/guest/api/media/0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
    );
    expect(img?.alt).toBe("Alt 1");
    expect(img?.getAttribute("loading")).toBe("lazy");
    expect(img?.getAttribute("decoding")).toBe("async");
    expect(img?.getAttribute("width")).toBe("640");
    expect(img?.getAttribute("height")).toBe("480");
    expect(root.querySelector("figcaption")?.textContent).toBe("Image 1");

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

  it("renders an empty state without pagination for a single empty page", () => {
    const root = mountTemplate(ImageGallery, {
      images: [],
      page: 1,
      totalPages: 1,
    });

    expect(root.querySelector("img")).toBeNull();
    expect(root.textContent).toContain("No images have been added yet.");
    expect(root.querySelector("nav")).toBeNull();
  });

  it("hides the remove action when the viewer is not allowed to remove images", () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
      canRemoveImage: false,
    });

    expect(root.querySelector("figure button")).toBeNull();
    expect(root.querySelector("[role='alertdialog']")).toBeNull();
  });

  it("confirms and removes an image from the admin collection", async () => {
    const images = [image(1), image(2)];
    const root = mountTemplate(ImageGallery, {
      images,
      collection: "admin",
      canRemoveImage: true,
    });

    const dialog = root.querySelector<HTMLDialogElement>("dialog[role='alertdialog']");
    expect(dialog).not.toBeNull();
    expect(dialog?.hasAttribute("open")).toBe(false);

    const removeButtons = Array.from(root.querySelectorAll<HTMLButtonElement>("figure button"));
    expect(removeButtons).toHaveLength(2);
    expect(removeButtons[0]?.textContent?.trim()).toBe("Remove");
    expect(removeButtons[0]?.getAttribute("aria-label")).toBe("Remove Image 1");

    removeButtons[0]!.click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(dialog?.hasAttribute("open")).toBe(true);
    expect(dialog?.textContent).toContain(
      "Are you sure you want to remove this image? This action cannot be undone.",
    );

    const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      return Response.json({ key: images[0]!.key, collection: "admin" });
    }) as typeof fetch;

    try {
      const confirm = Array.from(
        dialog!.querySelectorAll<HTMLButtonElement>(".modal-action button"),
      ).find((button) => button.textContent?.trim() === "Remove");
      expect(confirm).not.toBeUndefined();
      confirm!.click();
      await new Promise((resolve) => setTimeout(resolve, 30));

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe(
        `/admin/api/images/${encodeURIComponent(images[0]!.key)}?collection=admin`,
      );
      expect(calls[0]?.init?.method).toBe("DELETE");
      expect(root.querySelectorAll("figure")).toHaveLength(1);
      expect(root.querySelector("figcaption")?.textContent).toBe("Image 2");
      expect(dialog?.hasAttribute("open")).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("closes the confirmation dialog without removing when cancelled", async () => {
    const root = mountTemplate(ImageGallery, {
      images: [image(1)],
      canRemoveImage: true,
    });

    const dialog = root.querySelector<HTMLDialogElement>("dialog[role='alertdialog']");
    root.querySelector<HTMLButtonElement>("figure button")!.click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(dialog?.hasAttribute("open")).toBe(true);

    const cancel = Array.from(
      dialog!.querySelectorAll<HTMLButtonElement>(".modal-action button"),
    ).find((button) => button.textContent?.trim() === "Cancel");
    cancel!.click();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(dialog?.hasAttribute("open")).toBe(false);
    expect(root.querySelectorAll("figure")).toHaveLength(1);
  });
});
