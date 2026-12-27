import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Range from "./index.marko";
import type { rangeRecipe } from "./range.recipe";

type RangeInput = Omit<Marko.Input<"input">, "size" | "type"> &
  VariantProps<typeof rangeRecipe> & {
    label?: string;
    hint?: string;
    error?: string;
  };

export default {
  title: "Design System/Range",
  component: Range,
  parameters: {
    docs: {
      description: {
        component:
          "Range slider input with label, hint and error states, semantic colors and sizes.",
      },
    },
  },
  argTypes: {
    label: {
      control: "text",
      description: "Field label.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text shown below the range when there is no error.",
      table: { category: "Content" },
    },
    error: {
      control: "text",
      description: "Error message. Forces the error color and aria-invalid.",
      table: { category: "Content" },
    },
    color: {
      control: "select",
      options: ["accent", "error", "info", "neutral", "primary", "secondary", "success", "warning"],
      description: "Semantic range color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Range size.",
      table: { defaultValue: { summary: "md" } },
    },
    min: {
      control: "number",
      description: "Minimum value.",
      table: { category: "Native attributes" },
    },
    max: {
      control: "number",
      description: "Maximum value.",
      table: { category: "Native attributes" },
    },
    step: {
      control: "number",
      description: "Step interval.",
      table: { category: "Native attributes" },
    },
    disabled: {
      control: "boolean",
      description: "Disables the range input.",
      table: { category: "Native attributes" },
    },
  },
} satisfies Meta<RangeInput>;

export const Default: Story<RangeInput> = {
  args: {
    label: "Volume",
    name: "volume",
    min: 0,
    max: 100,
    value: 50,
  },
};

export const Primary: Story<RangeInput> = {
  args: {
    label: "Contrast",
    name: "contrast",
    min: 50,
    max: 200,
    value: 120,
    color: "primary",
  },
};

export const ErrorState: Story<RangeInput> = {
  args: {
    label: "Range",
    name: "range",
    min: 0,
    max: 100,
    value: 25,
    error: "Choose a value within range.",
  },
};

export const Disabled: Story<RangeInput> = {
  args: {
    label: "Disabled range",
    name: "disabled-range",
    min: 0,
    max: 100,
    value: 50,
    disabled: true,
  },
};
