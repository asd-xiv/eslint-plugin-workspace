/** The values of a package that a selector matches against. */
type Facts = {
  visibility: "public" | "private"
  type: string
  keywords: readonly string[]
}

/**
 * A set of packages: those that match every field it lists. A field lists one
 * value or several, and a package matches when it has one of them.
 */
type Selector = {
  visibility?: Facts["visibility"] | readonly Facts["visibility"][]
  type?: string | readonly string[]
  keyword?: string | readonly string[]
}

const SELECTOR_FIELDS = ["visibility", "type", "keyword"] as const

const toList = <T extends string>(value: T | readonly T[]): readonly T[] =>
  typeof value === "string" ? [value] : value

/**
 * Check that a package's facts match every field of a selector. An empty
 * selector matches every package.
 *
 * @example
 * isMatch({ visibility: "public", type: "library", keywords: ["react"] }, { keyword: ["react", "vue"] })
 * // => true
 */
const isMatch = (facts: Facts, selector: Selector): boolean =>
  (selector.visibility === undefined ||
    toList(selector.visibility).includes(facts.visibility)) &&
  (selector.type === undefined || toList(selector.type).includes(facts.type)) &&
  (selector.keyword === undefined ||
    toList(selector.keyword).some(keyword => facts.keywords.includes(keyword)))

/**
 * @example
 * formatSelector({ visibility: "public", type: ["library", "config"] })
 * // => "visibility: public, type: library | config"
 */
const formatSelector = (selector: Selector): string => {
  const parts = SELECTOR_FIELDS.flatMap(field => {
    const value = selector[field]

    return value === undefined ? [] : [`${field}: ${toList(value).join(" | ")}`]
  })

  return parts.length !== 0 ? parts.join(", ") : "any package"
}

/**
 * @example
 * formatFacts({ visibility: "private", type: "library", keywords: ["react"] })
 * // => "visibility: private, type: library, keywords: [react]"
 */
const formatFacts = (facts: Facts): string =>
  [
    `visibility: ${facts.visibility}`,
    `type: ${facts.type}`,
    ...(facts.keywords.length !== 0
      ? [`keywords: [${facts.keywords.join(", ")}]`]
      : []),
  ].join(", ")

/**
 * Name the packages a selector matches, for a sentence.
 *
 * @example
 * formatPackages({ visibility: "public" }) // => "packages with visibility: public"
 * formatPackages({}) // => "any package"
 */
const formatPackages = (selector: Selector): string =>
  SELECTOR_FIELDS.some(field => selector[field] !== undefined)
    ? `packages with ${formatSelector(selector)}`
    : "any package"

export { formatFacts, formatPackages, formatSelector, isMatch }
export type { Facts, Selector }
