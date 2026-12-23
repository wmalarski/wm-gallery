import { afterEach, describe, expect, it } from "vite-plus/test";
import CheckboxComponent from "./index.marko";
import { checkboxRecipe } from "./checkbox.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-checkbox", () => {
  it("applies recipe variants", () => {
    const classes = checkboxRecipe({
      color: "warning",
      size: "lg",
    });

    expect(classes).toContain("checkbox");
    expect(classes).toContain("checkbox-warning");
    expect(classes).toContain("checkbox-lg");
  });

  it("renders a labelled checkbox", () => {
    const root = mountTemplate(CheckboxComponent, {
      label: "Accept terms",
      name: "terms",
      checked: true,
      color: "success",
      size: "sm",
      class: "rounded-none",
    });

    const checkbox = root.querySelector<HTMLInputElement>("input[type='checkbox']");
    expect(checkbox?.type).toBe("checkbox");
    expect(checkbox?.name).toBe("terms");
    expect(checkbox?.checked).toBe(true);
    expect(checkbox?.classList.contains("checkbox-success")).toBe(true);
    expect(checkbox?.classList.contains("checkbox-sm")).toBe(true);
    expect(checkbox?.classList.contains("rounded-none")).toBe(true);
    expect(root.textContent).toContain("Accept terms");
    expect(root.querySelector("label.label")?.classList.contains("cursor-pointer")).toBe(true);
    expect(root.querySelector(".label-text")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(CheckboxComponent, {
      label: "Accept terms",
      name: "terms",
    });

    await expectNoAccessibilityViolations(root);
  });
});
