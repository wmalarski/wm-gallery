import { afterEach, describe, expect, it } from "vite-plus/test";
import AlertFixture from "./test.fixture.marko";
import { alertRecipe } from "./alert.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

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

  it("renders an alert role, icon and content", () => {
    const root = mountTemplate(AlertFixture, {
      color: "success",
      variant: "outline",
      icon: "✓",
      class: "shadow-none",
    });

    const alert = root.querySelector("[role='alert']");
    expect(alert?.tagName).toBe("DIV");
    expect(alert?.classList.contains("alert-success")).toBe(true);
    expect(alert?.classList.contains("alert-outline")).toBe(true);
    expect(alert?.classList.contains("shadow-none")).toBe(true);
    expect(alert?.querySelector("[aria-hidden='true']")?.textContent).toBe("✓");
    expect(alert?.textContent).toContain("Saved successfully");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(AlertFixture, {
      color: "success",
      icon: "✓",
    });

    await expectNoAccessibilityViolations(root);
  });
});
