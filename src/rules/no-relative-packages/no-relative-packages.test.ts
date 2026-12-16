import path from "node:path"
import { describe, it } from "node:test"

import { RuleTester } from "eslint"

import { noRelativePackages } from "./no-relative-packages.ts"

const WORKSPACE = path.join(
  import.meta.dirname,
  "..",
  "..",
  "fixtures",
  "workspace"
)

// The rule reads the workspace from the folder ESLint runs in. RuleTester
// takes that folder from the process when it is created. `node --test` runs
// each test file in its own process
process.chdir(WORKSPACE)

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const ruleTester = new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module" },
})

describe("rules/no-relative-packages :: noRelativePackages :: valid", () => {
  ruleTester.run("no-relative-packages", noRelativePackages, {
    valid: [
      {
        name: "given [another package imported by its name] should [pass]",
        code: 'import { useX } from "@acme/hooks"',
        filename: path.join(WORKSPACE, "libs/ui/src/index.ts"),
      },
      {
        name: "given [paths up to the utils of its own module and package] should [pass]",
        code: 'import { sortRows } from "../utils/sort-rows.ts"\nimport { formatDate } from "../../utils/format-date.ts"',
        filename: path.join(WORKSPACE, "libs/ui/src/table/header/header.ts"),
      },
    ],
    invalid: [],
  })
})

describe("rules/no-relative-packages :: noRelativePackages :: edge", () => {
  ruleTester.run("no-relative-packages", noRelativePackages, {
    valid: [
      {
        name: "given [a path outside every package] should [pass]",
        code: 'import { build } from "../../../tools/build.ts"',
        filename: path.join(WORKSPACE, "libs/ui/src/index.ts"),
      },
      {
        name: "given [a file outside every package] should [pass]",
        code: 'import { Button } from "../libs/ui/src/button.ts"',
        filename: path.join(WORKSPACE, "tools/build.ts"),
      },
    ],
    invalid: [
      {
        name: "given [a re-export and an import() by a path into another package] should [report each]",
        code: 'export * from "../../ui/src/index.ts"\nawait import("../../ui/src/button.ts")',
        filename: path.join(WORKSPACE, "libs/hooks/src/index.ts"),
        errors: [{ messageId: "importByPath" }, { messageId: "importByPath" }],
      },
    ],
  })
})

describe("rules/no-relative-packages :: noRelativePackages :: invalid", () => {
  ruleTester.run("no-relative-packages", noRelativePackages, {
    valid: [],
    invalid: [
      {
        name: "given [a path into another package's folder] should [report the import by path]",
        code: 'import { Button } from "../../ui/src/button.ts"',
        filename: path.join(WORKSPACE, "libs/hooks/src/index.ts"),
        errors: [
          {
            message:
              'Import "@acme/ui" by its package name, not by a path into its folder',
          },
        ],
      },
    ],
  })
})
