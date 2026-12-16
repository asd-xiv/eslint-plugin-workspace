import path from "node:path"

import type { Rule } from "eslint"
import type { JSONSchema4 } from "json-schema"

import { findViolations } from "./utils/constraint.ts"
import type { Constraint } from "./utils/constraint.ts"
import {
  formatFacts,
  formatPackages,
  formatSelector,
  isMatch,
} from "./utils/selector.ts"
import type { Facts } from "./utils/selector.ts"
import { isPath, toPackageName } from "#self/utils/specifier.ts"
import { visitImports } from "#self/utils/visit-imports.ts"
import {
  findPackageByPath,
  findWorkspacePackages,
} from "#self/utils/workspace.ts"
import type { WorkspacePackage } from "#self/utils/workspace.ts"

type Options = {
  /**
   * How the rule gives each package a type: `byFolder` maps the name of a
   * package's parent folder to a type, eg. `{ apps: "app" }`. Any other
   * package has `default`
   */
  type: { default: string; byFolder: Record<string, string> }
  constraints: Constraint[]
}

const SELECTOR_VALUE: JSONSchema4 = {
  anyOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
}

const VISIBILITY = { enum: ["public", "private"] }

const SELECTOR: JSONSchema4 = {
  type: "object",
  properties: {
    visibility: {
      anyOf: [VISIBILITY, { type: "array", items: VISIBILITY }],
    },
    type: SELECTOR_VALUE,
    keyword: SELECTOR_VALUE,
  },
  additionalProperties: false,
}

const toFacts = (
  workspacePackage: WorkspacePackage,
  { type }: Pick<Options, "type">
): Facts => ({
  visibility: workspacePackage.isPrivate ? "private" : "public",
  type: type.byFolder[workspacePackage.parentFolder] ?? type.default,
  keywords: workspacePackage.keywords,
})

/**
 * Report an import between the packages of an npm workspace that a constraint
 * forbids. A constraint selects packages by `private`, `keywords` and parent
 * folder.
 *
 * An import by a path into another package's folder counts as an import of
 * that package. An import passes when it imports the package itself, a Node
 * built-in, or a package outside the workspace.
 *
 * @example
 * "@asd14/workspace/enforce-boundaries": ["error", {
 *   type: { default: "library", byFolder: { apps: "app" } },
 *   constraints: [
 *     { from: { visibility: "public" }, allow: { visibility: "public" } },
 *     { from: { type: "library" }, allow: { type: "library" } },
 *   ],
 * }]
 */
const enforceBoundaries: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Report an import between the packages of an npm workspace that a constraint forbids",
    },
    messages: {
      notAllowed:
        '"{{importer}}" ({{from}}) may import only {{selector}}. "{{imported}}" has {{facts}}',
      denied:
        '"{{importer}}" ({{from}}) may not import {{selector}}. "{{imported}}" has {{facts}}',
    },
    schema: [
      {
        type: "object",
        properties: {
          type: {
            type: "object",
            properties: {
              default: { type: "string" },
              byFolder: {
                type: "object",
                additionalProperties: { type: "string" },
              },
            },
            additionalProperties: false,
          },
          constraints: {
            type: "array",
            items: {
              type: "object",
              properties: { from: SELECTOR, allow: SELECTOR, deny: SELECTOR },
              required: ["from"],
              anyOf: [{ required: ["allow"] }, { required: ["deny"] }],
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [
      { type: { default: "library", byFolder: {} }, constraints: [] },
    ],
  },
  create(context) {
    // ESLint checks the options against `meta.schema`, and merges them with
    // `meta.defaultOptions`, before it calls `create`
    const options = context.options[0] as Options
    const packages = findWorkspacePackages(context.cwd)
    const importer = findPackageByPath(packages, { path: context.filename })

    if (importer === undefined) {
      return {}
    }

    const importerFacts = toFacts(importer, options)
    const constraints = options.constraints.filter(({ from }) =>
      isMatch(importerFacts, from)
    )

    return visitImports((node, specifier) => {
      const imported = isPath(specifier)
        ? findPackageByPath(packages, {
            path: path.resolve(path.dirname(context.filename), specifier),
          })
        : packages.find(item => item.name === toPackageName(specifier))

      if (imported === undefined || imported === importer) {
        return
      }

      const importedFacts = toFacts(imported, options)

      for (const violation of findViolations(importedFacts, { constraints })) {
        context.report({
          node,
          messageId: violation.messageId,
          data: {
            importer: importer.name,
            imported: imported.name,
            facts: formatFacts(importedFacts),
            from: formatSelector(violation.from),
            selector: formatPackages(violation.selector),
          },
        })
      }
    })
  },
}

export { enforceBoundaries }
export type { Options }
