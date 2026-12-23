import { afterEach, describe, expect, it } from "vite-plus/test";
import TextareaComponent from "./index.marko";
import { textareaRecipe } from "./textarea.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-textarea", () => {
  it("applies recipe variants", () => {
    const classes = textareaRecipe({
      color: "secondary",
      size: "xl",
      variant: "ghost",
    });

    expect(classes).toContain("textarea");
    expect(classes).toContain("textarea-secondary");
    expect(classes).toContain("textarea-xl");
    expect(classes).toContain("textarea-ghost");
  });

  it("renders label, hint and textarea attributes", () => {
    const root = mountTemplate(TextareaComponent, {
      label: "Notes",
      name: "notes",
      rows: 4,
      placeholder: "Write something",
      hint: "Optional",
      size: "lg",
      color: "info",
    });

    expect(root.textContent).toContain("Notes");
    expect(root.textContent).toContain("Optional");

    const textarea = root.querySelector<HTMLTextAreaElement>("textarea");
    expect(textarea?.name).toBe("notes");
    expect(textarea?.rows).toBe(4);
    expect(textarea?.placeholder).toBe("Write something");
    expect(textarea?.classList.contains("textarea-info")).toBe(true);
    expect(textarea?.classList.contains("textarea-lg")).toBe(true);
  });

  it("shows the error state with aria-invalid", () => {
    const root = mountTemplate(TextareaComponent, {
      error: "Too long",
    });

    const textarea = root.querySelector("textarea");
    expect(textarea?.classList.contains("textarea-error")).toBe(true);
    expect(textarea?.getAttribute("aria-invalid")).toBe("true");
    expect(root.textContent).toContain("Too long");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(TextareaComponent, {
      label: "Notes",
      name: "notes",
      hint: "Optional",
    });

    await expectNoAccessibilityViolations(root);
  });
});
