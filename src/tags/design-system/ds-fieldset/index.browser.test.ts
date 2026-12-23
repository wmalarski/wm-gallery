import { afterEach, describe, expect, it } from "vite-plus/test";
import FieldsetFixture from "./test.fixture.marko";
import { fieldsetRecipe } from "./fieldset.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-fieldset", () => {
  it("applies recipe variants and merges custom classes", () => {
    const classes = fieldsetRecipe({
      variant: "bordered",
      class: "w-96",
    });

    expect(classes).toContain("fieldset");
    expect(classes).toContain("border");
    expect(classes).toContain("bg-base-200");
    expect(classes).toContain("w-96");
    expect(fieldsetRecipe({})).toBe("fieldset");
  });

  it("renders legend, content and hint in a fieldset", () => {
    const root = mountTemplate(FieldsetFixture, {
      legend: "Page title",
      hint: "You can edit page title later on from settings.",
      variant: "bordered",
      class: "w-96",
    });

    const fieldset = root.querySelector("fieldset");
    expect(fieldset?.classList.contains("fieldset")).toBe(true);
    expect(fieldset?.classList.contains("bg-base-200")).toBe(true);
    expect(fieldset?.classList.contains("w-96")).toBe(true);
    expect(fieldset?.querySelector("legend")?.textContent).toBe("Page title");
    expect(fieldset?.querySelector("legend")?.classList.contains("fieldset-legend")).toBe(true);
    expect(fieldset?.textContent).toContain("You can edit page title later on from settings.");
    expect(fieldset?.querySelector("p.label")?.textContent).toBe(
      "You can edit page title later on from settings.",
    );
    expect(fieldset?.querySelector<HTMLInputElement>("input[name='title']")).not.toBeNull();
  });

  it("forwards native fieldset attributes", () => {
    const root = mountTemplate(FieldsetFixture, {
      legend: "Account",
      disabled: true,
      name: "account",
    });

    const fieldset = root.querySelector("fieldset");
    expect(fieldset?.disabled).toBe(true);
    expect(fieldset?.name).toBe("account");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(FieldsetFixture, {
      legend: "Page title",
      hint: "You can edit page title later on from settings.",
      variant: "bordered",
    });

    await expectNoAccessibilityViolations(root);
  });
});
