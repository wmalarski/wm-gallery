import { afterEach, describe, expect, it } from "vite-plus/test";
import FileInput from "./index.marko";
import { fileInputRecipe } from "./file-input.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-file-input", () => {
  it("applies recipe variants and merges custom classes", () => {
    const classes = fileInputRecipe({
      color: "primary",
      size: "lg",
      variant: "ghost",
      class: "w-72",
    });

    expect(classes).toContain("file-input");
    expect(classes).toContain("file-input-primary");
    expect(classes).toContain("file-input-lg");
    expect(classes).toContain("file-input-ghost");
    expect(classes).toContain("w-72");
  });

  it("renders a labelled file input with native attributes", () => {
    const root = mountTemplate(FileInput, {
      color: "primary",
      hint: "JPEG or PNG, up to 10 MB.",
      label: "Upload image",
      name: "file",
      accept: "image/jpeg,image/png",
      required: true,
      size: "sm",
      class: "w-72",
    });

    expect(root.textContent).toContain("Upload image");
    expect(root.textContent).toContain("JPEG or PNG, up to 10 MB.");

    const input = root.querySelector<HTMLInputElement>("input");
    expect(input?.type).toBe("file");
    expect(input?.name).toBe("file");
    expect(input?.accept).toBe("image/jpeg,image/png");
    expect(input?.required).toBe(true);
    expect(input?.classList.contains("file-input-primary")).toBe(true);
    expect(input?.classList.contains("file-input-sm")).toBe(true);
    expect(input?.classList.contains("w-72")).toBe(true);
  });

  it("shows the error state instead of the hint", () => {
    const root = mountTemplate(FileInput, {
      color: "primary",
      error: "Choose a JPEG or PNG file.",
      hint: "Ignored hint",
    });

    const input = root.querySelector("input");
    expect(input?.classList.contains("file-input-error")).toBe(true);
    expect(input?.classList.contains("file-input-primary")).toBe(false);
    expect(input?.getAttribute("aria-invalid")).toBe("true");
    expect(root.textContent).toContain("Choose a JPEG or PNG file.");
    expect(root.textContent).not.toContain("Ignored hint");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(FileInput, {
      label: "Upload image",
      hint: "JPEG or PNG, up to 10 MB.",
      name: "file",
      accept: "image/jpeg,image/png",
    });

    await expectNoAccessibilityViolations(root);
  });
});
