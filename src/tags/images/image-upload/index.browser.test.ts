import { afterEach, describe, expect, it } from "vite-plus/test";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import ImageUpload from "./index.marko";

afterEach(cleanupMountedTemplates);

describe("image-upload", () => {
  it("renders an Add image dialog posting to the admin upload endpoint", () => {
    const root = mountTemplate(ImageUpload, { collection: "admin" });

    const trigger = root.querySelector<HTMLButtonElement>("button");
    expect(trigger?.textContent?.trim()).toBe("Add image");
    expect(root.querySelector("dialog")?.hasAttribute("open")).toBe(false);

    const form = root.querySelector<HTMLFormElement>("form");
    expect(form?.id).toBe("image-upload-admin-form");
    expect(form?.getAttribute("method")).toBe("post");
    expect(form?.getAttribute("action")).toBe("/admin/api/images");
    expect(form?.getAttribute("enctype")).toBe("multipart/form-data");

    const collection = form?.querySelector<HTMLInputElement>('input[name="collection"]');
    expect(collection?.value).toBe("admin");

    expect(form?.querySelector("fieldset legend")?.textContent).toBe("Image details");
    const file = form?.querySelector<HTMLInputElement>('input[name="file"]');
    expect(file?.type).toBe("file");
    expect(file?.accept).toBe("image/jpeg,image/png,image/webp");
    expect(file?.required).toBe(true);

    expect(form?.querySelector('input[name="title"]')).not.toBeNull();
    expect(form?.querySelector('input[name="alt"]')).not.toBeNull();

    const actions = root.querySelector(".modal-action");
    expect(actions).not.toBeNull();
    const submit = actions?.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(submit?.textContent?.trim()).toBe("Upload image");
    expect(submit?.getAttribute("form")).toBe(form?.id);
  });

  it("renders a public upload dialog posting to the admin upload endpoint", () => {
    const root = mountTemplate(ImageUpload, { collection: "public" });

    const form = root.querySelector<HTMLFormElement>("form");
    expect(form?.id).toBe("image-upload-public-form");
    expect(form?.getAttribute("action")).toBe("/admin/api/images");

    const collection = form?.querySelector<HTMLInputElement>('input[name="collection"]');
    expect(collection?.value).toBe("public");
  });

  it("opens and closes the dialog with its buttons", async () => {
    const root = mountTemplate(ImageUpload, { collection: "public" });
    const [trigger, cancel] = [...root.querySelectorAll<HTMLButtonElement>("button")];
    const dialog = root.querySelector("dialog");

    trigger!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    expect(dialog?.hasAttribute("open")).toBe(true);

    cancel!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    expect(dialog?.hasAttribute("open")).toBe(false);
  });

  it("has no accessibility violations with the dialog open", async () => {
    const root = mountTemplate(ImageUpload, { collection: "admin" });
    const trigger = root.querySelector<HTMLButtonElement>("button");

    trigger!.click();
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });

    await expectNoAccessibilityViolations(root);
  });
});
