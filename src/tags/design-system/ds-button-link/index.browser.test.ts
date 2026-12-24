import { afterEach, describe, expect, it } from "vite-plus/test";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";
import ButtonLinkFixture from "./test.fixture.marko";
import { buttonLinkRecipe } from "./button-link.recipe";

afterEach(cleanupMountedTemplates);

describe("ds-button-link", () => {
  it("applies recipe variants shared with ds-button", () => {
    const classes = buttonLinkRecipe({
      color: "primary",
      size: "lg",
      variant: "ghost",
      class: "text-xl",
    });

    expect(classes).toContain("btn");
    expect(classes).toContain("btn-primary");
    expect(classes).toContain("btn-lg");
    expect(classes).toContain("btn-ghost");
    expect(classes).toContain("text-xl");
  });

  it("renders an anchor with href, content, and native attributes", () => {
    const root = mountTemplate(ButtonLinkFixture, {
      href: "/admin/images/example.jpg",
      content: "View details",
      color: "primary",
      size: "sm",
      variant: "ghost",
      target: "_blank",
      rel: "noreferrer",
    });

    const link = root.querySelector<HTMLAnchorElement>("a");
    expect(link?.textContent).toBe("View details");
    expect(link?.getAttribute("href")).toBe("/admin/images/example.jpg");
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toBe("noreferrer");
    expect(link?.classList.contains("btn")).toBe(true);
    expect(link?.classList.contains("btn-primary")).toBe(true);
    expect(link?.classList.contains("btn-sm")).toBe(true);
    expect(link?.classList.contains("btn-ghost")).toBe(true);
  });

  it("marks disabled and loading links with aria state", () => {
    const root = mountTemplate(ButtonLinkFixture, {
      behaviour: "disabled",
      isLoading: true,
    });

    const link = root.querySelector<HTMLAnchorElement>("a");
    expect(link?.classList.contains("btn-disabled")).toBe(true);
    expect(link?.classList.contains("after:loading")).toBe(true);
    expect(link?.getAttribute("aria-disabled")).toBe("true");
    expect(link?.getAttribute("aria-busy")).toBe("true");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(ButtonLinkFixture, {
      href: "/admin",
      content: "Admin",
      color: "primary",
      size: "lg",
    });

    await expectNoAccessibilityViolations(root);
  });
});
