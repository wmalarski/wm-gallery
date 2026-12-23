import { afterEach, describe, expect, it } from "vite-plus/test";
import BadgeFixture from "./test.fixture.marko";
import { badgeRecipe } from "./badge.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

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

  it("renders badge content and classes", () => {
    const root = mountTemplate(BadgeFixture, {
      color: "success",
      size: "sm",
      variant: "outline",
      class: "uppercase",
    });

    const badge = root.querySelector("span");
    expect(badge?.classList.contains("badge-success")).toBe(true);
    expect(badge?.classList.contains("badge-sm")).toBe(true);
    expect(badge?.classList.contains("badge-outline")).toBe(true);
    expect(badge?.classList.contains("uppercase")).toBe(true);
    expect(badge?.textContent).toContain("New");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(BadgeFixture, {
      color: "success",
      size: "sm",
      variant: "outline",
    });

    await expectNoAccessibilityViolations(root);
  });
});
