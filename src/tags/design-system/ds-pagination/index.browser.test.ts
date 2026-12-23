import { afterEach, describe, expect, it } from "vite-plus/test";
import PaginationFixture from "./test.fixture.marko";
import { paginationItemRecipe, paginationRecipe } from "./pagination.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

function linksByText(root: HTMLElement): Record<string, HTMLAnchorElement> {
  return Object.fromEntries(
    Array.from(root.querySelectorAll<HTMLAnchorElement>("a")).map((link) => [
      link.textContent?.trim() ?? "",
      link,
    ]),
  );
}

describe("ds-pagination", () => {
  it("applies recipe variants", () => {
    expect(paginationRecipe({ class: "mt-6" })).toContain("mt-6");
    expect(paginationRecipe({ class: "mt-6" })).toContain("flex");

    const active = paginationItemRecipe({ size: "lg", state: "active" });
    expect(active).toContain("btn");
    expect(active).toContain("join-item");
    expect(active).toContain("btn-lg");
    expect(active).toContain("btn-active");

    const disabled = paginationItemRecipe({ size: "xs", state: "disabled" });
    expect(disabled).toContain("btn-xs");
    expect(disabled).toContain("btn-disabled");
  });

  it("renders numbered links, previous/next links, and the active page", () => {
    const root = mountTemplate(PaginationFixture, {
      page: 2,
      totalPages: 3,
      basePath: "/photos",
      label: "Photo pages",
      previousLabel: "Prev",
      nextLabel: "Next",
      pageLabelPrefix: "Page",
    });

    const nav = root.querySelector("nav");
    expect(nav?.getAttribute("aria-label")).toBe("Photo pages");
    expect(nav?.classList.contains("flex")).toBe(true);
    expect(root.querySelector(".join")).not.toBeNull();
    expect(root.querySelectorAll(".join-item")).toHaveLength(5);

    const links = linksByText(root);
    expect(links.Prev?.getAttribute("href")).toBe("/photos?page=1");
    expect(links.Prev?.rel).toBe("prev");
    expect(links["1"]?.getAttribute("href")).toBe("/photos?page=1");
    expect(links["1"]?.getAttribute("aria-label")).toBe("Page 1");
    expect(links["3"]?.getAttribute("href")).toBe("/photos?page=3");
    expect(links.Next?.getAttribute("href")).toBe("/photos?page=3");
    expect(links.Next?.rel).toBe("next");

    const current = root.querySelector("[aria-current='page']");
    expect(current?.textContent).toBe("2");
    expect(current?.classList.contains("btn-active")).toBe(true);
  });

  it("renders disabled boundary controls on the first and last pages", () => {
    const first = mountTemplate(PaginationFixture, {
      page: 1,
      totalPages: 2,
      previousLabel: "Previous",
      nextLabel: "Next",
      size: "sm",
    });

    expect(linksByText(first).Previous).toBeUndefined();
    expect(linksByText(first).Next?.getAttribute("href")).toBe("/gallery?page=2");
    const firstDisabled = first.querySelector("[aria-disabled='true']");
    expect(firstDisabled?.textContent?.trim()).toBe("Previous");
    expect(firstDisabled?.classList.contains("btn-disabled")).toBe(true);
    expect(firstDisabled?.classList.contains("btn-sm")).toBe(true);

    cleanupMountedTemplates();

    const last = mountTemplate(PaginationFixture, {
      page: 2,
      totalPages: 2,
      previousLabel: "Previous",
      nextLabel: "Next",
    });

    expect(linksByText(last).Previous?.getAttribute("href")).toBe("/gallery?page=1");
    expect(linksByText(last).Next).toBeUndefined();
    expect(last.querySelector("[aria-disabled='true']")?.textContent?.trim()).toBe("Next");
  });

  it("does not render navigation when there is only one page", () => {
    const root = mountTemplate(PaginationFixture, {
      page: 1,
      totalPages: 1,
    });

    expect(root.querySelector("nav")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(PaginationFixture, {
      page: 2,
      totalPages: 3,
      label: "Photo pages",
      previousLabel: "Previous",
      nextLabel: "Next",
    });

    await expectNoAccessibilityViolations(root);
  });
});
