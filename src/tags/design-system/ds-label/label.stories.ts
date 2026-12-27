import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Label from "./index.marko";
import LabelStory from "./stories.fixture.marko";
import type { labelRecipe } from "./label.recipe";

type LabelInput = Omit<Marko.Input<"label">, "content"> &
  VariantProps<typeof labelRecipe> & {
    as?: "div" | "label" | "p" | "span";
    content?: string;
    placeholder?: string;
    value?: string;
    withInput?: boolean;
  };

export default {
  title: "Design System/Label",
  component: Label,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI label component for input text labels and floating labels, with configurable rendered element and optional input wrapper examples.",
      },
    },
  },
  argTypes: {
    content: {
      control: "text",
      description: "Label text content.",
      table: { category: "Content" },
    },
    as: {
      control: "select",
      options: ["div", "label", "p", "span"],
      description: "Element used to render the label.",
      table: { defaultValue: { summary: "label" } },
    },
    variant: {
      control: "select",
      options: ["default", "floating"],
      description: "Visual variant: standard label or floating label.",
      table: { defaultValue: { summary: "default" } },
    },
    placeholder: {
      control: "text",
      description: "Placeholder used for input examples.",
      table: { category: "Examples" },
    },
    value: {
      control: "text",
      description: "Input value used for input examples.",
      table: { category: "Examples" },
    },
    withInput: {
      control: "boolean",
      description: "Render the label inside a DaisyUI input wrapper as a span.",
      table: { category: "Examples" },
    },
  },
  render: (args) => ({
    component: LabelStory,
    input: args,
  }),
} satisfies Meta<LabelInput>;

export const Default: Story<LabelInput> = {
  args: {
    content: "Label",
  },
};

export const InsideInput: Story<LabelInput> = {
  args: {
    content: "https://",
    as: "span",
    withInput: true,
    placeholder: "example.com",
  },
};

export const Floating: Story<LabelInput> = {
  args: {
    content: "Email",
    variant: "floating",
    placeholder: "you@example.com",
    value: "ada@example.com",
  },
};

export const Paragraph: Story<LabelInput> = {
  args: {
    content: "You can change this later in settings.",
    as: "p",
  },
};
