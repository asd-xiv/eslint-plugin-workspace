import assert from "node:assert"
import { describe, test } from "node:test"

import { findViolations } from "./constraint.ts"

const PRIVATE_UI = {
  visibility: "private" as const,
  type: "library",
  keywords: ["react-ui"],
}

describe("rules/enforce-boundaries/utils/constraint :: findViolations :: valid", () => {
  test("given [facts that fail an allow and match a deny] should [find both]", () => {
    assert.deepStrictEqual(
      findViolations(PRIVATE_UI, {
        constraints: [
          { from: {}, allow: { visibility: "public" } },
          { from: {}, deny: { keyword: "react-ui" } },
          { from: {}, allow: { type: "library" } },
        ],
      }),
      [
        {
          messageId: "notAllowed",
          from: {},
          selector: { visibility: "public" },
        },
        { messageId: "denied", from: {}, selector: { keyword: "react-ui" } },
      ]
    )
  })
})

describe("rules/enforce-boundaries/utils/constraint :: findViolations :: edge", () => {
  test("given [a constraint with an allow and a deny] should [check both]", () => {
    assert.deepStrictEqual(
      findViolations(PRIVATE_UI, {
        constraints: [
          {
            from: {},
            allow: { type: "app" },
            deny: { visibility: "private" },
          },
        ],
      }),
      [
        { messageId: "notAllowed", from: {}, selector: { type: "app" } },
        { messageId: "denied", from: {}, selector: { visibility: "private" } },
      ]
    )
  })

  test("given [no constraints] should [find none]", () => {
    assert.deepStrictEqual(findViolations(PRIVATE_UI, { constraints: [] }), [])
  })
})
