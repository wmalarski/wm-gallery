import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Alert from "./index.marko";
import AlertStory from "./stories.fixture.marko";
import type { alertRecipe } from "./alert.recipe";

type AlertInput = Omit<Marko.Input<"div">, "content"> &
  VariantProps<typeof alertRecipe> & {
    icon?: string;
    content?: string;
  };

export default {
  title: "Design System/Alert",
  component: Alert,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI alert supporting semantic colors, orientations, visual variants and an optional icon.",
      },
    },
  },
  argTypes: {
    content: {
      control: "text",
      description: "Alert message content.",
      table: { category: "Content" },
    },
    icon: {
      control: "text",
      description: "Optional icon rendered before the content.",
      table: { category: "Content" },
    },
    color: {
      control: "select",
      options: ["error", "info", "success", "warning"],
      description: "Semantic alert color.",
    },
    orientation: {
      control: "select",
      options: ["horizontal", "vertical"],
      description: "Layout orientation.",
    },
    variant: {
      control: "select",
      options: ["dash", "outline", "soft"],
      description: "Visual style variant.",
    },
  },
  render: (args) => ({
    component: AlertStory,
    input: args,
  }),
} satisfies Meta<AlertInput>;

export const Success: Story<AlertInput> = {
  args: {
    color: "success",
    content: "Saved successfully.",
  },
};

export const WithIcon: Story<AlertInput> = {
  args: {
    color: "info",
    content: "Your changes are available to review.",
    icon: "ℹ",
  },
};

export const Outline: Story<AlertInput> = {
  args: {
    color: "warning",
    content: "Your trial ends in three days.",
    variant: "outline",
  },
};

export const Soft: Story<AlertInput> = {
  args: {
    color: "error",
    content: "Something went wrong.",
    variant: "soft",
  },
};

export const Vertical: Story<AlertInput> = {
  args: {
    color: "info",
    content: "Vertical alerts stack their content.",
    orientation: "vertical",
  },
};
