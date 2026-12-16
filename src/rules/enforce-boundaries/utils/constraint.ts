import { isMatch } from "./selector.ts"
import type { Facts, Selector } from "./selector.ts"

/**
 * A package that matches `from` imports only packages that match `allow`, and
 * never a package that matches `deny`.
 */
type Constraint = {
  from: Selector
  allow?: Selector
  deny?: Selector
}

/** A constraint an import breaks, with the selector it fails */
type Violation = {
  messageId: "notAllowed" | "denied"
  from: Selector
  selector: Selector
}

/**
 * Find the constraints that the facts of an imported package break: each
 * `allow` they do not match, and each `deny` they match.
 *
 * @example
 * findViolations(
 *   { visibility: "private", type: "library", keywords: [] },
 *   { constraints: [{ from: {}, allow: { visibility: "public" } }] }
 * )
 * // => [{ messageId: "notAllowed", from: {}, selector: { visibility: "public" } }]
 */
const findViolations = (
  facts: Facts,
  { constraints }: { constraints: readonly Constraint[] }
): Violation[] =>
  constraints.flatMap(({ from, allow, deny }): Violation[] => [
    ...(allow !== undefined && !isMatch(facts, allow)
      ? [{ messageId: "notAllowed" as const, from, selector: allow }]
      : []),
    ...(deny !== undefined && isMatch(facts, deny)
      ? [{ messageId: "denied" as const, from, selector: deny }]
      : []),
  ])

export { findViolations }
export type { Constraint, Violation }
