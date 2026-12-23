import { afterEach, describe, expect, it } from "vite-plus/test";
import LoadingComponent from "./index.marko";
import { loadingRecipe } from "./loading.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-loading", () => {
  it("applies recipe variants and defaults", () => {
    const classes = loadingRecipe({});

    expect(classes).toContain("loading");
    expect(classes).toContain("loading-md");
    expect(classes).toContain("loading-spinner");

    const colored = loadingRecipe({
      type: "dots",
      size: "lg",
      color: "primary",
    });

    expect(colored).toContain("loading-dots");
    expect(colored).toContain("loading-lg");
    expect(colored).toContain("text-primary");
  });

  it("renders an accessible status indicator", () => {
    const root = mountTemplate(LoadingComponent, {
      type: "dots",
      size: "lg",
      color: "primary",
      label: "Saving",
    });

    const status = root.querySelector("[role='status']");
    expect(status?.getAttribute("aria-label")).toBe("Saving");
    expect(status?.classList.contains("loading-dots")).toBe(true);
    expect(status?.classList.contains("loading-lg")).toBe(true);
    expect(status?.classList.contains("text-primary")).toBe(true);
    expect(status?.querySelector(".sr-only")?.textContent).toBe("Saving");
  });

  it("uses a default label", () => {
    const root = mountTemplate(LoadingComponent, {});

    const status = root.querySelector("[role='status']");
    expect(status?.getAttribute("aria-label")).toBe("Loading");
    expect(status?.classList.contains("loading-spinner")).toBe(true);
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(LoadingComponent, {
      type: "dots",
      size: "lg",
      label: "Saving",
    });

    await expectNoAccessibilityViolations(root);
  });
});
