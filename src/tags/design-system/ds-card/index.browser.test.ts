import { afterEach, describe, expect, it } from "vite-plus/test";
import CardComponent from "./index.marko";
import CardFixture from "./test.fixture.marko";
import { cardRecipe } from "./card.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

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

  it("renders header, body and actions sections", () => {
    const root = mountTemplate(CardFixture, {
      orientation: "side",
      size: "lg",
      variant: "border",
      class: "w-96",
    });

    const card = root.querySelector(".card");
    expect(card?.classList.contains("card-side")).toBe(true);
    expect(card?.classList.contains("card-lg")).toBe(true);
    expect(card?.classList.contains("card-border")).toBe(true);
    expect(card?.classList.contains("w-96")).toBe(true);
    expect(card?.querySelector(".card-body")).not.toBeNull();
    expect(card?.textContent).toContain("Featured");
    expect(card?.textContent).toContain("Card body text");
    expect(card?.querySelector(".card-actions")?.textContent).toContain("Footer link");
  });

  it("renders a title when no header slot is provided", () => {
    const root = mountTemplate(CardComponent, {
      title: "Plain title",
    });

    expect(root.querySelector("h2.card-title")?.textContent).toBe("Plain title");
  });

  it("renders media as a direct figure child of the card", () => {
    const root = mountTemplate(CardFixture, {
      media: "/card-media.jpg",
      title: "Media card",
    });

    const card = root.querySelector(".card");
    const figure = card?.querySelector(":scope > figure");
    expect(figure).not.toBeNull();
    expect(figure?.querySelector("img")?.getAttribute("src")).toBe("/card-media.jpg");
    expect(card?.querySelector(":scope > .card-body")?.textContent).toContain("Card body text");
  });

  it("omits the card body when bodyless", () => {
    const root = mountTemplate(CardFixture, {
      media: "/card-media.jpg",
      bodyless: true,
    });

    expect(root.querySelector(".card > figure")).not.toBeNull();
    expect(root.querySelector(".card-body")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(CardFixture, {
      media: "/card-media.jpg",
      title: "Media card",
      orientation: "side",
      size: "lg",
      variant: "border",
    });

    await expectNoAccessibilityViolations(root);
  });
});
