import * as v from "valibot";
import { MAX_PAGE_SIZE, type ListImagesPageOptions } from "./index";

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

export type ParseListImagesQueryResult =
  | { ok: true; value: ListImagesPageOptions }
  | { ok: false; message: string };

export function parseListImagesQuery(searchParams: URLSearchParams): ParseListImagesQueryResult {
  const input: Record<string, string> = {};
  const page = searchParams.get("page");
  if (page !== null) {
    input.page = page;
  }
  const limit = searchParams.get("limit");
  if (limit !== null) {
    input.limit = limit;
  }

  const parsed = v.safeParse(listImagesQuerySchema, input);
  if (!parsed.success) {
    return {
      ok: false,
      message: `Invalid pagination query. page must be a positive integer and limit must be between 1 and ${MAX_PAGE_SIZE}.`,
    };
  }

  return {
    ok: true,
    value: {
      ...(parsed.output.page !== undefined ? { page: parsed.output.page } : {}),
      ...(parsed.output.limit !== undefined ? { limit: parsed.output.limit } : {}),
    },
  };
}
