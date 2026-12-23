import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants";
import Badge from "./index.marko";
import BadgeStory from "./stories.fixture.marko";
import { badgeRecipe } from "./badge.recipe";

type BadgeInput = Omit<Marko.Input<"span">, "content"> &
  VariantProps<typeof badgeRecipe> & {
    content?: string;
  };

export default {
  title: "Design System/Badge",
  component: Badge,
  parameters: {
    docs: {
      description: {
        component:
          "Compact DaisyUI badge for labels, counts and statuses in semantic colors and variants.",
      },
    },
  },
  argTypes: {
    content: {
      control: "text",
      description: "Badge label content.",
      table: { category: "Content" },
    },
    color: {
      control: "select",
      options: ["accent", "error", "info", "neutral", "primary", "secondary", "success", "warning"],
      description: "Semantic badge color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Badge size.",
      table: { defaultValue: { summary: "md" } },
    },
    variant: {
      control: "select",
      options: ["dash", "ghost", "outline", "soft"],
      description: "Visual style variant.",
    },
  },
  render: (args) => ({
    component: BadgeStory,
    input: args,
  }),
} satisfies Meta<BadgeInput>;

export const Default: Story<BadgeInput> = {
  args: {
    content: "New",
    color: "primary",
  },
};

export const Soft: Story<BadgeInput> = {
  args: {
    content: "Beta",
    color: "accent",
    variant: "soft",
  },
};

export const Outline: Story<BadgeInput> = {
  args: {
    content: "Draft",
    color: "neutral",
    variant: "outline",
  },
};

export const Success: Story<BadgeInput> = {
  args: {
    content: "Active",
    color: "success",
    size: "sm",
  },
};

export const Error: Story<BadgeInput> = {
  args: {
    content: "Failed",
    color: "error",
    variant: "dash",
  },
};
