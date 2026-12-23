import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants";
import Textarea from "./index.marko";
import { textareaRecipe } from "./textarea.recipe";

type TextareaInput = Omit<Marko.Input<"textarea">, "size"> &
  VariantProps<typeof textareaRecipe> & {
    label?: string;
    hint?: string;
    error?: string;
  };

export default {
  title: "Design System/Textarea",
  component: Textarea,
  parameters: {
    docs: {
      description: {
        component:
          "Multi-line textarea with label, hint and error states, semantic colors and sizes.",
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
      description: "Helper text shown below the textarea when there is no error.",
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
      description: "Semantic textarea color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Textarea size.",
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
    rows: {
      control: "number",
      table: { category: "Native attributes" },
    },
    disabled: {
      control: "boolean",
      table: { category: "Native attributes" },
    },
  },
} satisfies Meta<TextareaInput>;

export const Default: Story<TextareaInput> = {
  args: {
    label: "Notes",
    name: "notes",
    placeholder: "Write something...",
    hint: "Optional notes are visible to your team.",
    rows: 4,
  },
};

export const ErrorState: Story<TextareaInput> = {
  args: {
    label: "Message",
    name: "message",
    value: "Too long message",
    rows: 4,
    error: "Message must be under 200 characters.",
  },
};

export const Info: Story<TextareaInput> = {
  args: {
    label: "Description",
    name: "description",
    color: "info",
    rows: 3,
    placeholder: "Describe your project",
  },
};

export const Ghost: Story<TextareaInput> = {
  args: {
    label: "Comment",
    name: "comment",
    variant: "ghost",
    rows: 3,
  },
};

export const Disabled: Story<TextareaInput> = {
  args: {
    label: "Read-only notes",
    name: "notes",
    value: "This value cannot be edited.",
    rows: 3,
    disabled: true,
  },
};
