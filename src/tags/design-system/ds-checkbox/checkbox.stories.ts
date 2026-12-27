import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Checkbox from "./index.marko";
import type { checkboxRecipe } from "./checkbox.recipe";

type CheckboxInput = Omit<Marko.Input<"input">, "size" | "type"> &
  VariantProps<typeof checkboxRecipe> & {
    label?: string;
  };

export default {
  title: "Design System/Checkbox",
  component: Checkbox,
  parameters: {
    docs: {
      description: {
        component: "Labelled checkbox input styled with DaisyUI semantic colors and sizes.",
      },
    },
  },
  argTypes: {
    label: {
      control: "text",
      description: "Label text rendered beside the checkbox.",
      table: { category: "Content" },
    },
    color: {
      control: "select",
      options: ["accent", "error", "info", "neutral", "primary", "secondary", "success", "warning"],
      description: "Semantic checkbox color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Checkbox size.",
      table: { defaultValue: { summary: "md" } },
    },
    checked: {
      control: "boolean",
      description: "Whether the checkbox is checked.",
      table: { category: "Native attributes" },
    },
    disabled: {
      control: "boolean",
      description: "Disables the checkbox.",
      table: { category: "Native attributes" },
    },
  },
} satisfies Meta<CheckboxInput>;

export const Default: Story<CheckboxInput> = {
  args: {
    label: "Accept terms and conditions",
    name: "terms",
  },
};

export const Checked: Story<CheckboxInput> = {
  args: {
    label: "Email notifications",
    checked: true,
    color: "success",
  },
};

export const Disabled: Story<CheckboxInput> = {
  args: {
    label: "Unavailable option",
    disabled: true,
  },
};

export const SmallPrimary: Story<CheckboxInput> = {
  args: {
    label: "Remember me",
    color: "primary",
    size: "sm",
  },
};
