import * as v from "valibot";
import { badRequest } from "@/utils/errors/responses";
import { ADMIN_COLLECTION, MAX_PAGE_SIZE, PUBLIC_COLLECTION } from "./index";
import type { Collection } from "./index";

const cursorSchema = v.optional(v.pipe(v.string(), v.minLength(1), v.maxLength(2048)));
const limitSchema = v.optional(
  v.pipe(
    v.string(),
    v.regex(/^[1-9]\d*$/),
    v.transform(Number),
    v.integer(),
    v.minValue(1),
    v.maxValue(MAX_PAGE_SIZE),
  ),
);

const listImagesQuerySchema = v.object({
  cursor: cursorSchema,
  limit: limitSchema,
});

const adminListImagesQuerySchema = v.object({
  cursor: cursorSchema,
  limit: limitSchema,
  collection: v.optional(v.picklist([PUBLIC_COLLECTION, ADMIN_COLLECTION])),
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

export function parseAdminListImagesQuery(value: Record<string, unknown>): {
  cursor?: string;
  limit?: number;
  collection: Collection;
} {
  const parsed = v.safeParse(adminListImagesQuerySchema, value);
  if (!parsed.success) {
    throw badRequest("invalid_query", "The image cursor, limit, or collection is invalid.");
  }
  return {
    ...parsed.output,
    collection: parsed.output.collection ?? ADMIN_COLLECTION,
  };
}
