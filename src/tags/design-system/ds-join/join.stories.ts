import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Join from "./index.marko";
import JoinStory from "./stories.fixture.marko";
import type { joinRecipe } from "./join.recipe";

type JoinInput = Marko.Input<"div"> &
  VariantProps<typeof joinRecipe> & {
    itemCount?: number;
    itemLabel?: string;
  };

export default {
  title: "Design System/Join",
  component: Join,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI join container for grouping adjacent buttons, inputs, or other join-item elements with shared borders and radii.",
      },
    },
  },
  argTypes: {
    orientation: {
      control: "select",
      options: ["horizontal", "vertical", "responsive"],
      description: "Join direction; responsive stacks vertically until the lg breakpoint.",
      table: { defaultValue: { summary: "horizontal" } },
    },
    itemCount: {
      control: { type: "number", min: 1, max: 6 },
      description: "Number of sample join items rendered in the story fixture.",
      table: { category: "Content" },
    },
    itemLabel: {
      control: "text",
      description: "Label prefix for the sample join items.",
      table: { category: "Content" },
    },
  },
  render: (args) => ({
    component: JoinStory,
    input: args,
  }),
} satisfies Meta<JoinInput>;

export const Horizontal: Story<JoinInput> = {
  args: {
    orientation: "horizontal",
    itemCount: 3,
    itemLabel: "Button",
  },
};

export const Vertical: Story<JoinInput> = {
  args: {
    orientation: "vertical",
    itemCount: 3,
    itemLabel: "Action",
  },
};

export const Responsive: Story<JoinInput> = {
  args: {
    orientation: "responsive",
    itemCount: 4,
    itemLabel: "Filter",
  },
};
