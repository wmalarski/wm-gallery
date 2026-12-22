import * as v from "valibot";
import { getViewer } from "../../../../integration/auth/viewer";
import { createInviteToken, MAX_INVITE_LIFETIME_SECONDS } from "../../../../integration/invites";
import { forbiddenResponse } from "../../../../utils/errors/responses";

const LIFETIME_ALIASES: Record<string, number> = {
  "1h": 60 * 60,
  "1 hour": 60 * 60,
  "24h": 24 * 60 * 60,
  "24 hours": 24 * 60 * 60,
  "7d": 7 * 24 * 60 * 60,
  "7 days": 7 * 24 * 60 * 60,
};

const jsonObjectSchema = v.custom<Record<string, unknown>>(
  (value) => typeof value === "object" && value !== null && !Array.isArray(value),
  "Expected a JSON object",
);

const inviteLifetimeSchema = v.union([
  v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_INVITE_LIFETIME_SECONDS)),
  v.pipe(
    v.string(),
    v.trim(),
    v.toLowerCase(),
    v.transform((value) =>
      Object.hasOwn(LIFETIME_ALIASES, value)
        ? LIFETIME_ALIASES[value]
        : /^\d+$/.test(value)
          ? Number(value)
          : 0,
    ),
    v.number(),
    v.integer(),
    v.minValue(1),
    v.maxValue(MAX_INVITE_LIFETIME_SECONDS),
  ),
]);

function badRequest(error: string, message: string): Response {
  return Response.json(
    { error, message },
    { status: 400, headers: { "cache-control": "no-store" } },
  );
}

export const POST = Run.POST(
  {
    json(value: unknown) {
      const body = v.safeParse(jsonObjectSchema, value);
      if (!body.success) {
        throw badRequest("invalid_request", "Expected a JSON object");
      }

      const raw =
        body.output.lifetimeSeconds ?? body.output.expiresInSeconds ?? body.output.lifetime;
      const lifetime = v.safeParse(inviteLifetimeSchema, raw);
      if (!lifetime.success) {
        throw badRequest(
          "invalid_lifetime",
          "Provide lifetimeSeconds (up to 30 days) or lifetime (1h, 24h, 7d).",
        );
      }
      return { lifetimeSeconds: lifetime.output };
    },
  },
  async (ctx) => {
    const env = ctx.platform.env;
    const viewer = getViewer(ctx);
    if (!viewer || viewer.role !== "admin") {
      return forbiddenResponse(ctx);
    }

    if (!env.INVITE_SECRET) {
      return Response.json(
        { error: "server_not_configured" },
        { status: 500, headers: { "cache-control": "no-store" } },
      );
    }

    const { lifetimeSeconds } = await ctx.body;
    const { token, payload } = await createInviteToken(env.INVITE_SECRET, lifetimeSeconds);
    const url = new URL(`/invite/${token}`, ctx.url).href;

    return Response.json(
      {
        id: payload.jti,
        token,
        url,
        expiresAt: new Date(payload.exp * 1000).toISOString(),
        expiresInSeconds: lifetimeSeconds,
      },
      { status: 201, headers: { "cache-control": "no-store" } },
    );
  },
);
