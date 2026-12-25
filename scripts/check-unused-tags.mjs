import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import compiler from "@marko/compiler";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const srcDir = path.join(projectRoot, "src");
const ignoredTemplatePattern = /\.(?:fixture|test|stories)\.marko$/;

function walk(dir, callback) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, callback);
    } else if (entry.isFile()) {
      callback(fullPath);
    }
  }
}

// Production templates only: stories/tests and their fixtures should not keep a
// tag alive.
const templates = [];
walk(srcDir, (file) => {
  if (file.endsWith(".marko") && !ignoredTemplatePattern.test(file)) {
    templates.push(file);
  }
});

const tagTemplates = new Set();
const rootTemplates = [];

for (const file of templates) {
  const segments = path.relative(srcDir, file).split(path.sep);
  const isRouteTemplate = segments[0] === "routes";
  const isTagTemplate =
    !isRouteTemplate &&
    segments.slice(0, -1).some((segment) => segment === "tags" || segment === "components");

  if (isTagTemplate) {
    tagTemplates.add(file);
  } else {
    rootTemplates.push(file);
  }
}

const analyzedTemplates = new Map();

function analyzeTemplate(file) {
  if (analyzedTemplates.has(file)) {
    return analyzedTemplates.get(file);
  }

  let dependencies = [];
  try {
    const source = fs.readFileSync(file, "utf8");
    const result = compiler.compileSync(source, file, {
      output: "html",
      modules: "esm",
    });
    dependencies = (result.meta.analyzedTags ?? []).map((dependency) => path.resolve(dependency));
  } catch (error) {
    console.error(`Failed to analyze ${path.relative(projectRoot, file)}:`);
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }

  analyzedTemplates.set(file, dependencies);
  return dependencies;
}

// Follow tag references from all app entry templates through the local tag
// graph. The Marko compiler resolves custom tags (including imported and
// relative ones) to the analyzed template paths in `meta.analyzedTags`.
const visitedTemplates = new Set();
const queue = [...rootTemplates];

for (let index = 0; index < queue.length; index++) {
  const file = queue[index];
  if (visitedTemplates.has(file)) {
    continue;
  }
  visitedTemplates.add(file);

  for (const dependency of analyzeTemplate(file)) {
    if (tagTemplates.has(dependency) && !visitedTemplates.has(dependency)) {
      queue.push(dependency);
    }
  }
}

function tagNameForFile(file) {
  const baseName = path.basename(file, ".marko");
  return baseName === "index" ? path.basename(path.dirname(file)) : baseName;
}

const unusedTags = [...tagTemplates]
  .filter((file) => !visitedTemplates.has(file))
  .sort((left, right) => left.localeCompare(right));

if (unusedTags.length === 0) {
  console.log(`All ${tagTemplates.size} local tags are used by app templates.`);
} else {
  console.error(`Unused local tags (${unusedTags.length}):`);
  for (const file of unusedTags) {
    console.error(`  ${tagNameForFile(file).padEnd(24)} ${path.relative(projectRoot, file)}`);
  }
  process.exitCode = 1;
}
