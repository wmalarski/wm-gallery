import { tv } from "tailwind-variants";

export const joinRecipe = tv({
  base: "join",
  defaultVariants: {
    orientation: "horizontal",
  },
  variants: {
    orientation: {
      horizontal: "",
      responsive: "join-vertical lg:join-horizontal",
      vertical: "join-vertical",
    },
  },
});

export const joinItemRecipe = tv({
  base: "join-item",
});
