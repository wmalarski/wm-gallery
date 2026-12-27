import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Modal from "./index.marko";
import ModalStory from "./stories.fixture.marko";
import type { modalBoxRecipe, modalRecipe } from "./modal.recipe";

type ModalInput = Omit<Marko.Input<"dialog">, "open" | "content"> &
  VariantProps<typeof modalBoxRecipe> &
  Pick<VariantProps<typeof modalRecipe>, "position"> & {
    open?: boolean;
    title?: string;
    content?: string;
    showActions?: boolean;
    cancelLabel?: string;
    confirmLabel?: string;
    danger?: boolean;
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
    showActions: {
      control: "boolean",
      description: "Show cancel and confirm action buttons.",
      table: { category: "Slots" },
    },
    cancelLabel: {
      control: "text",
      description: "Cancel action label.",
      table: { category: "Slots" },
    },
    confirmLabel: {
      control: "text",
      description: "Confirm action label.",
      table: { category: "Slots" },
    },
    danger: {
      control: "boolean",
      description: "Render the confirm action with error color.",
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
    showActions: true,
    cancelLabel: "Cancel",
    confirmLabel: "Delete",
    danger: true,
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
