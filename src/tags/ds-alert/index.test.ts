import { describe, expect, it } from "vite-plus/test";
import AlertFixture from "./test.fixture.marko";
import { alertRecipe } from "./alert.recipe";

describe("ds-alert", () => {
  it("applies recipe variants", () => {
    const classes = alertRecipe({
      color: "success",
      orientation: "vertical",
      variant: "soft",
    });

    expect(classes).toContain("alert");
    expect(classes).toContain("alert-success");
    expect(classes).toContain("alert-vertical");
    expect(classes).toContain("alert-soft");
  });

  it("renders an alert role, icon and content", async () => {
    const html = await AlertFixture.render({
      color: "success",
      variant: "outline",
      icon: "✓",
      class: "shadow-none",
    });

    expect(html).toMatch(/role=("alert"|alert)/);
    expect(html).toContain("alert-success");
    expect(html).toContain("alert-outline");
    expect(html).toContain("shadow-none");
    expect(html).toContain("✓");
    expect(html).toContain("Saved successfully");
  });
});
