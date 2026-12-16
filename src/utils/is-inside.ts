import path from "node:path"

/**
 * Check that a path is a folder, or sits inside it.
 *
 * @example
 * isInside("/acme/libs/ui/src/index.ts", { dir: "/acme/libs/ui" }) // => true
 * isInside("/acme/libs/ui", { dir: "/acme/libs/ui" }) // => true
 * isInside("/acme/libs/hooks/src/index.ts", { dir: "/acme/libs/ui" }) // => false
 */
const isInside = (file: string, { dir }: { dir: string }): boolean => {
  const relative = path.relative(dir, file)

  return relative.split(path.sep)[0] !== ".." && !path.isAbsolute(relative)
}

export { isInside }
