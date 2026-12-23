import * as v from "valibot";
import { MAX_PAGE_SIZE, type ListImagesOptions } from "./index";

const listImagesQuerySchema = v.object({
  cursor: v.optional(v.pipe(v.string(), v.minLength(1))),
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

export type ParseListImagesQueryResult =
  | { ok: true; value: ListImagesOptions }
  | { ok: false; message: string };

export function parseListImagesQuery(searchParams: URLSearchParams): ParseListImagesQueryResult {
  const input: Record<string, string> = {};
  const cursor = searchParams.get("cursor");
  if (cursor !== null) {
    input.cursor = cursor;
  }
  const limit = searchParams.get("limit");
  if (limit !== null) {
    input.limit = limit;
  }

  const parsed = v.safeParse(listImagesQuerySchema, input);
  if (!parsed.success) {
    return {
      ok: false,
      message: `Invalid pagination query. limit must be between 1 and ${MAX_PAGE_SIZE}.`,
    };
  }

  return {
    ok: true,
    value: {
      ...(parsed.output.cursor ? { cursor: parsed.output.cursor } : {}),
      ...(parsed.output.limit !== undefined ? { limit: parsed.output.limit } : {}),
    },
  };
}
