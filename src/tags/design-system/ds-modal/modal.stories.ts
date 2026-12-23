import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants";
import Modal from "./index.marko";
import ModalStory from "./stories.fixture.marko";
import { modalBoxRecipe, modalRecipe } from "./modal.recipe";

type ModalInput = Omit<Marko.Input<"dialog">, "open"> &
  VariantProps<typeof modalBoxRecipe> &
  Pick<VariantProps<typeof modalRecipe>, "position"> & {
    open?: boolean;
    title?: string;
    content?: string;
    actions?: string;
  };

export default {
  title: "Design System/Modal",
  component: Modal,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI dialog modal with optional title, body and action slot, plus position and size variants.",
      },
    },
  },
  argTypes: {
    open: {
      control: "boolean",
      description: "Whether the dialog is open.",
    },
    title: {
      control: "text",
      description: "Optional modal title.",
      table: { category: "Content" },
    },
    content: {
      control: "text",
      description: "Modal body content.",
      table: { category: "Content" },
    },
    actions: {
      control: "text",
      description: "Action section markup.",
      table: { category: "Slots" },
    },
    position: {
      control: "select",
      options: ["bottom", "end", "middle", "start", "top"],
      description: "Modal placement within the viewport.",
    },
    size: {
      control: "select",
      options: ["sm", "md", "lg", "xl", "full"],
      description: "Modal box width.",
      table: { defaultValue: { summary: "md" } },
    },
  },
  render: (args) => ({
    component: ModalStory,
    input: args,
  }),
} satisfies Meta<ModalInput>;

export const Open: Story<ModalInput> = {
  args: {
    open: true,
    position: "middle",
    title: "Confirm",
    content: "Are you sure you want to continue?",
  },
};

export const WithActions: Story<ModalInput> = {
  args: {
    open: true,
    position: "middle",
    title: "Delete project",
    content: "This action cannot be undone.",
    actions:
      '<button class="btn btn-sm">Cancel</button><button class="btn btn-error btn-sm">Delete</button>',
  },
};

export const Large: Story<ModalInput> = {
  args: {
    open: true,
    position: "middle",
    size: "lg",
    title: "Large modal",
    content: "A wider modal box for richer content.",
  },
};

export const Bottom: Story<ModalInput> = {
  args: {
    open: true,
    position: "bottom",
    title: "Bottom sheet",
    content: "Anchored to the bottom edge of the viewport.",
  },
};
