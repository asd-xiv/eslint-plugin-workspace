import assert from "node:assert"
import { describe, test } from "node:test"

import { formatPackages } from "./selector.ts"

describe("rules/enforce-boundaries/utils/selector :: formatPackages :: valid", () => {
  test("given [a selector with fields] should [name the packages with them]", () => {
    assert.strictEqual(
      formatPackages({ visibility: "public", type: ["library", "config"] }),
      "packages with visibility: public, type: library | config"
    )
  })
})

describe("rules/enforce-boundaries/utils/selector :: formatPackages :: edge", () => {
  test("given [an empty selector] should [name any package]", () => {
    assert.strictEqual(formatPackages({}), "any package")
  })
})
