import { tv } from "tailwind-variants";

export const fieldsetRecipe = tv({
  base: "fieldset",
  defaultVariants: {
    variant: "plain",
  },
  variants: {
    variant: {
      bordered: "bg-base-200 border-base-300 rounded-box border p-4",
      plain: "",
    },
  },
});

export const fieldsetLegendRecipe = tv({
  base: "fieldset-legend",
});

export const fieldsetLabelRecipe = tv({
  base: "label",
});
