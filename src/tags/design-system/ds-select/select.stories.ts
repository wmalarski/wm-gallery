import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Select from "./index.marko";
import SelectStory from "./stories.fixture.marko";
import type { selectRecipe } from "./select.recipe";

type SelectStoryInput = Omit<Marko.Input<"select">, "size" | "content"> &
  VariantProps<typeof selectRecipe> & {
    label?: string;
    hint?: string;
    error?: string;
    content?: string;
  };

const options = [
  '<option value="alpha">Alpha</option>',
  '<option value="beta">Beta</option>',
  '<option value="gamma">Gamma</option>',
].join("");

export default {
  title: "Design System/Select",
  component: Select,
  parameters: {
    docs: {
      description: {
        component:
          "Select input with label, hint and error states, semantic colors and sizes. Option elements are passed as body content.",
      },
    },
  },
  argTypes: {
    content: {
      control: "text",
      description: "Option elements passed as the select body.",
      table: { category: "Content" },
    },
    label: {
      control: "text",
      description: "Field label.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text shown below the select when there is no error.",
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
      description: "Semantic select color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Select size.",
      table: { defaultValue: { summary: "md" } },
    },
    variant: {
      control: "select",
      options: ["ghost"],
      description: "Visual style variant.",
    },
    disabled: {
      control: "boolean",
      table: { category: "Native attributes" },
    },
  },
  render: (args) => ({
    component: SelectStory,
    input: {
      ...args,
      content: args.content ?? options,
    },
  }),
} satisfies Meta<SelectStoryInput>;

export const Default: Story<SelectStoryInput> = {
  args: {
    label: "Fruit",
    name: "fruit",
    hint: "Pick one option.",
    content: options,
  },
};

export const ErrorState: Story<SelectStoryInput> = {
  args: {
    label: "Fruit",
    name: "fruit",
    content: options,
    error: "Choose a fruit to continue.",
  },
};

export const Success: Story<SelectStoryInput> = {
  args: {
    label: "Environment",
    name: "environment",
    color: "success",
    content: options,
  },
};

export const Ghost: Story<SelectStoryInput> = {
  args: {
    label: "Filter",
    name: "filter",
    variant: "ghost",
    content: options,
  },
};

export const Disabled: Story<SelectStoryInput> = {
  args: {
    label: "Region",
    name: "region",
    content: options,
    disabled: true,
  },
};
