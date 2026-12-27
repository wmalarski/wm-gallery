import { tv } from "tailwind-variants/lite";

export const modalRecipe = tv({
  base: "modal",
  variants: {
    position: {
      bottom: "modal-bottom",
      end: "modal-end",
      middle: "modal-middle",
      start: "modal-start",
      top: "modal-top",
    },
  },
});

export const modalBoxRecipe = tv({
  base: "modal-box",
  defaultVariants: {
    size: "md",
  },
  variants: {
    size: {
      full: "h-full max-h-full w-full max-w-none rounded-none",
      lg: "max-w-lg",
      md: "max-w-md",
      sm: "max-w-sm",
      xl: "max-w-xl",
    },
  },
});
