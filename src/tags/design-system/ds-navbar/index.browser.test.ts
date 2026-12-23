import { afterEach, describe, expect, it } from "vite-plus/test";
import NavbarFixture from "./test.fixture.marko";
import {
  navbarCenterRecipe,
  navbarEndRecipe,
  navbarRecipe,
  navbarStartRecipe,
} from "./navbar.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-navbar", () => {
  it("applies recipe variants", () => {
    const classes = navbarRecipe({
      color: "neutral",
      class: "sticky top-0",
    });

    expect(classes).toContain("navbar");
    expect(classes).toContain("shadow-sm");
    expect(classes).toContain("bg-neutral");
    expect(classes).toContain("text-neutral-content");
    expect(classes).toContain("sticky");
    expect(classes).toContain("top-0");
    expect(navbarRecipe({})).toContain("bg-base-100");
    expect(navbarStartRecipe()).toContain("navbar-start");
    expect(navbarCenterRecipe()).toContain("navbar-center");
    expect(navbarEndRecipe()).toContain("navbar-end");
  });

  it("renders navigation sections, body content and native attributes", () => {
    const root = mountTemplate(NavbarFixture, {
      color: "primary",
      class: "px-4",
      "aria-label": "Main navigation",
    });

    const nav = root.querySelector("nav");
    expect(nav).not.toBeNull();
    expect(nav?.classList.contains("navbar")).toBe(true);
    expect(nav?.classList.contains("bg-primary")).toBe(true);
    expect(nav?.classList.contains("text-primary-content")).toBe(true);
    expect(nav?.classList.contains("px-4")).toBe(true);
    expect(nav?.getAttribute("aria-label")).toBe("Main navigation");
    expect(nav?.querySelector(".navbar-start a")?.getAttribute("href")).toBe("/");
    expect(nav?.querySelector(".navbar-start a")?.textContent).toBe("Home");
    expect(nav?.querySelector(".navbar-center")?.textContent).toBe("Center");
    expect(nav?.querySelector(".navbar-end a")?.getAttribute("href")).toBe("/admin");
    expect(nav?.querySelector(".navbar-end a")?.textContent).toBe("Admin");
    expect(nav?.textContent).toContain("Navbar content");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(NavbarFixture, {
      "aria-label": "Main navigation",
    });

    await expectNoAccessibilityViolations(root);
  });
});
