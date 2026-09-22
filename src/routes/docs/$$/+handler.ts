import { getHtml } from '../../../build/get-paths';

export const GET = Run.GET(async (ctx, next) => {
    const url = new URL(ctx.request.url);
    const module = await getHtml(url.pathname);
    return next({ module });
});