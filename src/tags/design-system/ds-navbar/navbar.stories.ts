import type { Meta, Story } from "@storybook/marko";
import type { VariantProps } from "tailwind-variants/lite";
import Navbar from "./index.marko";
import NavbarStory from "./stories.fixture.marko";
import type { navbarRecipe } from "./navbar.recipe";

type NavbarInput = Omit<Marko.Input<"nav">, "content"> &
  VariantProps<typeof navbarRecipe> & {
    brand?: string;
    mainLink?: string;
    adminLink?: string;
    showAdmin?: boolean;
    center?: string;
    end?: string;
    content?: string;
  };

export default {
  title: "Design System/Navbar",
  component: Navbar,
  parameters: {
    docs: {
      description: {
        component:
          "DaisyUI navbar with start, center and end sections, semantic color backgrounds and an optional default body.",
      },
    },
  },
  argTypes: {
    color: {
      control: "select",
      options: ["accent", "base", "neutral", "primary", "secondary"],
      description: "Navbar background and content color.",
      table: { defaultValue: { summary: "base" } },
    },
    brand: {
      control: "text",
      description: "Brand link label in the start section.",
      table: { category: "Content" },
    },
    mainLink: {
      control: "text",
      description: "Main navigation link label.",
      table: { category: "Content" },
    },
    adminLink: {
      control: "text",
      description: "Admin navigation link label.",
      table: { category: "Content" },
    },
    showAdmin: {
      control: "boolean",
      description: "Whether the admin link is rendered in the default menu.",
      table: { category: "Content" },
    },
    center: {
      control: "text",
      description: "Custom center section content.",
      table: { category: "Slots" },
    },
    end: {
      control: "text",
      description: "Custom end section content, replacing the default menu.",
      table: { category: "Slots" },
    },
    content: {
      control: "text",
      description: "Optional body content rendered after the navbar sections.",
      table: { category: "Content" },
    },
  },
  render: (args) => ({
    component: NavbarStory,
    input: args,
  }),
} satisfies Meta<NavbarInput>;

export const Default: Story<NavbarInput> = {
  args: {
    brand: "Gallery",
    mainLink: "Home",
  },
};

export const AdminLinks: Story<NavbarInput> = {
  args: {
    brand: "Gallery",
    mainLink: "Home",
    adminLink: "Admin",
    showAdmin: true,
  },
};

export const Neutral: Story<NavbarInput> = {
  args: {
    brand: "Gallery",
    mainLink: "Home",
    showAdmin: false,
    color: "neutral",
  },
};

export const Primary: Story<NavbarInput> = {
  args: {
    brand: "Gallery",
    mainLink: "Home",
    showAdmin: true,
    adminLink: "Admin",
    color: "primary",
  },
};

export const WithCenterAndEnd: Story<NavbarInput> = {
  args: {
    brand: "Gallery",
    center: "Shared album",
    end: "Signed in",
  },
};

export const WithBody: Story<NavbarInput> = {
  args: {
    brand: "Gallery",
    mainLink: "Home",
    content: "Default navbar body content.",
  },
};
