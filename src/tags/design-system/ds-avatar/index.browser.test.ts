import { afterEach, describe, expect, it } from "vite-plus/test";
import AvatarComponent from "./index.marko";
import { avatarRecipe } from "./avatar.recipe";
import { expectNoAccessibilityViolations } from "@/utils/test/a11y";
import { cleanupMountedTemplates, mountTemplate } from "@/utils/test/browser";

afterEach(cleanupMountedTemplates);

describe("ds-avatar", () => {
  it("applies recipe variants", () => {
    const classes = avatarRecipe({
      size: "lg",
      status: "online",
    });

    expect(classes).toContain("avatar");
    expect(classes).toContain("w-16");
    expect(classes).toContain("h-16");
    expect(classes).toContain("avatar-online");
  });

  it("renders an image avatar with status", () => {
    const root = mountTemplate(AvatarComponent, {
      src: "/avatar.png",
      alt: "Ada Lovelace",
      size: "lg",
      status: "online",
      class: "ring-2",
    });

    const avatar = root.firstElementChild;
    expect(avatar?.classList.contains("avatar-online")).toBe(true);
    expect(avatar?.classList.contains("w-16")).toBe(true);
    expect(avatar?.classList.contains("h-16")).toBe(true);
    expect(avatar?.classList.contains("ring-2")).toBe(true);
    expect(avatar?.classList.contains("avatar-placeholder")).toBe(false);

    const image = root.querySelector("img");
    expect(image?.getAttribute("src")).toBe("/avatar.png");
    expect(image?.getAttribute("alt")).toBe("Ada Lovelace");
  });

  it("renders initials when no image is provided", () => {
    const root = mountTemplate(AvatarComponent, {
      initials: "AL",
      size: "xs",
    });

    const avatar = root.firstElementChild;
    expect(avatar?.classList.contains("avatar-placeholder")).toBe(true);
    expect(avatar?.classList.contains("w-8")).toBe(true);
    expect(avatar?.classList.contains("h-8")).toBe(true);
    expect(avatar?.textContent).toContain("AL");
    expect(root.querySelector("img")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const root = mountTemplate(AvatarComponent, {
      src: "/avatar.png",
      alt: "Ada Lovelace",
      size: "lg",
      status: "online",
    });

    await expectNoAccessibilityViolations(root);
  });
});
