import type { Frontmatter } from "satteri";
import { parse } from "yaml";

export const parseFrontmatter = (frontmatter: Frontmatter | null) => {
  if (frontmatter?.kind !== "yaml") {
    return {};
  }

  return parse(frontmatter.value);
};
