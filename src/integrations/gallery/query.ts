import * as v from "valibot";
import { MAX_PAGE_SIZE } from "./index";

export const listImagesQuerySchema = v.object({
  page: v.optional(
    v.pipe(v.string(), v.regex(/^[1-9]\d*$/), v.transform(Number), v.integer(), v.minValue(1)),
  ),
  limit: v.optional(
    v.pipe(
      v.string(),
      v.regex(/^[1-9]\d*$/),
      v.transform(Number),
      v.integer(),
      v.minValue(1),
      v.maxValue(MAX_PAGE_SIZE),
    ),
  ),
});
