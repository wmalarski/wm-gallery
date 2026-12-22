import { describe, expect, it } from "vite-plus/test";
import AvatarComponent from "./index.marko";
import { avatarRecipe } from "./avatar.recipe";

describe("ds-avatar", () => {
  it("applies recipe variants", () => {
    const classes = avatarRecipe({
      size: "lg",
      status: "online",
    });

    expect(classes).toContain("avatar");
    expect(classes).toContain("w-16");
    expect(classes).toContain("avatar-online");
  });

  it("renders an image avatar with status", async () => {
    const html = await AvatarComponent.render({
      src: "/avatar.png",
      alt: "Ada Lovelace",
      size: "lg",
      status: "online",
      class: "ring-2",
    });

    expect(html).toContain("avatar-online");
    expect(html).toContain("w-16");
    expect(html).toContain("ring-2");
    expect(html).toMatch(/src=("\/avatar\.png"|\/avatar\.png)/);
    expect(html).toContain('alt="Ada Lovelace"');
    expect(html).not.toContain("avatar-placeholder");
  });

  it("renders initials when no image is provided", async () => {
    const html = await AvatarComponent.render({
      initials: "AL",
      size: "xs",
    });

    expect(html).toContain("avatar-placeholder");
    expect(html).toContain("w-8");
    expect(html).toContain("AL");
    expect(html).not.toContain("<img");
  });
});
