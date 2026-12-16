import path from "node:path"

/**
 * Check that an import specifier is a path, relative or absolute, and not a
 * package name.
 *
 * @example
 * isPath("../ui/src/index.ts") // => true
 * isPath("@acme/ui") // => false
 */
const isPath = (specifier: string): boolean =>
  specifier.startsWith(".") || path.isAbsolute(specifier)

/**
 * Read the package name of a bare import specifier.
 *
 * @example
 * toPackageName("@acme/ui/hooks") // => "@acme/ui"
 * toPackageName("lodash/get") // => "lodash"
 */
const toPackageName = (specifier: string): string => {
  const [first = "", second = ""] = specifier.split("/")

  return first.startsWith("@") ? `${first}/${second}` : first
}

export { isPath, toPackageName }
