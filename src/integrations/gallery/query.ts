import * as v from "valibot";
import { badRequest } from "@/utils/errors/responses";
import { MAX_PAGE_SIZE } from "./index";

const listImagesQuerySchema = v.object({
  cursor: v.optional(v.pipe(v.string(), v.minLength(1), v.maxLength(2048))),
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

export function parseListImagesQuery(value: Record<string, unknown>): {
  cursor?: string;
  limit?: number;
} {
  const parsed = v.safeParse(listImagesQuerySchema, value);
  if (!parsed.success) {
    throw badRequest("invalid_query", "The image cursor or limit is invalid.");
  }
  return parsed.output;
}
