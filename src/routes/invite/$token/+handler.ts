import { createGuestSessionCookie } from "@/integration/auth/guest";
import { consumeInvite, verifyInviteToken } from "@/integration/invites";
import {
  errorPageResponse,
  serverNotConfiguredResponse,
  type ErrorPageContext,
} from "@/utils/errors/responses";
import InvitePage from "./+page.marko";

function inviteErrorResponse(ctx: ErrorPageContext, reason: "expired" | "invalid"): Response {
  const status = reason === "expired" ? 410 : 400;
  const message =
    reason === "expired" ? "This invite link has expired." : "This invite link is invalid.";
  return errorPageResponse(ctx, status, "Invite link unavailable", message);
}

export const GET = Run.GET(async (ctx, next) => {
  const env = ctx.platform.env;
  const token = ctx.params.token;
  const verified = await verifyInviteToken(token, env.INVITE_SECRET);

  if (!verified.ok) {
    Object.assign(ctx.data, { valid: false, reason: verified.reason });
    return ctx.render(
      InvitePage,
      {},
      {
        status: verified.reason === "expired" ? 410 : 400,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return next({
    valid: true,
    expiresAt: verified.payload.exp * 1000,
  });
});

export const POST = Run.POST(async (ctx) => {
  const env = ctx.platform.env;
  const token = ctx.params.token;
  const verified = await verifyInviteToken(token, env.INVITE_SECRET);
  if (!verified.ok) {
    return inviteErrorResponse(ctx, verified.reason);
  }

  if (!env.SESSION_SECRET) {
    return serverNotConfiguredResponse();
  }

  const consumed = await consumeInvite(env.PUBLIC_BUCKET, verified.payload);
  if (!consumed) {
    return errorPageResponse(
      ctx,
      410,
      "Invite link unavailable",
      "This invite link has already been used.",
    );
  }

  const cookie = await createGuestSessionCookie(
    {
      jti: verified.payload.jti,
      iat: verified.payload.iat,
      exp: verified.payload.exp,
    },
    env.SESSION_SECRET,
  );

  const response = new Response(null, {
    status: 303,
    headers: {
      location: new URL("/guest", ctx.url).href,
      "set-cookie": cookie,
      "cache-control": "no-store",
    },
  });
  return response;
});
