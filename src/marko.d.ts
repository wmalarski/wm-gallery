declare module "*.marko" {
  import type { Template } from "marko";

  const template: Template<Record<string, unknown>, unknown>;
  export default template;
}
