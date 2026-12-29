import { createClearedGuestSessionCookie } from "@/integrations/auth/guest";
import { canViewGuestGallery, getViewer } from "@/integrations/auth/viewer";
import { guestExpiredResponse } from "@/utils/errors/responses";

export const POST = Run.POST(async (ctx) => {
  const viewer = getViewer(ctx);
  if (!canViewGuestGallery(viewer)) {
    return guestExpiredResponse(ctx);
  }

  return new Response(null, {
    status: 303,
    headers: {
      location: new URL(Run.href("/guest"), ctx.url).href,
      "set-cookie": createClearedGuestSessionCookie(),
      "cache-control": "no-store",
    },
  });
});
