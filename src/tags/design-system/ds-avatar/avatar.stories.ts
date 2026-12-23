import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants";
import Avatar from "./index.marko";
import { avatarRecipe } from "./avatar.recipe";

type AvatarInput = Omit<Marko.Input<"div">, "size"> &
  VariantProps<typeof avatarRecipe> & {
    src?: string;
    alt?: string;
    initials?: string;
  };

const avatarSrc =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%236366f1'/%3E%3Ccircle cx='32' cy='24' r='12' fill='%23ffffff'/%3E%3Cpath d='M12 60c2-14 10-22 20-22s18 8 20 22' fill='%23ffffff'/%3E%3C/svg%3E";

export default {
  title: "Design System/Avatar",
  component: Avatar,
  parameters: {
    docs: {
      description: {
        component:
          "Circular avatar that renders an image or initials fallback, with optional online/offline status.",
      },
    },
  },
  argTypes: {
    src: {
      control: "text",
      description: "Image URL. When omitted, initials or alt text are shown.",
    },
    alt: {
      control: "text",
      description: "Accessible image text and initials fallback source.",
    },
    initials: {
      control: "text",
      description: "Initials rendered when no image is provided.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Avatar size.",
      table: { defaultValue: { summary: "md" } },
    },
    status: {
      control: "select",
      options: ["online", "offline"],
      description: "Optional presence indicator.",
    },
  },
} satisfies Meta<AvatarInput>;

export const WithImage: Story<AvatarInput> = {
  args: {
    src: avatarSrc,
    alt: "Ada Lovelace",
    size: "lg",
  },
};

export const Initials: Story<AvatarInput> = {
  args: {
    initials: "AL",
    size: "md",
  },
};

export const Online: Story<AvatarInput> = {
  args: {
    src: avatarSrc,
    alt: "Ada Lovelace",
    status: "online",
    size: "lg",
  },
};

export const Offline: Story<AvatarInput> = {
  args: {
    src: avatarSrc,
    alt: "Ada Lovelace",
    status: "offline",
    size: "lg",
  },
};

export const ExtraSmall: Story<AvatarInput> = {
  args: {
    initials: "XS",
    size: "xs",
  },
};
