import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Input from "./index.marko";
import type { inputRecipe } from "./input.recipe";

type InputStoryInput = Omit<Marko.Input<"input">, "size"> &
  VariantProps<typeof inputRecipe> & {
    label?: string;
    hint?: string;
    error?: string;
  };

export default {
  title: "Design System/Input",
  component: Input,
  parameters: {
    docs: {
      description: {
        component:
          "Text input with label, hint and error states, semantic colors, sizes and native input attributes.",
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
      description: "Helper text shown below the input when there is no error.",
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
      description: "Semantic input color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Input size.",
      table: { defaultValue: { summary: "md" } },
    },
    variant: {
      control: "select",
      options: ["ghost"],
      description: "Visual style variant.",
    },
    placeholder: {
      control: "text",
      table: { category: "Native attributes" },
    },
    disabled: {
      control: "boolean",
      table: { category: "Native attributes" },
    },
  },
} satisfies Meta<InputStoryInput>;

export const Default: Story<InputStoryInput> = {
  args: {
    label: "Email",
    name: "email",
    placeholder: "you@example.com",
    hint: "We never share your address.",
  },
};

export const ErrorState: Story<InputStoryInput> = {
  args: {
    label: "Email",
    name: "email",
    value: "not-an-email",
    error: "Enter a valid email address.",
  },
};

export const Primary: Story<InputStoryInput> = {
  args: {
    label: "Username",
    name: "username",
    placeholder: "ada",
    color: "primary",
  },
};

export const Ghost: Story<InputStoryInput> = {
  args: {
    label: "Search",
    name: "query",
    placeholder: "Search projects",
    variant: "ghost",
  },
};

export const Disabled: Story<InputStoryInput> = {
  args: {
    label: "Account ID",
    name: "accountId",
    value: "acct_12345",
    disabled: true,
  },
};
