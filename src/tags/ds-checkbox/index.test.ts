import { describe, expect, it } from "vite-plus/test";
import CheckboxComponent from "./index.marko";
import { checkboxRecipe } from "./checkbox.recipe";

describe("ds-checkbox", () => {
  it("applies recipe variants", () => {
    const classes = checkboxRecipe({
      color: "warning",
      size: "lg",
    });

    expect(classes).toContain("checkbox");
    expect(classes).toContain("checkbox-warning");
    expect(classes).toContain("checkbox-lg");
  });

  it("renders a labelled checkbox", async () => {
    const html = await CheckboxComponent.render({
      label: "Accept terms",
      name: "terms",
      checked: true,
      color: "success",
      size: "sm",
      class: "rounded-none",
    });

    expect(html).toMatch(/type=("checkbox"|checkbox)/);
    expect(html).toMatch(/name=("terms"|terms)/);
    expect(html).toMatch(/\bchecked\b/);
    expect(html).toContain("Accept terms");
    expect(html).toContain("checkbox-success");
    expect(html).toContain("checkbox-sm");
    expect(html).toContain("rounded-none");
  });
});
