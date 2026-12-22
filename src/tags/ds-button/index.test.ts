import { describe, expect, it } from "vite-plus/test";
import ButtonFixture from "./test.fixture.marko";
import { buttonRecipe } from "./button.recipe";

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
  });

  it("renders a button with content and native attributes", async () => {
    const html = await ButtonFixture.render({
      color: "primary",
      size: "lg",
      type: "submit",
      disabled: true,
    });

    expect(html).toContain("<button");
    expect(html).toContain("Click me");
    expect(html).toContain("btn-primary");
    expect(html).toContain("btn-lg");
    expect(html).toMatch(/type=("submit"|submit)/);
    expect(html).toMatch(/\bdisabled\b/);
  });
});
