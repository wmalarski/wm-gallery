import { afterEach, describe, expect, it } from "vite-plus/test";
import type { GalleryImage } from "@/integrations/gallery";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import AdminImageGallery from "./index.marko";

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

describe("admin-image-gallery", () => {
  it("renders images in ds-cards with update and remove actions", () => {
    const root = mountTemplate(AdminImageGallery, {
      images: [image(1), image(2)],
      nextCursor: "cursor-1",
      mediaBaseUrl: "/admin/api/media/admin",
      collection: "admin",
    });

    expect(root.querySelectorAll(".card")).toHaveLength(2);
    expect(root.querySelector("img")?.getAttribute("src")).toBe(
      "/admin/api/media/admin/0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
    );
    expect(buttonByText(root, "Update")).toBeDefined();
    expect(buttonByText(root, "Remove")).toBeDefined();
    expect(root.querySelectorAll(".card button")).toHaveLength(4);
    expect(root.querySelector("button[aria-label='Update Image 1']")?.textContent?.trim()).toBe(
      "Update",
    );
    expect(root.querySelector("button[aria-label='Remove Image 1']")?.textContent?.trim()).toBe(
      "Remove",
    );
    const detailLinks = [...root.querySelectorAll<HTMLAnchorElement>(".card a")];
    expect(detailLinks).toHaveLength(2);
    expect(detailLinks[0]?.textContent?.trim()).toBe("Details");
    expect(detailLinks[0]?.getAttribute("href")).toBe(
      "/admin/images/0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg?collection=admin",
    );
    expect(detailLinks[0]?.getAttribute("aria-label")).toBe("Details for Image 1");
    expect(buttonByText(root, "Load more")).toBeDefined();
    expect(root.querySelectorAll("dialog")).toHaveLength(0);
  });

  it("loads more images from the matching collection endpoint and appends them", async () => {
    const root = mountTemplate(AdminImageGallery, {
      images: [image(1)],
      nextCursor: "cursor-1",
      collection: "admin",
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
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe("/admin/api/images?cursor=cursor-1&collection=admin");
      expect(calls[0]?.init?.method).toBe("GET");
      expect(root.querySelectorAll(".card")).toHaveLength(2);
      expect(root.querySelectorAll(".card-body p")[1]?.textContent).toBe("Image 2");
      expect(buttonByText(root, "Load more")).toBeDefined();

      buttonByText(root, "Load more")!.click();
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(calls).toHaveLength(2);
      expect(calls[1]?.url).toBe("/admin/api/images?cursor=cursor-2&collection=admin");
      expect(root.querySelectorAll(".card")).toHaveLength(3);
      expect(buttonByText(root, "Load more")).toBeUndefined();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("uses the admin endpoint when loading more public collection images", async () => {
    const root = mountTemplate(AdminImageGallery, {
      images: [image(1)],
      nextCursor: "cursor-public",
      collection: "public",
    });

    const originalFetch = globalThis.fetch;
    let requestUrl = "";
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      requestUrl =
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      return Response.json({ items: [image(2)], nextCursor: null });
    }) as typeof fetch;

    try {
      buttonByText(root, "Load more")!.click();
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(requestUrl).toBe("/admin/api/images?cursor=cursor-public&collection=public");
      expect(root.querySelectorAll(".card")).toHaveLength(2);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("uses the admin media endpoint for public collection images by default", () => {
    const root = mountTemplate(AdminImageGallery, {
      images: [image(1)],
      collection: "public",
    });

    expect(root.querySelector("img")?.getAttribute("src")).toBe(
      "/admin/api/media/public/0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg",
    );
  });

  it("opens the update dialog and updates the image card after saving", async () => {
    const images = [image(1), image(2)];
    const root = mountTemplate(AdminImageGallery, {
      images,
      collection: "public",
    });

    expect(root.querySelectorAll("dialog")).toHaveLength(0);
    buttonByText(root, "Update")!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    const dialog = root.querySelector<HTMLDialogElement>("dialog[open]");
    expect(root.querySelectorAll("dialog")).toHaveLength(1);
    expect(dialog).not.toBeNull();
    expect(dialog?.hasAttribute("open")).toBe(true);
    expect(dialog?.querySelector<HTMLInputElement>('input[name="title"]')?.value).toBe("Image 1");

    const titleInput = dialog!.querySelector<HTMLInputElement>('input[name="title"]')!;
    const altInput = dialog!.querySelector<HTMLInputElement>('input[name="alt"]')!;
    titleInput.value = "Updated title";
    titleInput.dispatchEvent(new Event("input", { bubbles: true }));
    altInput.value = "Updated alt";
    altInput.dispatchEvent(new Event("input", { bubbles: true }));

    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const originalFetch = globalThis.fetch;
    const updated = image(1, { title: "Updated title", alt: "Updated alt" });
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      return Response.json({ image: updated });
    }) as typeof fetch;

    try {
      const save = buttonByText(dialog!, "Save changes");
      expect(save).not.toBeUndefined();
      save!.click();
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe(
        `/admin/api/images/${encodeURIComponent(images[0]!.key)}?collection=public`,
      );
      expect(calls[0]?.init?.method).toBe("PATCH");
      expect(JSON.parse(calls[0]?.init?.body as string)).toEqual({
        title: "Updated title",
        alt: "Updated alt",
      });

      expect(root.querySelectorAll("dialog")).toHaveLength(0);
      expect(root.querySelector(".card-body p")?.textContent).toBe("Updated title");
      expect(root.querySelector("img")?.alt).toBe("Updated alt");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("confirms and removes an image from the admin collection", async () => {
    const images = [image(1), image(2)];
    const root = mountTemplate(AdminImageGallery, {
      images,
      collection: "admin",
    });

    expect(root.querySelectorAll("dialog")).toHaveLength(0);

    buttonByText(root, "Remove")!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    const dialog = root.querySelector<HTMLDialogElement>("dialog[role='alertdialog']");
    expect(root.querySelectorAll("dialog")).toHaveLength(1);
    expect(dialog).not.toBeNull();
    expect(dialog?.hasAttribute("open")).toBe(true);
    expect(dialog?.textContent).toContain(
      "Are you sure you want to remove this image? This action cannot be undone.",
    );

    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      return Response.json({ key: images[0]!.key, collection: "admin" });
    }) as typeof fetch;

    try {
      const confirm = buttonByText(dialog!, "Remove");
      expect(confirm).not.toBeUndefined();
      confirm!.click();
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe(
        `/admin/api/images/${encodeURIComponent(images[0]!.key)}?collection=admin`,
      );
      expect(calls[0]?.init?.method).toBe("DELETE");
      expect(root.querySelectorAll("figure")).toHaveLength(1);
      expect(root.querySelector(".card-body p")?.textContent).toBe("Image 2");
      expect(root.querySelectorAll("dialog")).toHaveLength(0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("closes the confirmation dialog without removing when cancelled", async () => {
    const root = mountTemplate(AdminImageGallery, {
      images: [image(1)],
    });

    buttonByText(root, "Remove")!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    const dialog = root.querySelector<HTMLDialogElement>("dialog[role='alertdialog']");
    expect(dialog?.hasAttribute("open")).toBe(true);

    const cancel = buttonByText(dialog!, "Cancel");
    cancel!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    expect(root.querySelectorAll("dialog")).toHaveLength(0);
    expect(root.querySelectorAll("figure")).toHaveLength(1);
  });

  it("has no accessibility violations for admin cards", async () => {
    const root = mountTemplate(AdminImageGallery, {
      images: [image(1), image(2)],
      nextCursor: "cursor-1",
      mediaBaseUrl: "/admin/api/media/admin",
      collection: "admin",
    });

    await expectNoAccessibilityViolations(root);
  });
});
