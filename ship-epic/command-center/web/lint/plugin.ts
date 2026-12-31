// Style rules that no published plugin checks, the same as in cuci-duit
import { existsSync } from "node:fs";
import path from "node:path";

interface LiteralNode {
  value: unknown;
}
interface TemplateElementNode {
  value: { raw: string };
}
interface Expression {
  type: string;
  callee?: { type: string; name?: string };
}
interface JsxAttributeNode {
  name: { type: string; name?: string };
  value: { type: string; expression?: Expression } | null;
}
interface ImportNode {
  source: { value: string };
}
interface Context {
  filename: string;
  report: (problem: { node: object; message: string }) => void;
}
interface Visitor {
  Literal?: (node: LiteralNode) => void;
  TemplateElement?: (node: TemplateElementNode) => void;
  JSXAttribute?: (node: JsxAttributeNode) => void;
  ImportDeclaration?: (node: ImportNode) => void;
}
interface Rule {
  meta: { type: "problem"; docs: { description: string } };
  create: (context: Context) => Visitor;
}

const COLOUR = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?)\(/iu;
const TOKENS_FILE = "theme.css.ts";
// Tokens are shared by design, and main.tsx loads the global rules once
const SHARED_STYLES = new Set(["theme", "global"]);

/** A colour written as a literal outside the token file */
const noColourLiteral: Rule = {
  meta: { type: "problem", docs: { description: "Colours come from theme.css.ts tokens" } },
  create(context) {
    if (path.basename(context.filename) === TOKENS_FILE) {
      return {};
    }
    function check(node: object, text: string): void {
      if (COLOUR.test(text)) {
        context.report({ node, message: "Use a token from theme.css.ts, not a colour literal." });
      }
    }
    return {
      Literal(node) {
        if (typeof node.value === "string") {
          check(node, node.value);
        }
      },
      TemplateElement(node) {
        check(node, node.value.raw);
      },
    };
  },
};

function isInlineVars(expression: Expression | undefined): boolean {
  return expression?.type === "CallExpression" && expression.callee?.name === "assignInlineVars";
}

/** `style=` set to anything but assignInlineVars(...) */
const styleOnlyInlineVars: Rule = {
  meta: { type: "problem", docs: { description: "Static styles go in a .css.ts class" } },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.name !== "style") {
          return;
        }
        if (!isInlineVars(node.value?.expression)) {
          context.report({
            node,
            message:
              "Put static styles in a .css.ts class. style= only takes assignInlineVars(...).",
          });
        }
      },
    };
  },
};

function stem(file: string): string {
  return path.basename(file).replace(/\.[^.]+$/u, "");
}

/** Whether `importer` may use the styles in `target` without being its sibling */
function allowed(importer: string, target: string): boolean {
  const base = path.basename(target, ".css.ts");
  const dir = path.dirname(target);
  const sibling = dir === path.dirname(importer);
  const own = stem(importer) === base || stem(importer).startsWith(`${base}-`);
  if (SHARED_STYLES.has(base) || (sibling && own)) {
    return true;
  }
  // Shared looks live in src/ui: its own files and its index (src/ui.tsx) may use them
  return (
    path.basename(dir) === "ui" && (sibling || path.join(path.dirname(importer), "ui") === dir)
  );
}

/** Why `importer` may not import `source`, or null when it may */
function siblingProblem(importer: string, source: string): string | null {
  const target = path.resolve(path.dirname(importer), `${source}.ts`);
  // oxlint-disable-next-line node/no-sync -- lint rules run synchronously
  if (!existsSync(target) || importer.endsWith(".css.ts") || allowed(importer, target)) {
    return null;
  }
  const base = path.basename(target, ".css.ts");
  return `${base}.css.ts belongs to ${base}*.tsx. Share a look through src/ui.`;
}

/** Importing another file's .css.ts: shared looks go through src/ui components */
const cssSiblingImport: Rule = {
  meta: { type: "problem", docs: { description: "A .css.ts is imported only by its siblings" } },
  create(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (!source.startsWith(".") || !source.endsWith(".css")) {
          return;
        }
        const message = siblingProblem(context.filename, source);
        if (message !== null) {
          context.report({ node, message });
        }
      },
    };
  },
};

const plugin = {
  meta: { name: "local" },
  rules: {
    "no-colour-literal": noColourLiteral,
    "style-only-inline-vars": styleOnlyInlineVars,
    "css-sibling-import": cssSiblingImport,
  },
};

export default plugin;
