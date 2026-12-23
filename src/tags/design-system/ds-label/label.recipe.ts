import { tv } from "tailwind-variants";

export const labelRecipe = tv({
  defaultVariants: {
    variant: "default",
  },
  variants: {
    variant: {
      default: "label",
      floating: "floating-label",
    },
  },
});
