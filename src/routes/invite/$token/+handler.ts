import { createGuestSessionCookie } from "../../../integration/auth/guest";
import { consumeInvite, verifyInviteToken } from "../../../integration/invites";
import InvitePage from "./+page.marko";

function inviteErrorResponse(reason: "expired" | "invalid"): Response {
  const status = reason === "expired" ? 410 : 400;
  const message =
    reason === "expired" ? "This invite link has expired." : "This invite link is invalid.";
  return new Response(
    `<!doctype html><html><body><h1>Invite link unavailable</h1><p>${message}</p></body></html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=UTF-8",
        "cache-control": "no-store",
      },
    },
  );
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
    return inviteErrorResponse(verified.reason);
  }

  if (!env.SESSION_SECRET) {
    return Response.json(
      { error: "server_not_configured" },
      { status: 500, headers: { "cache-control": "no-store" } },
    );
  }

  const consumed = await consumeInvite(env.PUBLIC_BUCKET, verified.payload);
  if (!consumed) {
    return new Response(
      "<!doctype html><html><body><h1>Invite link unavailable</h1><p>This invite link has already been used.</p></body></html>",
      {
        status: 410,
        headers: {
          "content-type": "text/html; charset=UTF-8",
          "cache-control": "no-store",
        },
      },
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
