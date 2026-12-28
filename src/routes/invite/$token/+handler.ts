import { createGuestSessionCookie } from "@/integrations/auth/guest";
import { consumeInvite, verifyInviteToken } from "@/integrations/invites";
import { m } from "@/integrations/paraglide/messages";
import { errorPageResponse, serverNotConfiguredResponse } from "@/utils/errors/responses";
import type { ErrorPageContext } from "@/utils/errors/responses";
import InvitePage from "./+page.marko";

// Shared by the valid and error renders; the error branch uses ctx.render, so
// its mutated ctx.data is not included in next()'s inferred data type.
type InvitePageData = {
  valid: boolean;
  expiresAt: number;
  reason?: "expired" | "invalid";
};

function inviteErrorResponse(ctx: ErrorPageContext, reason: "expired" | "invalid"): Response {
  const status = reason === "expired" ? 410 : 400;
  const message = reason === "expired" ? m.invite_expired() : m.invite_invalid();
  return errorPageResponse(ctx, status, m.invite_unavailable_title(), message);
}

export const GET = Run.GET(async (ctx, next) => {
  const env = ctx.platform.env;
  const token = ctx.params.token;
  const verified = await verifyInviteToken(token, env.INVITE_SECRET);

  if (!verified.ok) {
    Object.assign(ctx.data, { valid: false, reason: verified.reason });
    return ctx.render(
      // tsrs resolves `.marko` imports as error-typed in type-aware lint rules.
      // oxlint-disable-next-line typescript/no-unsafe-argument
      InvitePage,
      {},
      {
        status: verified.reason === "expired" ? 410 : 400,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  const data: InvitePageData = {
    valid: true,
    expiresAt: verified.payload.exp * 1000,
  };
  return next(data);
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
    return errorPageResponse(ctx, 410, m.invite_unavailable_title(), m.invite_already_used());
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
      // `/guest` is a public Access path; `/` is Access-protected and would
      // bounce guests to the admin login instead of the guest gallery.
      location: new URL(Run.href("/guest"), ctx.url).href,
      "set-cookie": cookie,
      "cache-control": "no-store",
    },
  });
  return response;
});
