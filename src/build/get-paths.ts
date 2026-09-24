import fs from "fs/promises";
import path from "path";
import { markdownToHtml } from "satteri";
import { parseFrontmatter, type FrontmatterValue } from "./frontmatter";

const DATA_PREFIX = "/docs";

let markdownPathsCache: string[] | null = null;
let htmlCache = new Map<string, Awaited<ReturnType<typeof getHtml>>>();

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
  console.log("[getMarkdownPaths-1]");
  if (markdownPathsCache) {
    return markdownPathsCache;
  }

  const paths = await getPaths(`.${DATA_PREFIX}`);
  const markdownPaths = paths.filter((filepath) => filepath.endsWith(".md"));
  markdownPathsCache = markdownPaths;
  console.log("[getMarkdownPaths-2]", markdownPaths);
  return markdownPaths;
};

export const getStaticPaths = async () => {
  const markdownPaths = await getMarkdownPaths();
  return markdownPaths
    .map((filepath) => filepath.split(DATA_PREFIX)[1].slice(0, -3))
    .map((filepath) => `${DATA_PREFIX}${filepath}`);
};

const getHtml = async (markdownPath: string) => {
  console.log("[getHtml]", markdownPath);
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

const getCachedHtml = async (markdownPath: string) => {
  console.log("[getCachedHtml]", markdownPath);
  const cache = htmlCache.get(markdownPath);

  if (cache) {
    return cache;
  }

  const result = await getHtml(markdownPath);
  htmlCache.set(markdownPath, result);
  return result;
};

export const getHtmlFromPathname = (pathname: string) => {
  const markdownPath = `.${pathname}.md`;
  return getCachedHtml(markdownPath);
};

export const getAllFrontmatter = async () => {
  const markdownPaths = await getMarkdownPaths();

  const markdowns = await Promise.all(
    markdownPaths.map((markdownPath) => getCachedHtml(markdownPath)),
  );

  const frontmatters: FrontmatterValue[] = [];

  markdowns.forEach((markdown) => {
    if (markdown.frontmatter) {
      frontmatters.push(markdown.frontmatter);
    }
  });

  return frontmatters;
};
