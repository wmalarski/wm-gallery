import { tv } from "tailwind-variants/lite";

export const paginationRecipe = tv({
  base: "flex justify-center",
});

export const paginationItemRecipe = tv({
  base: "btn join-item",
  defaultVariants: {
    size: "md",
    state: "default",
  },
  variants: {
    size: {
      lg: "btn-lg",
      md: "btn-md",
      sm: "btn-sm",
      xl: "btn-xl",
      xs: "btn-xs",
    },
    state: {
      active: "btn-active",
      default: "",
      disabled: "btn-disabled",
    },
  },
});
