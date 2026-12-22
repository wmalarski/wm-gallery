import { describe, expect, it } from "vite-plus/test";
import BadgeFixture from "./test.fixture.marko";
import { badgeRecipe } from "./badge.recipe";

describe("ds-badge", () => {
  it("applies recipe variants", () => {
    const classes = badgeRecipe({
      color: "accent",
      size: "lg",
      variant: "soft",
    });

    expect(classes).toContain("badge");
    expect(classes).toContain("badge-accent");
    expect(classes).toContain("badge-lg");
    expect(classes).toContain("badge-soft");
  });

  it("renders badge content and classes", async () => {
    const html = await BadgeFixture.render({
      color: "success",
      size: "sm",
      variant: "outline",
      class: "uppercase",
    });

    expect(html).toContain("<span");
    expect(html).toContain("New");
    expect(html).toContain("badge-success");
    expect(html).toContain("badge-sm");
    expect(html).toContain("badge-outline");
    expect(html).toContain("uppercase");
  });
});
