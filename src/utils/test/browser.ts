import type {} from "marko";

const mountedViews: Array<{ root: HTMLDivElement; destroy: () => void }> = [];

export function mountTemplate<Input>(
  template: Marko.Template<Input, unknown>,
  input: Marko.TemplateInput<Input>,
): HTMLDivElement {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const mounted = template.mount(input, root);
  mountedViews.push({ root, destroy: () => mounted.destroy() });
  return root;
}

export function cleanupMountedTemplates(): void {
  for (const { root, destroy } of mountedViews.splice(0)) {
    destroy();
    root.remove();
  }
}
