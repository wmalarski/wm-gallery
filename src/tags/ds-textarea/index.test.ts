import { describe, expect, it } from "vite-plus/test";
import TextareaComponent from "./index.marko";
import { textareaRecipe } from "./textarea.recipe";

describe("ds-textarea", () => {
  it("applies recipe variants", () => {
    const classes = textareaRecipe({
      color: "secondary",
      size: "xl",
      variant: "ghost",
    });

    expect(classes).toContain("textarea");
    expect(classes).toContain("textarea-secondary");
    expect(classes).toContain("textarea-xl");
    expect(classes).toContain("textarea-ghost");
  });

  it("renders label, hint and textarea attributes", async () => {
    const html = await TextareaComponent.render({
      label: "Notes",
      name: "notes",
      rows: 4,
      placeholder: "Write something",
      hint: "Optional",
      size: "lg",
      color: "info",
    });

    expect(html).toContain("Notes");
    expect(html).toContain("Optional");
    expect(html).toMatch(/name=("notes"|notes)/);
    expect(html).toMatch(/rows=("4"|4)/);
    expect(html).toContain("textarea-info");
    expect(html).toContain("textarea-lg");
  });

  it("shows the error state with aria-invalid", async () => {
    const html = await TextareaComponent.render({
      error: "Too long",
    });

    expect(html).toContain("textarea-error");
    expect(html).toMatch(/aria-invalid=("true"|true)/);
    expect(html).toContain("Too long");
  });
});
