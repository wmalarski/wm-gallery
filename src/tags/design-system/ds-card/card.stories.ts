import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Card from "./index.marko";
import CardStory from "./stories.fixture.marko";
import type { cardRecipe } from "./card.recipe";

type CardInput = Omit<Marko.Input<"div">, "content"> &
  VariantProps<typeof cardRecipe> & {
    title?: string;
    content?: string;
    media?: string;
    header?: string;
    actions?: string;
    bodyless?: boolean;
  };

export default {
  title: "Design System/Card",
  component: Card,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI card with optional title, header and actions slots, sizes, orientation and border variants.",
      },
    },
  },
  argTypes: {
    content: {
      control: "text",
      description: "Card body content.",
      table: { category: "Content" },
    },
    media: {
      control: "text",
      description: "Optional image URL rendered in the card media slot.",
      table: { category: "Content" },
    },
    bodyless: {
      control: "boolean",
      description: "Omit the card body and render only the media/content slot.",
    },
    title: {
      control: "text",
      description: "Simple title used when no header slot is provided.",
      table: { category: "Content" },
    },
    header: {
      control: "text",
      description: "Header section content. Takes precedence over title.",
      table: { category: "Slots" },
    },
    actions: {
      control: "text",
      description: "Card actions content.",
      table: { category: "Slots" },
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Card size.",
      table: { defaultValue: { summary: "md" } },
    },
    orientation: {
      control: "select",
      options: ["side"],
      description: "Horizontal card layout.",
    },
    variant: {
      control: "select",
      options: ["border", "dash"],
      description: "Card border style.",
    },
  },
  render: (args) => ({
    component: CardStory,
    input: args,
  }),
} satisfies Meta<CardInput>;

export const WithTitle: Story<CardInput> = {
  args: {
    title: "Project summary",
    content: "A short description of the project and its current status.",
  },
};

export const WithHeaderAndActions: Story<CardInput> = {
  args: {
    header: "Featured",
    content: "Card body text with a custom header and actions section.",
    actions: "Updated 5 minutes ago",
    size: "lg",
    variant: "border",
  },
};

export const Side: Story<CardInput> = {
  args: {
    title: "Side card",
    content: "Card content displayed beside the media area.",
    orientation: "side",
    class: "w-96",
  },
};

export const Dashed: Story<CardInput> = {
  args: {
    title: "Draft",
    content: "Dashed borders indicate an unfinished or placeholder item.",
    variant: "dash",
  },
};

export const WithMedia: Story<CardInput> = {
  args: {
    media: "https://picsum.photos/400/225",
    title: "Media card",
    content: "Card content displayed below the media area.",
  },
};

export const BodylessMedia: Story<CardInput> = {
  args: {
    media: "https://picsum.photos/400/225",
    bodyless: true,
  },
};
