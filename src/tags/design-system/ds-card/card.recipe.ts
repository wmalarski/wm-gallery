import { tv } from "tailwind-variants/lite";

export const cardRecipe = tv({
  base: "card bg-base-100 shadow-sm",
  defaultVariants: {
    size: "md",
  },
  variants: {
    orientation: {
      side: "card-side",
    },
    size: {
      lg: "card-lg",
      md: "card-md",
      sm: "card-sm",
      xl: "card-xl",
      xs: "card-xs",
    },
    variant: {
      border: "card-border",
      dash: "card-dash",
    },
  },
});
