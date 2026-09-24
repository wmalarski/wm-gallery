import type { Frontmatter } from "satteri";
import { parse } from "yaml";

export type FrontmatterValue = {
  title: string;
  author: string;
  category: string[];
};

export const parseFrontmatter = (frontmatter: Frontmatter | null) => {
  if (frontmatter?.kind !== "yaml") {
    return null;
  }

  return parse(frontmatter.value) as FrontmatterValue;
};
