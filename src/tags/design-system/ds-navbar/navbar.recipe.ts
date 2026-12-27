import { tv } from "tailwind-variants/lite";

export const navbarRecipe = tv({
  base: "navbar shadow-sm",
  defaultVariants: {
    color: "base",
  },
  variants: {
    color: {
      accent: "bg-accent text-accent-content",
      base: "bg-base-100",
      neutral: "bg-neutral text-neutral-content",
      primary: "bg-primary text-primary-content",
      secondary: "bg-secondary text-secondary-content",
    },
  },
});

export const navbarStartRecipe = tv({
  base: "navbar-start",
});

export const navbarCenterRecipe = tv({
  base: "navbar-center",
});

export const navbarEndRecipe = tv({
  base: "navbar-end",
});
