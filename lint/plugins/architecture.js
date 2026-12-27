import { definePlugin, defineRule } from "vite-plus/lint/plugins";

const ERROR_RESPONSE_HELPERS_FILE = "/src/utils/errors/responses.ts";
const HTML_PATTERN = /<!doctype html|<html[\s>]/i;

function getStaticStatus(node) {
  if (!node || node.type !== "ObjectExpression") {
    return null;
  }
  for (const property of node.properties) {
    if (property.type !== "Property") {
      continue;
    }
    const key = property.key.type === "Identifier" ? property.key.name : property.key.value;
    if (key === "status" && property.value.type === "Literal") {
      return typeof property.value.value === "number" ? property.value.value : null;
    }
  }
  return null;
}

function isResponseMember(node, propertyName) {
  return (
    node?.type === "MemberExpression" &&
    !node.computed &&
    node.object.type === "Identifier" &&
    node.object.name === "Response" &&
    node.property.type === "Identifier" &&
    node.property.name === propertyName
  );
}

function isHtmlString(node) {
  if (!node) {
    return false;
  }
  if (node.type === "Literal" && typeof node.value === "string") {
    return HTML_PATTERN.test(node.value);
  }
  if (node.type === "TemplateLiteral") {
    return node.quasis.some((quasi) => HTML_PATTERN.test(quasi.value.cooked ?? quasi.value.raw));
  }
  return false;
}

const noDirectErrorResponse = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Require error responses to go through src/utils/errors/responses.ts helpers.",
    },
    messages: {
      directJsonError:
        "Return error responses through the shared src/utils/errors/responses.ts helpers.",
      inlineHtmlError:
        "Render browser error pages through the shared error page helpers instead of inline HTML.",
    },
  },
  create(context) {
    if (context.filename.endsWith(ERROR_RESPONSE_HELPERS_FILE)) {
      return {};
    }

    return {
      CallExpression(node) {
        if (!isResponseMember(node.callee, "json")) {
          return;
        }
        const status = getStaticStatus(node.arguments[1]);
        if (status !== null && status >= 400) {
          context.report({ node, messageId: "directJsonError" });
        }
      },
      NewExpression(node) {
        if (node.callee.type !== "Identifier" || node.callee.name !== "Response") {
          return;
        }
        if (isHtmlString(node.arguments[0])) {
          context.report({ node, messageId: "inlineHtmlError" });
        }
      },
    };
  },
});

export default definePlugin({
  meta: { name: "architecture" },
  rules: {
    "no-direct-error-response": noDirectErrorResponse,
  },
});
