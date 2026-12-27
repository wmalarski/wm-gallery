import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Button from "./index.marko";
import ButtonStory from "./stories.fixture.marko";
import type { buttonRecipe } from "./button.recipe";

type ButtonInput = Omit<Marko.Input<"button">, "content"> &
  VariantProps<typeof buttonRecipe> & {
    content?: string;
  };

export default {
  title: "Design System/Button",
  component: Button,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI button with semantic colors, sizes, shapes, behavior and loading states.",
      },
    },
  },
  argTypes: {
    content: {
      control: "text",
      description: "Button label content.",
      table: { category: "Content" },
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
      description: "Shows a loading spinner and disables interaction.",
      table: { defaultValue: { summary: "false" } },
    },
    disabled: {
      control: "boolean",
      description: "Native disabled attribute.",
      table: { category: "Native attributes" },
    },
  },
  render: (args) => ({
    component: ButtonStory,
    input: args,
  }),
} satisfies Meta<ButtonInput>;

export const Primary: Story<ButtonInput> = {
  args: {
    color: "primary",
    content: "Save changes",
    size: "md",
  },
};

export const Outline: Story<ButtonInput> = {
  args: {
    color: "secondary",
    content: "Outline",
    variant: "outline",
  },
};

export const Soft: Story<ButtonInput> = {
  args: {
    color: "success",
    content: "Soft",
    variant: "soft",
  },
};

export const Ghost: Story<ButtonInput> = {
  args: {
    color: "neutral",
    content: "Ghost",
    variant: "ghost",
  },
};

export const Loading: Story<ButtonInput> = {
  args: {
    color: "primary",
    content: "Saving",
    isLoading: true,
  },
};

export const Disabled: Story<ButtonInput> = {
  args: {
    color: "neutral",
    content: "Disabled",
    disabled: true,
  },
};

export const Circle: Story<ButtonInput> = {
  args: {
    color: "accent",
    content: "★",
    shape: "circle",
  },
};
