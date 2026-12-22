import { describe, expect, it } from "vite-plus/test";
import SelectFixture from "./test.fixture.marko";
import { selectRecipe } from "./select.recipe";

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

  it("renders options, label and native select attributes", async () => {
    const html = await SelectFixture.render({
      label: "Fruit",
      name: "fruit",
      hint: "Pick one",
      color: "success",
      size: "lg",
    });

    expect(html).toContain("<select");
    expect(html).toMatch(/name=("fruit"|fruit)/);
    expect(html).toContain("Fruit");
    expect(html).toContain("Pick one");
    expect(html).toContain("Alpha");
    expect(html).toContain("Beta");
    expect(html).toContain("select-success");
    expect(html).toContain("select-lg");
  });

  it("shows the error state", async () => {
    const html = await SelectFixture.render({
      error: "Choose a fruit",
    });

    expect(html).toContain("select-error");
    expect(html).toMatch(/aria-invalid=("true"|true)/);
    expect(html).toContain("Choose a fruit");
  });
});
