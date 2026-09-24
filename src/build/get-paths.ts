import fs from "fs/promises";
import path from "path";
import { markdownToHtml } from "satteri";
import { parseFrontmatter, type FrontmatterValue } from "./frontmatter";

const DATA_PREFIX = "/docs";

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

const getMarkdownPaths = async () => {
  const paths = await getPaths(`.${DATA_PREFIX}`);
  return paths.filter((filepath) => filepath.endsWith(".md"));
};

export const getStaticPaths = async () => {
  const markdownPaths = await getMarkdownPaths();
  return markdownPaths
    .map((filepath) => filepath.split(DATA_PREFIX)[1].slice(0, -3))
    .map((filepath) => `${DATA_PREFIX}${filepath}`);
};

const getHtml = async (markdownPath: string) => {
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

export const getHtmlFromPathname = (pathname: string) => {
  const markdownPath = `.${pathname}.md`;
  return getHtml(markdownPath);
};

export const getAllFrontmatter = async () => {
  const markdownPaths = await getMarkdownPaths();

  const markdowns = await Promise.all(markdownPaths.map((markdownPath) => getHtml(markdownPath)));

  const frontmatters: FrontmatterValue[] = [];

  markdowns.forEach((markdown) => {
    if (markdown.frontmatter) {
      frontmatters.push(markdown.frontmatter);
    }
  });

  return frontmatters;
};
