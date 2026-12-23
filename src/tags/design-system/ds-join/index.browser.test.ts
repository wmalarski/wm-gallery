import { afterEach, describe, expect, it } from "vite-plus/test";
import JoinFixture from "./test.fixture.marko";
import { joinItemRecipe, joinRecipe } from "./join.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-join", () => {
  it("applies recipe variants", () => {
    const classes = joinRecipe({
      orientation: "vertical",
      class: "w-fit",
    });

    expect(classes).toContain("join");
    expect(classes).toContain("join-vertical");
    expect(classes).toContain("w-fit");
    expect(joinItemRecipe()).toContain("join-item");
  });

  it("renders grouped join items with native attributes", () => {
    const root = mountTemplate(JoinFixture, {
      orientation: "responsive",
      class: "shadow-sm",
    });

    const join = root.querySelector(".join");
    expect(join?.tagName).toBe("DIV");
    expect(join?.classList.contains("join-vertical")).toBe(true);
    expect(join?.classList.contains("lg:join-horizontal")).toBe(true);
    expect(join?.classList.contains("shadow-sm")).toBe(true);
    expect(root.querySelectorAll(".join-item")).toHaveLength(3);
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(JoinFixture, {
      orientation: "responsive",
    });

    await expectNoAccessibilityViolations(root);
  });
});
