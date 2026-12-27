import path from "node:path";
import { fileURLToPath } from "node:url";
import type { PluginVisualizerOptions } from "rollup-plugin-visualizer";
import { visualizer } from "rollup-plugin-visualizer";
import type { Plugin } from "vite-plus";

const projectRoot = fileURLToPath(new URL("../../..", import.meta.url));
const bundleReportDir = path.join(projectRoot, "dist/bundle-report");

type BundleTarget = "client" | "worker";

function bundleVisualizer(target: BundleTarget, options: PluginVisualizerOptions): Plugin {
  const plugin = visualizer(options);
  const outputDirName = target === "worker" ? "ssr" : "client";
  return {
    name: `bundle-visualizer-${target}-${options.template ?? "treemap"}`,
    generateBundle(outputOptions, outputBundle) {
      const outputDir = outputOptions.dir ?? path.dirname(outputOptions.file ?? "");
      if (path.basename(outputDir) !== outputDirName) {
        return;
      }
      return plugin.generateBundle.call(this, outputOptions, outputBundle);
    },
  };
}

export function bundleReportPlugins(): Plugin[] {
  return (["client", "worker"] satisfies BundleTarget[]).flatMap((target) => {
    const options = {
      brotliSize: true,
      gzipSize: true,
      projectRoot,
    } satisfies PluginVisualizerOptions;
    return [
      bundleVisualizer(target, {
        ...options,
        filename: path.join(bundleReportDir, `${target}.html`),
        template: "treemap-v2",
        title: `wm-gallery ${target} bundle`,
      }),
      bundleVisualizer(target, {
        ...options,
        filename: path.join(bundleReportDir, `${target}.md`),
        template: "markdown",
      }),
      bundleVisualizer(target, {
        ...options,
        filename: path.join(bundleReportDir, `${target}.json`),
        template: "raw-data",
      }),
    ];
  });
}
