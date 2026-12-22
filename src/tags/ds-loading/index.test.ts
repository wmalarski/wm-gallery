import { describe, expect, it } from "vite-plus/test";
import LoadingComponent from "./index.marko";
import { loadingRecipe } from "./loading.recipe";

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

  it("renders an accessible status indicator", async () => {
    const html = await LoadingComponent.render({
      type: "dots",
      size: "lg",
      color: "primary",
      label: "Saving",
    });

    expect(html).toMatch(/role=("status"|status)/);
    expect(html).toMatch(/aria-label=("Saving"|Saving)/);
    expect(html).toContain("loading-dots");
    expect(html).toContain("loading-lg");
    expect(html).toContain("text-primary");
    expect(html).toContain("sr-only");
  });

  it("uses a default label", async () => {
    const html = await LoadingComponent.render({});

    expect(html).toMatch(/aria-label=("Loading"|Loading)/);
    expect(html).toContain("loading-spinner");
  });
});
