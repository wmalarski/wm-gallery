import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const roles = new Set(["admin", "guest"]);
const first = process.argv[2] ?? "";
const role = roles.has(first) ? first : "";
if (first && !role && !first.startsWith("-")) {
  console.error(`Unknown dev preview role "${first}". Use "admin", "guest", or no argument.`);
  process.exit(1);
}

const cli = fileURLToPath(
  new URL("../node_modules/@marko/run/dist/cli/index.mjs", import.meta.url),
);
let args = process.argv.slice(2 + (role ? 1 : 0));
if (args[0] === "--") {
  args = args.slice(1);
}
const child = spawn(process.execPath, [cli, "dev", ...args], {
  stdio: "inherit",
  env: { ...process.env, VITE_DEV_PREVIEW_ROLE: role },
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
