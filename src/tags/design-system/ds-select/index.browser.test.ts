import { afterEach, describe, expect, it } from "vite-plus/test";
import SelectFixture from "./test.fixture.marko";
import { selectRecipe } from "./select.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-select", () => {
  it("applies recipe variants", () => {
    const classes = selectRecipe({
      color: "success",
      size: "sm",
      variant: "ghost",
    });

    expect(classes).toContain("select");
    expect(classes).toContain("select-success");
    expect(classes).toContain("select-sm");
    expect(classes).toContain("select-ghost");
  });

  it("renders options, label and native select attributes", () => {
    const root = mountTemplate(SelectFixture, {
      label: "Fruit",
      name: "fruit",
      hint: "Pick one",
      color: "success",
      size: "lg",
    });

    const select = root.querySelector("select") as HTMLSelectElement | null;
    expect(select?.name).toBe("fruit");
    expect(select?.classList.contains("select-success")).toBe(true);
    expect(select?.classList.contains("select-lg")).toBe(true);
    expect(Array.from(select?.options ?? []).map((option) => option.text)).toEqual([
      "Alpha",
      "Beta",
    ]);
    expect(root.textContent).toContain("Fruit");
    expect(root.textContent).toContain("Pick one");
  });

  it("shows the error state", () => {
    const root = mountTemplate(SelectFixture, {
      error: "Choose a fruit",
    });

    const select = root.querySelector("select");
    expect(select?.classList.contains("select-error")).toBe(true);
    expect(select?.getAttribute("aria-invalid")).toBe("true");
    expect(root.textContent).toContain("Choose a fruit");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(SelectFixture, {
      label: "Fruit",
      name: "fruit",
      hint: "Pick one",
    });

    await expectNoAccessibilityViolations(root);
  });
});
