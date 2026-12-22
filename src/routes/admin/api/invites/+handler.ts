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

function parseLifetimeSeconds(input: Record<string, unknown>): number | null {
  const raw = input.lifetimeSeconds ?? input.expiresInSeconds ?? input.lifetime;

  let seconds: number | null = null;
  if (typeof raw === "number") {
    seconds = raw;
  } else if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase();
    seconds = LIFETIME_ALIASES[normalized] ?? null;
    if (seconds === null && /^\d+$/.test(normalized)) {
      seconds = Number(normalized);
    }
  }

  if (
    seconds === null ||
    !Number.isInteger(seconds) ||
    seconds <= 0 ||
    seconds > MAX_INVITE_LIFETIME_SECONDS
  ) {
    return null;
  }
  return seconds;
}

export const POST = Run.POST(
  {
    json(value: unknown) {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw Response.json(
          { error: "invalid_request", message: "Expected a JSON object" },
          { status: 400, headers: { "cache-control": "no-store" } },
        );
      }
      const lifetimeSeconds = parseLifetimeSeconds(value as Record<string, unknown>);
      if (lifetimeSeconds === null) {
        throw Response.json(
          {
            error: "invalid_lifetime",
            message: "Provide lifetimeSeconds (up to 30 days) or lifetime (1h, 24h, 7d).",
          },
          { status: 400, headers: { "cache-control": "no-store" } },
        );
      }
      return { lifetimeSeconds };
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
