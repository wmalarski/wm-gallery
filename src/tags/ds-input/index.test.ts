import { describe, expect, it } from "vite-plus/test";
import InputComponent from "./index.marko";
import { inputRecipe } from "./input.recipe";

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

  it("renders label, hint and input attributes", async () => {
    const html = await InputComponent.render({
      color: "primary",
      hint: "We never share it",
      label: "Email",
      name: "email",
      placeholder: "you@example.com",
      size: "sm",
      class: "w-72",
    });

    expect(html).toContain("Email");
    expect(html).toContain("We never share it");
    expect(html).toMatch(/name=("email"|email)/);
    expect(html).toMatch(/placeholder=("you@example\.com"|you@example\.com)/);
    expect(html).toContain("input-primary");
    expect(html).toContain("input-sm");
    expect(html).toContain("w-72");
  });

  it("shows the error state instead of the hint", async () => {
    const html = await InputComponent.render({
      color: "primary",
      error: "Email is required",
      hint: "Ignored hint",
    });

    expect(html).toContain("input-error");
    expect(html).not.toContain("input-primary");
    expect(html).toMatch(/aria-invalid=("true"|true)/);
    expect(html).toContain("Email is required");
    expect(html).not.toContain("Ignored hint");
  });
});
