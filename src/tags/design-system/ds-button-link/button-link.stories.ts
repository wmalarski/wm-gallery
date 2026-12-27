import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import ButtonLink from "./index.marko";
import ButtonLinkStory from "./stories.fixture.marko";
import type { buttonLinkRecipe } from "./button-link.recipe";

type ButtonLinkInput = Omit<Marko.Input<"a">, "content"> &
  VariantProps<typeof buttonLinkRecipe> & {
    content?: string;
  };

export default {
  title: "Design System/Button Link",
  component: ButtonLink,
  parameters: {
    docs: {
      description: {
        component:
          "Anchor styled as a DaisyUI button, reusing the button recipe variants, colors, sizes, shapes and loading/disabled states.",
      },
    },
  },
  argTypes: {
    content: {
      control: "text",
      description: "Link label content.",
      table: { category: "Content" },
    },
    href: {
      control: "text",
      description: "Link destination.",
      table: { category: "Native attributes" },
    },
    color: {
      control: "select",
      options: ["accent", "error", "info", "neutral", "primary", "secondary", "success", "warning"],
      description: "Semantic button color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Button size.",
      table: { defaultValue: { summary: "md" } },
    },
    variant: {
      control: "select",
      options: ["dash", "ghost", "link", "outline", "soft"],
      description: "Visual style variant.",
    },
    shape: {
      control: "select",
      options: ["block", "circle", "square", "wide"],
      description: "Button shape.",
    },
    behaviour: {
      control: "select",
      options: ["active", "disabled"],
      description: "Button interaction state styling.",
    },
    isLoading: {
      control: "boolean",
      description: "Shows a loading spinner and marks the link busy.",
      table: { defaultValue: { summary: "false" } },
    },
  },
  render: (args) => ({
    component: ButtonLinkStory,
    input: args,
  }),
} satisfies Meta<ButtonLinkInput>;

export const Primary: Story<ButtonLinkInput> = {
  args: {
    color: "primary",
    content: "Open admin",
    href: "/admin",
    size: "md",
  },
};

export const Ghost: Story<ButtonLinkInput> = {
  args: {
    color: "neutral",
    content: "View image",
    href: "/admin/images/example.jpg",
    variant: "ghost",
  },
};

export const Outline: Story<ButtonLinkInput> = {
  args: {
    color: "secondary",
    content: "Outline link",
    href: "/admin",
    variant: "outline",
  },
};

export const Link: Story<ButtonLinkInput> = {
  args: {
    color: "primary",
    content: "Text link",
    href: "/admin",
    variant: "link",
  },
};

export const Loading: Story<ButtonLinkInput> = {
  args: {
    color: "primary",
    content: "Loading",
    href: "/admin",
    isLoading: true,
  },
};
