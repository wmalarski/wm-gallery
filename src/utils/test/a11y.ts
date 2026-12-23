import axe from "axe-core";
import { expect } from "vite-plus/test";

export async function expectNoAccessibilityViolations(
  context: Element,
  options: axe.RunOptions = {},
): Promise<void> {
  const results = await axe.run(context, options);
  const violations = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => ({
      target: node.target.join(" "),
      failureSummary: node.failureSummary,
    })),
  }));

  expect(violations).toEqual([]);
}
