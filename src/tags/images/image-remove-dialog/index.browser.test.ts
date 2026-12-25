import { afterEach, describe, expect, it } from "vite-plus/test";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import ImageRemoveDialog from "./index.marko";

afterEach(cleanupMountedTemplates);

const KEY = "0000000000001-01ARZ3NDEKTSV4RRFFQ69G5FAV.jpg";

function clickButtonByText(root: HTMLElement, text: string): void {
  const button = Array.from(root.querySelectorAll<HTMLButtonElement>("button")).find(
    (candidate) => candidate.textContent?.trim() === text,
  );
  expect(button).not.toBeUndefined();
  button!.click();
}

describe("image-remove-dialog", () => {
  it("renders an alert dialog with confirmation and cancellation actions", () => {
    const root = mountTemplate(ImageRemoveDialog, {
      open: true,
      imageKey: KEY,
      collection: "public",
    });

    const dialog = root.querySelector<HTMLDialogElement>("dialog[role='alertdialog']");
    expect(dialog?.hasAttribute("open")).toBe(true);
    expect(dialog?.textContent).toContain("Remove image");
    expect(dialog?.textContent).toContain(
      "Are you sure you want to remove this image? This action cannot be undone.",
    );
    expect(dialog?.querySelector(".modal-action")?.textContent).toContain("Cancel");
    expect(dialog?.querySelector(".modal-action")?.textContent).toContain("Remove");
  });

  it("closes without deleting when cancelled", () => {
    const changes: boolean[] = [];
    const root = mountTemplate(ImageRemoveDialog, {
      open: true,
      imageKey: KEY,
      collection: "public",
      openChange: (open: boolean) => changes.push(open),
    });

    clickButtonByText(root, "Cancel");
    expect(changes).toEqual([false]);
  });

  it("deletes the image from the selected collection after confirmation", async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const removed: string[] = [];
    const changes: boolean[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push({ url, init });
      return Response.json({ key: KEY, collection: "admin" });
    }) as typeof fetch;

    try {
      const root = mountTemplate(ImageRemoveDialog, {
        open: true,
        imageKey: KEY,
        collection: "admin",
        openChange: (open: boolean) => changes.push(open),
        onRemoved: (key: string) => removed.push(key),
      });

      clickButtonByText(root, "Remove");
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(calls).toHaveLength(1);
      expect(calls[0]?.url).toBe(`/admin/api/images/${encodeURIComponent(KEY)}?collection=admin`);
      expect(calls[0]?.init?.method).toBe("DELETE");
      expect(removed).toEqual([KEY]);
      expect(changes).toEqual([false]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("shows an error alert and keeps the dialog open when deletion fails", async () => {
    const removed: string[] = [];
    const changes: boolean[] = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(null, { status: 500 })) as typeof fetch;

    try {
      const root = mountTemplate(ImageRemoveDialog, {
        open: true,
        imageKey: KEY,
        collection: "public",
        openChange: (open: boolean) => changes.push(open),
        onRemoved: (key: string) => removed.push(key),
      });

      clickButtonByText(root, "Remove");
      await new Promise((resolve) => {
        setTimeout(resolve, 30);
      });

      expect(root.querySelector("[role='alert']")?.textContent).toBe(
        "The image could not be removed. Please try again.",
      );
      expect(removed).toEqual([]);
      expect(changes).toEqual([]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(ImageRemoveDialog, {
      open: true,
      imageKey: KEY,
      collection: "public",
    });

    await expectNoAccessibilityViolations(root);
  });
});
