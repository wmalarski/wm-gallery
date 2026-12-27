import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import FileInput from "./index.marko";
import type { fileInputRecipe } from "./file-input.recipe";

type FileInputStoryInput = Omit<Marko.Input<"input">, "size" | "type"> &
  VariantProps<typeof fileInputRecipe> & {
    label?: string;
    hint?: string;
    error?: string;
  };

export default {
  title: "Design System/File Input",
  component: FileInput,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI file input with label, hint and error states, semantic colors, sizes and ghost styling.",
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
      description: "Semantic file input color.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "File input size.",
      table: { defaultValue: { summary: "md" } },
    },
    variant: {
      control: "select",
      options: ["ghost"],
      description: "Visual style variant.",
    },
    accept: {
      control: "text",
      description: "Accepted file types.",
      table: { category: "Native attributes" },
    },
    disabled: {
      control: "boolean",
      table: { category: "Native attributes" },
    },
  },
} satisfies Meta<FileInputStoryInput>;

export const Default: Story<FileInputStoryInput> = {
  args: {
    label: "Upload image",
    name: "file",
    accept: "image/jpeg,image/png",
    hint: "JPEG or PNG, up to 10 MB.",
  },
};

export const ErrorState: Story<FileInputStoryInput> = {
  args: {
    label: "Upload image",
    name: "file",
    accept: "image/jpeg,image/png",
    error: "Choose a JPEG or PNG file.",
  },
};

export const Primary: Story<FileInputStoryInput> = {
  args: {
    label: "Gallery asset",
    name: "file",
    color: "primary",
    accept: "image/jpeg,image/png",
  },
};

export const Small: Story<FileInputStoryInput> = {
  args: {
    label: "Thumbnail",
    name: "thumbnail",
    size: "sm",
    accept: "image/jpeg,image/png",
  },
};

export const Ghost: Story<FileInputStoryInput> = {
  args: {
    label: "Attachment",
    name: "attachment",
    variant: "ghost",
  },
};

export const Disabled: Story<FileInputStoryInput> = {
  args: {
    label: "Upload image",
    name: "file",
    accept: "image/jpeg,image/png",
    disabled: true,
  },
};
