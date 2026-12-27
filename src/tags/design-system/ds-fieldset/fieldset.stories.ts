import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Fieldset from "./index.marko";
import FieldsetStory from "./stories.fixture.marko";
import type { fieldsetRecipe } from "./fieldset.recipe";

type FieldsetInput = Omit<Marko.Input<"fieldset">, "content"> &
  VariantProps<typeof fieldsetRecipe> & {
    legend?: string;
    hint?: string;
    content?: string;
  };

export default {
  title: "Design System/Fieldset",
  component: Fieldset,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI fieldset for grouping related form fields with a legend title and optional hint text.",
      },
    },
  },
  argTypes: {
    legend: {
      control: "text",
      description: "Legend title for the fieldset.",
      table: { category: "Content" },
    },
    hint: {
      control: "text",
      description: "Helper text shown below the fieldset content.",
      table: { category: "Content" },
    },
    content: {
      control: "text",
      description: "Additional fieldset content.",
      table: { category: "Content" },
    },
    variant: {
      control: "select",
      options: ["bordered", "plain"],
      description: "Fieldset container style.",
      table: { defaultValue: { summary: "plain" } },
    },
  },
  render: (args) => ({
    component: FieldsetStory,
    input: args,
  }),
} satisfies Meta<FieldsetInput>;

export const Default: Story<FieldsetInput> = {
  args: {
    legend: "Page details",
    content: "Fields for the page title and URL.",
    hint: "You can change these later in settings.",
  },
};

export const Bordered: Story<FieldsetInput> = {
  args: {
    legend: "Settings",
    content: "Update the project name and visibility.",
    hint: "Changes are saved automatically.",
    variant: "bordered",
  },
};

export const Disabled: Story<FieldsetInput> = {
  args: {
    legend: "Account",
    content: "Account fields are read-only while the workspace is archived.",
    hint: "Restore the workspace to edit these fields.",
    disabled: true,
    variant: "bordered",
  },
};
