import { getViewer } from "../../integration/auth/viewer";
import { forbiddenResponse, unauthorizedResponse } from "../../utils/errors/responses";

export default Run.ALL((ctx, next) => {
  const viewer = getViewer(ctx);
  if (!viewer) {
    return unauthorizedResponse(ctx);
  }
  if (viewer.role !== "admin") {
    return forbiddenResponse(ctx);
  }
  return next();
});
