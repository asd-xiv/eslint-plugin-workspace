import packageJson from "../package.json" with { type: "json" }

import { enforceBoundaries } from "./rules/enforce-boundaries/enforce-boundaries.ts"
import { noRelativePackages } from "./rules/no-relative-packages/no-relative-packages.ts"

/**
 * ESLint rules that check the imports between the packages of an npm workspace.
 *
 * @example
 * import workspacePlugin from "@asd14/eslint-plugin-workspace"
 *
 * export default [
 *   {
 *     files: ["libs/*\/src/**\/*.ts"],
 *     plugins: { "@asd14/workspace": workspacePlugin },
 *     rules: {
 *       "@asd14/workspace/no-relative-packages": "error",
 *       "@asd14/workspace/enforce-boundaries": ["error", {
 *         constraints: [
 *           { from: { visibility: "public" }, allow: { visibility: "public" } },
 *         ],
 *       }],
 *     },
 *   },
 * ]
 */
const plugin = {
  meta: { name: packageJson.name, version: packageJson.version },
  rules: {
    "enforce-boundaries": enforceBoundaries,
    "no-relative-packages": noRelativePackages,
  },
}

export default plugin
export { enforceBoundaries, noRelativePackages }
export type { Constraint } from "./rules/enforce-boundaries/utils/constraint.ts"
export type { Selector } from "./rules/enforce-boundaries/utils/selector.ts"
