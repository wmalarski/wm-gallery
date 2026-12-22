import { getViewer } from "../../integration/auth/viewer";
import { guestExpiredResponse } from "../../utils/errors/responses";

export default Run.ALL((ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer || viewer.role !== "guest") {
    return guestExpiredResponse(ctx);
  }
  return next();
});
