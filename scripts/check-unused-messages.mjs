import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const srcDir = path.join(projectRoot, "src");
const paraglideDir = path.join(srcDir, "integrations", "paraglide");
const sourceExtensions = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".marko",
]);
const ignoredFilePattern = /\.(?:test|spec|stories|fixture)\./;
const declarationFilePattern = /\.d\.[cm]?ts$/;
const staticMemberKeyPattern = /\bm\.([A-Za-z_$][\w$]*)/g;
const staticBracketKeyPattern = /\bm\s*\[\s*(?:"([^"]*)"|'([^']*)'|`([^`$]*)`)\s*\]/g;
const bracketAccessPattern = /\bm\s*\[/g;
const staticBracketContentPattern = /^\s*(?:"[^"\n]*"|'[^'\n]*'|`[^`$\n]*`)\s*\]/;
const spreadCatalogPattern = /\.\.\.\s*m\b/g;
const destructureCatalogPattern = /\b(?:const|let|var)\s*\{([^}]*)\}\s*=\s*m\b/g;
const identifierPattern = /^[A-Za-z_$][\w$]*$/;
const destructureKeySeparatorPattern = /[:=]/;
const fix = process.argv.includes("--fix");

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

function isAppSourceFile(file) {
  if (!sourceExtensions.has(path.extname(file))) {
    return false;
  }
  if (file.startsWith(`${paraglideDir}${path.sep}`)) {
    return false;
  }
  if (declarationFilePattern.test(file)) {
    return false;
  }
  return !ignoredFilePattern.test(path.basename(file));
}

const unresolvedUsages = [];

function recordUnresolvedUsage(file, source, index, reason) {
  const line = source.slice(0, index).split("\n").length;
  unresolvedUsages.push({ file: path.relative(projectRoot, file), line, reason });
}

// Collect message keys referenced as `m.key` or `m["key"]` in app source files
// that import the generated Paraglide messages module. Dynamic access or
// catalog copies make unused-message analysis unreliable, so report them.
const usedKeys = new Set();
walk(srcDir, (file) => {
  if (!isAppSourceFile(file)) {
    return;
  }
  const source = fs.readFileSync(file, "utf8");
  if (!source.includes("paraglide/messages")) {
    return;
  }

  for (const match of source.matchAll(staticMemberKeyPattern)) {
    usedKeys.add(match[1]);
  }
  for (const match of source.matchAll(staticBracketKeyPattern)) {
    usedKeys.add(match[1] ?? match[2] ?? match[3]);
  }

  for (const match of source.matchAll(bracketAccessPattern)) {
    const rest = source.slice(match.index + match[0].length);
    if (!staticBracketContentPattern.test(rest)) {
      recordUnresolvedUsage(file, source, match.index, "dynamic message access");
    }
  }
  for (const match of source.matchAll(spreadCatalogPattern)) {
    recordUnresolvedUsage(file, source, match.index, "spread of the message catalog");
  }
  for (const match of source.matchAll(destructureCatalogPattern)) {
    for (const rawPart of match[1].split(",")) {
      const part = rawPart.trim();
      if (!part) {
        continue;
      }
      if (part.startsWith("...") || part.startsWith("[")) {
        recordUnresolvedUsage(
          file,
          source,
          match.index,
          "unsupported message catalog destructuring",
        );
        continue;
      }
      const key = part.split(destructureKeySeparatorPattern, 1)[0].trim();
      if (identifierPattern.test(key)) {
        usedKeys.add(key);
      } else {
        recordUnresolvedUsage(
          file,
          source,
          match.index,
          "unsupported message catalog destructuring",
        );
      }
    }
  }
});

function configuredLocales() {
  const url = path.join(projectRoot, "project.inlang", "settings.json");
  const settings = JSON.parse(fs.readFileSync(url, "utf8"));
  if (!Array.isArray(settings.locales) || settings.locales.length === 0) {
    throw new Error("Expected at least one configured locale in project.inlang/settings.json");
  }
  return settings.locales;
}

const unusedByLocale = new Map();
let checkedMessageCount = 0;

for (const locale of configuredLocales()) {
  const relativePath = path.join("messages", `${locale}.json`);
  const file = path.join(projectRoot, relativePath);
  const messages = JSON.parse(fs.readFileSync(file, "utf8"));
  const keys = Object.keys(messages).filter((key) => key !== "$schema");
  checkedMessageCount = Math.max(checkedMessageCount, keys.length);
  const unused = keys.filter((key) => !usedKeys.has(key)).sort();
  unusedByLocale.set(relativePath, { file, messages, unused });
}

const totalUnused = [...unusedByLocale.values()].reduce(
  (count, entry) => count + entry.unused.length,
  0,
);

if (unresolvedUsages.length > 0) {
  console.error(`Cannot determine unused messages because some usages could not be analyzed:`);
  for (const { file, line, reason } of unresolvedUsages) {
    console.error(`  ${file}:${line}  ${reason}`);
  }
  console.error(
    'Use static references such as m.key() or m["key"], or an explicit map of static message references.',
  );
  process.exitCode = 1;
} else if (totalUnused === 0) {
  console.log(`All ${checkedMessageCount} messages are used by app source.`);
} else if (fix) {
  for (const [relativePath, { file, messages, unused }] of unusedByLocale) {
    if (unused.length === 0) {
      continue;
    }
    for (const key of unused) {
      delete messages[key];
    }
    fs.writeFileSync(file, `${JSON.stringify(messages, null, 2)}\n`);
    console.log(`Removed ${unused.length} unused messages from ${relativePath}:`);
    for (const key of unused) {
      console.log(`  ${key}`);
    }
  }
} else {
  for (const [relativePath, { unused }] of unusedByLocale) {
    if (unused.length === 0) {
      continue;
    }
    console.error(`Unused messages in ${relativePath} (${unused.length}):`);
    for (const key of unused) {
      console.error(`  ${key}`);
    }
  }
  console.error("Remove them or run `pnpm run check:unused-messages -- --fix`.");
  process.exitCode = 1;
}
