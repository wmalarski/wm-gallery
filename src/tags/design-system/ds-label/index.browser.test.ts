import { afterEach, describe, expect, it } from "vite-plus/test";
import LabelFixture from "./test.fixture.marko";
import { labelRecipe } from "./label.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-label", () => {
  it("applies recipe variants and merges custom classes", () => {
    expect(labelRecipe().split(" ")).toContain("label");
    expect(labelRecipe({ variant: "default", class: "text-sm" }).split(" ")).toContain("text-sm");

    const floatingClasses = labelRecipe({ variant: "floating" }).split(" ");
    expect(floatingClasses).toContain("floating-label");
    expect(floatingClasses).not.toContain("label");
  });

  it("renders a label element with content, native attributes and custom classes", () => {
    const root = mountTemplate(LabelFixture, {
      content: "Email",
      for: "email",
      class: "cursor-pointer",
    });

    const label = root.querySelector("label");
    expect(label?.classList.contains("label")).toBe(true);
    expect(label?.classList.contains("cursor-pointer")).toBe(true);
    expect(label?.getAttribute("for")).toBe("email");
    expect(label?.textContent).toBe("Email");
  });

  it("supports alternate elements", () => {
    const spanRoot = mountTemplate(LabelFixture, {
      as: "span",
      content: "https://",
    });
    expect(spanRoot.querySelector("span.label")?.textContent).toBe("https://");

    const paragraphRoot = mountTemplate(LabelFixture, {
      as: "p",
      content: "Helper text",
    });
    expect(paragraphRoot.querySelector("p.label")?.textContent).toBe("Helper text");
  });

  it("renders the floating label class", () => {
    const root = mountTemplate(LabelFixture, {
      variant: "floating",
      content: "Email",
    });

    const label = root.querySelector("label");
    expect(label?.classList.contains("floating-label")).toBe(true);
    expect(label?.classList.contains("label")).toBe(false);
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(LabelFixture, {
      content: "Email",
      for: "email",
    });

    await expectNoAccessibilityViolations(root);
  });
});
