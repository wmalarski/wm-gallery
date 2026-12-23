import { afterEach, describe, expect, it } from "vite-plus/test";
import ButtonFixture from "./test.fixture.marko";
import { buttonRecipe } from "./button.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-button", () => {
  it("applies recipe variants", () => {
    const classes = buttonRecipe({
      color: "primary",
      size: "lg",
      variant: "outline",
      class: "rounded-full",
    });

    expect(classes).toContain("btn");
    expect(classes).toContain("btn-primary");
    expect(classes).toContain("btn-lg");
    expect(classes).toContain("btn-outline");
    expect(classes).toContain("rounded-full");
    expect(classes).not.toContain("flex");
  });

  it("renders a button with content and native attributes", () => {
    const root = mountTemplate(ButtonFixture, {
      color: "primary",
      size: "lg",
      type: "submit",
      disabled: true,
    });

    const button = root.querySelector<HTMLButtonElement>("button");
    expect(button?.textContent).toContain("Click me");
    expect(button?.classList.contains("btn-primary")).toBe(true);
    expect(button?.classList.contains("btn-lg")).toBe(true);
    expect(button?.type).toBe("submit");
    expect(button?.disabled).toBe(true);
    expect(button?.getAttribute("aria-disabled")).toBe("true");
  });

  it("disables the button for the disabled behaviour", () => {
    const root = mountTemplate(ButtonFixture, {
      behaviour: "disabled",
    });

    const button = root.querySelector<HTMLButtonElement>("button");
    expect(button?.classList.contains("btn-disabled")).toBe(true);
    expect(button?.disabled).toBe(true);
    expect(button?.getAttribute("aria-disabled")).toBe("true");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(ButtonFixture, {
      color: "primary",
      size: "lg",
    });

    await expectNoAccessibilityViolations(root);
  });

  it("sets busy and disabled attributes while loading", () => {
    const root = mountTemplate(ButtonFixture, {
      isLoading: true,
    });

    const button = root.querySelector<HTMLButtonElement>("button");
    expect(button?.classList.contains("after:loading")).toBe(true);
    expect(button?.classList.contains("after:loading-spinner")).toBe(true);
    expect(button?.disabled).toBe(true);
    expect(button?.getAttribute("aria-disabled")).toBe("true");
    expect(button?.getAttribute("aria-busy")).toBe("true");
  });
});
