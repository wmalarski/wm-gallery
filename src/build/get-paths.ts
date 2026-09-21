import fs from "fs/promises";
import path from "path";

const getPaths = async (dir: string): Promise<string[]> => {
  const dirents = await fs.readdir(dir, { withFileTypes: true });

  const files = await Promise.all(
    dirents.map((dirent) => {
      const res = path.resolve(dir, dirent.name);
      return dirent.isDirectory() ? getPaths(res) : res;
    }),
  );

  return Array.prototype.concat(...files);
};

export const getStaticPaths = async () => {
  const prefix = "/src/pages";
  const paths = await getPaths(`.${prefix}`);
  return paths.map((filepath) => filepath.split(prefix)[1].slice(0, -3));
};
