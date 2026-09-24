import { getHtmlFromPathname } from "../../../build/get-paths";

export const GET = Run.GET(async (ctx, next) => {
  const url = new URL(ctx.request.url);
  const module = await getHtmlFromPathname(url.pathname);
  return next({ module, frontmatterCollection: [] });
});
