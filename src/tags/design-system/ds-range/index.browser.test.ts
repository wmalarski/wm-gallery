import { afterEach, describe, expect, it } from "vite-plus/test";
import RangeComponent from "./index.marko";
import { rangeRecipe } from "./range.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-range", () => {
  it("applies recipe variants", () => {
    const classes = rangeRecipe({
      color: "warning",
      size: "lg",
    });

    expect(classes).toContain("range");
    expect(classes).toContain("range-warning");
    expect(classes).toContain("range-lg");
  });

  it("renders a labelled range input with native attributes", () => {
    const root = mountTemplate(RangeComponent, {
      label: "Contrast",
      name: "contrast",
      min: 50,
      max: 200,
      step: 5,
      value: 120,
      color: "primary",
      size: "sm",
      class: "rounded-none",
    });

    const range = root.querySelector<HTMLInputElement>("input[type='range']");
    expect(range?.name).toBe("contrast");
    expect(range?.min).toBe("50");
    expect(range?.max).toBe("200");
    expect(range?.step).toBe("5");
    expect(range?.value).toBe("120");
    expect(range?.classList.contains("range-primary")).toBe(true);
    expect(range?.classList.contains("range-sm")).toBe(true);
    expect(range?.classList.contains("rounded-none")).toBe(true);
    expect(root.textContent).toContain("Contrast");
  });

  it("renders an error state", () => {
    const root = mountTemplate(RangeComponent, {
      label: "Contrast",
      error: "Out of range",
    });

    const range = root.querySelector<HTMLInputElement>("input[type='range']");
    expect(range?.classList.contains("range-error")).toBe(true);
    expect(range?.getAttribute("aria-invalid")).toBe("true");
    expect(root.textContent).toContain("Out of range");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(RangeComponent, {
      label: "Contrast",
      min: 50,
      max: 200,
      value: 100,
    });

    await expectNoAccessibilityViolations(root);
  });
});
