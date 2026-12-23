import { afterEach, describe, expect, it } from "vite-plus/test";
import InputComponent from "./index.marko";
import { inputRecipe } from "./input.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-input", () => {
  it("applies recipe variants and merges custom classes", () => {
    const classes = inputRecipe({
      color: "primary",
      size: "lg",
      variant: "ghost",
      class: "w-72",
    });

    expect(classes).toContain("input");
    expect(classes).toContain("input-primary");
    expect(classes).toContain("input-lg");
    expect(classes).toContain("input-ghost");
    expect(classes).toContain("w-72");
  });

  it("renders label, hint and input attributes", () => {
    const root = mountTemplate(InputComponent, {
      color: "primary",
      hint: "We never share it",
      label: "Email",
      name: "email",
      placeholder: "you@example.com",
      size: "sm",
      class: "w-72",
    });

    expect(root.textContent).toContain("Email");
    expect(root.textContent).toContain("We never share it");

    const input = root.querySelector<HTMLInputElement>("input");
    expect(input?.name).toBe("email");
    expect(input?.placeholder).toBe("you@example.com");
    expect(input?.classList.contains("input-primary")).toBe(true);
    expect(input?.classList.contains("input-sm")).toBe(true);
    expect(input?.classList.contains("w-72")).toBe(true);
  });

  it("shows the error state instead of the hint", () => {
    const root = mountTemplate(InputComponent, {
      color: "primary",
      error: "Email is required",
      hint: "Ignored hint",
    });

    const input = root.querySelector("input");
    expect(input?.classList.contains("input-error")).toBe(true);
    expect(input?.classList.contains("input-primary")).toBe(false);
    expect(input?.getAttribute("aria-invalid")).toBe("true");
    expect(root.textContent).toContain("Email is required");
    expect(root.textContent).not.toContain("Ignored hint");
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(InputComponent, {
      label: "Email",
      hint: "We never share it",
      name: "email",
      type: "email",
      placeholder: "you@example.com",
    });

    await expectNoAccessibilityViolations(root);
  });
});
