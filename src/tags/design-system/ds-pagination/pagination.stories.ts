import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Pagination from "./index.marko";
import PaginationStory from "./stories.fixture.marko";
import type { paginationItemRecipe } from "./pagination.recipe";

type PaginationInput = Omit<Marko.Input<"nav">, "size"> &
  Pick<VariantProps<typeof paginationItemRecipe>, "size"> & {
    page: number;
    totalPages: number;
    basePath?: string;
    label?: string;
    previousLabel?: string;
    nextLabel?: string;
    pageLabelPrefix?: string;
  };

export default {
  title: "Design System/Pagination",
  component: Pagination,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI pagination built with join and btn items. Renders numbered page links with Previous/Next controls, active state, and disabled boundary states.",
      },
    },
  },
  argTypes: {
    page: {
      control: { type: "number", min: 1 },
      description: "Current 1-based page number.",
    },
    totalPages: {
      control: { type: "number", min: 1 },
      description: "Total number of pages; pagination is hidden when this is 1.",
    },
    basePath: {
      control: "text",
      description: "Base URL used to build page links.",
      table: { category: "Links" },
    },
    label: {
      control: "text",
      description: "Accessible label for the navigation landmark.",
      table: { category: "Content" },
    },
    previousLabel: {
      control: "text",
      description: "Label for the previous-page control.",
      table: { category: "Content" },
    },
    nextLabel: {
      control: "text",
      description: "Label for the next-page control.",
      table: { category: "Content" },
    },
    pageLabelPrefix: {
      control: "text",
      description: "Prefix for generated page link aria labels.",
      table: { category: "Content" },
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg", "xl"],
      description: "Size of each pagination item.",
      table: { defaultValue: { summary: "md" } },
    },
  },
  render: (args) => ({
    component: PaginationStory,
    input: args,
  }),
} satisfies Meta<PaginationInput>;

export const Default: Story<PaginationInput> = {
  args: {
    page: 2,
    totalPages: 4,
    basePath: "/gallery",
    label: "Gallery pagination",
    previousLabel: "Previous",
    nextLabel: "Next",
    pageLabelPrefix: "Page",
    size: "md",
  },
};

export const FirstPage: Story<PaginationInput> = {
  args: {
    page: 1,
    totalPages: 3,
    basePath: "/gallery",
    label: "Gallery pagination",
    previousLabel: "Previous",
    nextLabel: "Next",
    pageLabelPrefix: "Page",
    size: "md",
  },
};

export const LastPage: Story<PaginationInput> = {
  args: {
    page: 5,
    totalPages: 5,
    basePath: "/gallery",
    label: "Gallery pagination",
    previousLabel: "Previous",
    nextLabel: "Next",
    pageLabelPrefix: "Page",
    size: "lg",
  },
};

export const Small: Story<PaginationInput> = {
  args: {
    page: 3,
    totalPages: 7,
    basePath: "/gallery",
    label: "Gallery pagination",
    previousLabel: "Previous",
    nextLabel: "Next",
    pageLabelPrefix: "Page",
    size: "sm",
  },
};
