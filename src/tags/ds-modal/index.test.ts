import { describe, expect, it } from "vite-plus/test";
import ModalFixture from "./test.fixture.marko";
import { modalBoxRecipe, modalRecipe } from "./modal.recipe";

describe("ds-modal", () => {
  it("applies recipe variants", () => {
    expect(modalRecipe({ position: "middle" })).toContain("modal-middle");
    expect(modalRecipe({})).not.toContain("modal-middle");

    const boxClasses = modalBoxRecipe({ size: "lg" });
    expect(boxClasses).toContain("modal-box");
    expect(boxClasses).toContain("max-w-lg");
    expect(modalBoxRecipe({})).toContain("max-w-md");
  });

  it("renders an open dialog with title, body and actions", async () => {
    const html = await ModalFixture.render({
      open: true,
      title: "Confirm",
      position: "middle",
      size: "lg",
      class: "backdrop-blur",
    });

    expect(html).toContain("<dialog");
    expect(html).toMatch(/<dialog[^>]*\bopen\b/);
    expect(html).toContain("modal-middle");
    expect(html).toContain("backdrop-blur");
    expect(html).toContain("modal-box");
    expect(html).toContain("max-w-lg");
    expect(html).toContain("Confirm");
    expect(html).toContain("Modal body");
    expect(html).toContain("modal-action");
    expect(html).toContain("Close");
  });

  it("omits the open attribute when closed", async () => {
    const html = await ModalFixture.render({});

    expect(html).toContain("<dialog");
    expect(html).not.toMatch(/<dialog[^>]*\bopen\b/);
  });
});
