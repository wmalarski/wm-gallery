import { serverNotConfiguredResponse } from "@/utils/errors/responses";

/** Invite routes are public; their signed tokens are validated by the handlers. */
export default Run.ALL((ctx, next) => {
  if (!ctx.platform.env.INVITE_SECRET) {
    return serverNotConfiguredResponse();
  }
  return next();
});
