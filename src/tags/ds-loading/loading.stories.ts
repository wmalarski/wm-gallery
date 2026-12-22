import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants";
import Loading from "./index.marko";
import { loadingRecipe } from "./loading.recipe";

type LoadingInput = Marko.Input<"span"> &
  VariantProps<typeof loadingRecipe> & {
    label?: string;
  };

export default {
  title: "Design System/Loading",
  component: Loading,
  parameters: {
    docs: {
      description: {
        component:
          "Accessible loading status indicator with DaisyUI animation types, semantic colors and sizes.",
      },
    },
  },
  argTypes: {
    label: {
      control: "text",
      description: "Screen-reader status label.",
      table: { defaultValue: { summary: "Loading" } },
    },
    type: {
      control: "select",
      options: ["ball", "bars", "dots", "infinity", "ring", "spinner"],
      description: "Loading animation style.",
      table: { defaultValue: { summary: "spinner" } },
    },
    color: {
      control: "select",
      options: ["accent", "error", "info", "neutral", "primary", "secondary", "success", "warning"],
      description: "Semantic indicator color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Indicator size.",
      table: { defaultValue: { summary: "md" } },
    },
  },
} satisfies Meta<LoadingInput>;

export const Default: Story<LoadingInput> = {
  args: {},
};

export const Dots: Story<LoadingInput> = {
  args: {
    type: "dots",
    color: "primary",
    label: "Saving",
    size: "lg",
  },
};

export const Bars: Story<LoadingInput> = {
  args: {
    type: "bars",
    color: "success",
    size: "lg",
  },
};

export const Ring: Story<LoadingInput> = {
  args: {
    type: "ring",
    color: "secondary",
    label: "Loading results",
  },
};

export const InfinityLoader: Story<LoadingInput> = {
  name: "Infinity",
  args: {
    type: "infinity",
    color: "info",
    size: "xl",
  },
};
