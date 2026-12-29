import { resolveAuthUser } from "@/integrations/auth/resolve";
import { isAdminViewer } from "@/integrations/auth/viewer";
import { forbiddenResponse, unauthorizedResponse } from "@/utils/errors/responses";

/**
 * `/` is the admin preview/management view of the guest (public) collection.
 * Anonymous visitors and guests are denied; only an Access-backed admin passes.
 */
export default Run.ALL(async (ctx, next) => {
  const user = await resolveAuthUser(ctx.request, ctx.platform.env);
  if (user.role === "anon") {
    return unauthorizedResponse(ctx);
  }
  if (!isAdminViewer(user)) {
    return forbiddenResponse(ctx);
  }
  return next({ viewer: user });
});
