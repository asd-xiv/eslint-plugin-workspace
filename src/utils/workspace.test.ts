import assert from "node:assert"
import path from "node:path"
import { describe, test } from "node:test"
import { setImmediate } from "node:timers/promises"

import {
  findPackageByPath,
  findWorkspacePackages,
  readWorkspacePackages,
} from "./workspace.ts"

const FIXTURES = path.join(import.meta.dirname, "..", "fixtures")
const WORKSPACE = path.join(FIXTURES, "workspace")

/** Run `fn`, and collect its warnings, which Node delivers a tick after `process.emitWarning` */
const collectWarnings = async (fn: () => unknown): Promise<string[]> => {
  const warnings: string[] = []
  const collect = (warning: Error): void => {
    warnings.push(`${warning.name}: ${warning.message}`)
  }

  process.on("warning", collect)
  fn()
  await setImmediate()
  process.off("warning", collect)

  return warnings
}

describe("utils/workspace :: readWorkspacePackages :: valid", () => {
  test("given [the workspace root] should [read each package with a name]", () => {
    const packages = readWorkspacePackages(WORKSPACE)

    assert.deepStrictEqual(
      packages
        .map(item => [item.name, item.parentFolder, item.isPrivate])
        .toSorted(),
      [
        ["@acme/hooks", "libs", false],
        ["@acme/lint-config", "configs", false],
        ["@acme/secret", "libs", true],
        ["@acme/ui", "libs", false],
        ["@acme/web", "apps", true],
      ]
    )
  })
})

describe("utils/workspace :: readWorkspacePackages :: edge", () => {
  test("given [a workspaces glob that starts with !] should [exclude the packages it matches]", () => {
    const names = readWorkspacePackages(WORKSPACE).map(item => item.name)

    assert.ok(!names.includes("@acme/ignored"))
  })

  test("given [a folder whose package.json has no workspaces] should [return no packages, and warn]", async () => {
    const dir = path.join(WORKSPACE, "libs", "hooks")
    let result: unknown

    const warnings = await collectWarnings(() => {
      result = readWorkspacePackages(dir)
    })

    assert.deepStrictEqual(result, [])
    assert.deepStrictEqual(warnings, [
      `WorkspacePluginWarning: No "workspaces" in "${path.join(dir, "package.json")}", so the rules of @asd14/eslint-plugin-workspace are disabled. Run ESLint from the workspace root`,
    ])
  })

  test("given [a folder with no package.json] should [return no packages, and warn]", async () => {
    let result: unknown

    const warnings = await collectWarnings(() => {
      result = readWorkspacePackages(FIXTURES)
    })

    assert.deepStrictEqual(result, [])
    assert.deepStrictEqual(warnings, [
      `WorkspacePluginWarning: No package.json in "${FIXTURES}", so the rules of @asd14/eslint-plugin-workspace are disabled. Run ESLint from the workspace root`,
    ])
  })
})

describe("utils/workspace :: findWorkspacePackages :: edge", () => {
  test("given [a folder read twice] should [read it once, and warn once]", async () => {
    const dir = path.join(WORKSPACE, "libs", "ui")
    let results: unknown[] = []

    const warnings = await collectWarnings(() => {
      results = [findWorkspacePackages(dir), findWorkspacePackages(dir)]
    })

    assert.strictEqual(results[0], results[1])
    assert.strictEqual(warnings.length, 1)
  })
})

describe("utils/workspace :: findPackageByPath :: edge", () => {
  test("given [a path in a package nested inside another] should [find the nested package]", () => {
    const harness = {
      name: "@acme/harness",
      root: "/acme/apps/harness",
      parentFolder: "apps",
      isPrivate: true,
      keywords: [],
    }
    const api = {
      name: "@acme/api",
      root: "/acme/apps/harness/apps/api",
      parentFolder: "apps",
      isPrivate: true,
      keywords: [],
    }

    assert.strictEqual(
      findPackageByPath([harness, api], {
        path: "/acme/apps/harness/apps/api/src/index.ts",
      }),
      api
    )
  })
})
