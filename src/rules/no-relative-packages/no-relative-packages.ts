import path from "node:path"

import type { Rule } from "eslint"

import { isPath } from "#self/utils/specifier.ts"
import { visitImports } from "#self/utils/visit-imports.ts"
import {
  findPackageByPath,
  findWorkspacePackages,
} from "#self/utils/workspace.ts"

/**
 * Report an import of another package of an npm workspace by a path into its
 * folder, in place of its package name.
 *
 * A path that stays inside the importer's own package passes, eg.
 * `../../utils/format-date.ts`.
 *
 * @example
 * "@asd14/workspace/no-relative-packages": "error"
 */
const noRelativePackages: Rule.RuleModule = {
  meta: {
    type: "problem",
    docs: {
      description:
        "Report an import of another package of an npm workspace by a path into its folder, in place of its package name",
    },
    messages: {
      importByPath:
        'Import "{{imported}}" by its package name, not by a path into its folder',
    },
    schema: [],
  },
  create(context) {
    const packages = findWorkspacePackages(context.cwd)
    const importer = findPackageByPath(packages, { path: context.filename })

    if (importer === undefined) {
      return {}
    }

    return visitImports((node, specifier) => {
      if (!isPath(specifier)) {
        return
      }

      const imported = findPackageByPath(packages, {
        path: path.resolve(path.dirname(context.filename), specifier),
      })

      if (imported !== undefined && imported !== importer) {
        context.report({
          node,
          messageId: "importByPath",
          data: { imported: imported.name },
        })
      }
    })
  },
}

export { noRelativePackages }
