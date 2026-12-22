import { describe, expect, it } from "vite-plus/test";
import CardComponent from "./index.marko";
import CardFixture from "./test.fixture.marko";
import { cardRecipe } from "./card.recipe";

describe("ds-card", () => {
  it("applies recipe variants", () => {
    const classes = cardRecipe({
      orientation: "side",
      size: "lg",
      variant: "border",
    });

    expect(classes).toContain("card");
    expect(classes).toContain("card-side");
    expect(classes).toContain("card-lg");
    expect(classes).toContain("card-border");
  });

  it("renders header, body and footer sections", async () => {
    const html = await CardFixture.render({
      orientation: "side",
      size: "lg",
      variant: "border",
      class: "w-96",
    });

    expect(html).toContain("card-body");
    expect(html).toContain("card-side");
    expect(html).toContain("card-lg");
    expect(html).toContain("card-border");
    expect(html).toContain("w-96");
    expect(html).toContain("Featured");
    expect(html).toContain("Card body text");
    expect(html).toContain("card-actions");
    expect(html).toContain("Footer link");
  });

  it("renders a title when no header slot is provided", async () => {
    const html = await CardComponent.render({
      title: "Plain title",
    });

    expect(html).toMatch(/<h2 class=("card-title"|card-title)>Plain title<\/h2>/);
  });
});
