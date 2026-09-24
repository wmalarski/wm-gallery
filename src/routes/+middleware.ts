import { getAllFrontmatter } from "../build/get-paths";

export default Run.ALL(async (_ctx, next) => {
  const frontmatterCollection = await getAllFrontmatter();
  return next({ frontmatterCollection });
});
