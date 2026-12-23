import { afterEach, describe, expect, it } from "vite-plus/test";
import ModalFixture from "./test.fixture.marko";
import { modalBoxRecipe, modalRecipe } from "./modal.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-modal", () => {
  it("applies recipe variants", () => {
    expect(modalRecipe({ position: "middle" })).toContain("modal-middle");
    expect(modalRecipe({})).not.toContain("modal-middle");

    const boxClasses = modalBoxRecipe({ size: "lg" });
    expect(boxClasses).toContain("modal-box");
    expect(boxClasses).toContain("max-w-lg");
    expect(modalBoxRecipe({})).toContain("max-w-md");
  });

  it("renders an open dialog with title, body and actions", () => {
    const root = mountTemplate(ModalFixture, {
      open: true,
      title: "Confirm",
      position: "middle",
      size: "lg",
      class: "backdrop-blur",
    });

    const dialog = root.querySelector("dialog");
    expect(dialog?.hasAttribute("open")).toBe(true);
    expect(dialog?.classList.contains("modal-middle")).toBe(true);
    expect(dialog?.classList.contains("backdrop-blur")).toBe(true);

    const box = root.querySelector(".modal-box");
    expect(box?.classList.contains("max-w-lg")).toBe(true);
    expect(root.textContent).toContain("Confirm");
    expect(root.textContent).toContain("Modal body");
    expect(root.textContent).toContain("Close");
    expect(root.querySelector(".modal-action")).not.toBeNull();
    expect(root.querySelector("form.modal-backdrop[method='dialog'] button")).not.toBeNull();
    const labelledBy = dialog?.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    expect(root.querySelector(`#${labelledBy}`)?.textContent).toBe("Confirm");
  });

  it("omits the open attribute when closed", () => {
    const root = mountTemplate(ModalFixture, {});

    const dialog = root.querySelector("dialog");
    expect(dialog).not.toBeNull();
    expect(dialog?.hasAttribute("open")).toBe(false);
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(ModalFixture, {
      open: true,
      title: "Confirm",
    });

    await expectNoAccessibilityViolations(root);
  });
});
