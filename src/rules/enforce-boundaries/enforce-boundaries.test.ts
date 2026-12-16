import path from "node:path"
import { describe, it } from "node:test"

import { RuleTester } from "eslint"

import { enforceBoundaries } from "./enforce-boundaries.ts"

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

const OPTIONS = [
  {
    type: { default: "library", byFolder: { apps: "app", configs: "config" } },
    constraints: [
      { from: { visibility: "public" }, allow: { visibility: "public" } },
      { from: { type: "library" }, allow: { type: ["library", "config"] } },
      { from: { keyword: "react-hooks" }, deny: { keyword: "react-ui" } },
    ],
  },
]

const inPackage = (dir: string): string =>
  path.join(WORKSPACE, dir, "src", "index.ts")

describe("rules/enforce-boundaries :: enforceBoundaries :: valid", () => {
  ruleTester.run("enforce-boundaries", enforceBoundaries, {
    valid: [
      {
        name: "given [a public library importing a public library] should [pass]",
        code: 'import { useX } from "@acme/hooks"',
        filename: inPackage("libs/ui"),
        options: OPTIONS,
      },
      {
        name: "given [a library importing a config] should [pass]",
        code: 'import config from "@acme/lint-config"',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
      },
      {
        name: "given [a private app importing a private library] should [pass]",
        code: 'import { key } from "@acme/secret"',
        filename: inPackage("apps/web"),
        options: OPTIONS,
      },
    ],
    invalid: [],
  })
})

describe("rules/enforce-boundaries :: enforceBoundaries :: edge", () => {
  ruleTester.run("enforce-boundaries", enforceBoundaries, {
    valid: [
      {
        name: "given [a Node built-in or a package outside the workspace] should [pass]",
        code: 'import fs from "node:fs"\nimport get from "lodash/get"',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
      },
      {
        name: "given [a package importing itself, by name or by path] should [pass]",
        code: 'import { a } from "@acme/hooks"\nimport { b } from "./b.js"',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
      },
      {
        name: "given [an import() of a computed name] should [pass]",
        code: 'const name = "@acme/secret"\nawait import(name)',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
      },
      {
        name: "given [a folder whose package.json has no name] should [pass]",
        code: 'import { a } from "@acme/hooks"',
        filename: inPackage("libs/nameless"),
        options: OPTIONS,
      },
      {
        name: "given [a file outside every package] should [pass]",
        code: 'import { key } from "@acme/secret"',
        filename: path.join(WORKSPACE, "tools", "build.ts"),
        options: OPTIONS,
      },
    ],
    invalid: [
      {
        name: "given [a subpath of a private package] should [check the package]",
        code: 'import { key } from "@acme/secret/keys"',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
        errors: [{ messageId: "notAllowed" }],
      },
      {
        name: "given [no type option] should [give every package the type library]",
        code: 'import { key } from "@acme/secret"',
        filename: inPackage("apps/web"),
        options: [
          {
            constraints: [
              { from: { type: "library" }, deny: { visibility: "private" } },
            ],
          },
        ],
        errors: [{ messageId: "denied" }],
      },
      {
        name: "given [an empty from] should [check every package]",
        code: 'import { App } from "@acme/web"',
        filename: inPackage("libs/secret"),
        options: [
          { constraints: [{ from: {}, deny: { visibility: "private" } }] },
        ],
        errors: [
          {
            message:
              '"@acme/secret" (any package) may not import packages with visibility: private. "@acme/web" has visibility: private, type: library',
          },
        ],
      },
      {
        name: "given [an `export *`, an `export { } from` and an `import()` of a private package] should [report each]",
        code: 'export * from "@acme/secret"\nexport { key } from "@acme/secret"\nawait import("@acme/secret")',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
        errors: [
          { messageId: "notAllowed" },
          { messageId: "notAllowed" },
          { messageId: "notAllowed" },
        ],
      },
    ],
  })
})

describe("rules/enforce-boundaries :: enforceBoundaries :: invalid", () => {
  ruleTester.run("enforce-boundaries", enforceBoundaries, {
    valid: [],
    invalid: [
      {
        name: "given [a public library importing a private library] should [report what it may import]",
        code: 'import { key } from "@acme/secret"',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
        errors: [
          {
            message:
              '"@acme/hooks" (visibility: public) may import only packages with visibility: public. "@acme/secret" has visibility: private, type: library',
          },
        ],
      },
      {
        name: "given [a library importing an app] should [report what it may import]",
        code: 'import { App } from "@acme/web"',
        filename: inPackage("libs/secret"),
        options: OPTIONS,
        errors: [
          {
            message:
              '"@acme/secret" (type: library) may import only packages with type: library | config. "@acme/web" has visibility: private, type: app',
          },
        ],
      },
      {
        name: "given [an import of a package with a denied keyword] should [report the keyword]",
        code: 'import { Button } from "@acme/ui"',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
        errors: [
          {
            message:
              '"@acme/hooks" (keyword: react-hooks) may not import packages with keyword: react-ui. "@acme/ui" has visibility: public, type: library, keywords: [react-ui]',
          },
        ],
      },
      {
        name: "given [a path into the folder of a denied package] should [check it as an import of that package]",
        code: 'import { Button } from "../../ui/src/button.js"',
        filename: inPackage("libs/hooks"),
        options: OPTIONS,
        errors: [
          {
            message:
              '"@acme/hooks" (keyword: react-hooks) may not import packages with keyword: react-ui. "@acme/ui" has visibility: public, type: library, keywords: [react-ui]',
          },
        ],
      },
    ],
  })
})
