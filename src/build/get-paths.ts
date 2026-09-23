import fs from "fs/promises";
import path from "path";
import { markdownToHtml } from "satteri";
import { parseFrontmatter } from "./frontmatter";

const getPaths = async (dir: string): Promise<string[]> => {
  const dirents = await fs.readdir(dir, { withFileTypes: true });

  const files = await Promise.all(
    dirents.map((dirent) => {
      const res = path.resolve(dir, dirent.name);
      return dirent.isDirectory() ? getPaths(res) : Promise.resolve(res);
    }),
  );

  return Array.prototype.concat(...files);
};

export const getStaticPaths = async () => {
  const prefix = "/docs";
  const paths = await getPaths(`.${prefix}`);
  return paths
    .filter((filepath) => filepath.endsWith(".md"))
    .map((filepath) => filepath.split(prefix)[1].slice(0, -3))
    .map((filepath) => `/docs${filepath}`);
};

export const getHtml = async (pathname: string) => {
  const markdownPath = `.${pathname}.md`;
  const raw = await fs.readFile(markdownPath, { encoding: "utf8" });

  const { html, frontmatter } = markdownToHtml(raw, {
    features: {
      gfm: true,
      frontmatter: true,
      math: true,
    },
  });

  return { html, frontmatter: parseFrontmatter(frontmatter) };
};
