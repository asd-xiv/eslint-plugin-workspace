import fs from "node:fs"
import path from "node:path"

import { partition } from "@asd14/m/array"
import { isPlainObject } from "@asd14/m/type-guard"

import { isInside } from "./is-inside.ts"

/** A package of an npm workspace: its folder, and the fields of its package.json the rules read. */
type WorkspacePackage = {
  /** The npm name, eg. `@acme/ui` */
  name: string
  /** Absolute path to the package folder */
  root: string
  /** Name of the package's parent folder, eg. `libs` */
  parentFolder: string
  /** `"private": true` in its package.json */
  isPrivate: boolean
  /** Its package.json `keywords` */
  keywords: string[]
}

const readJsonObject = (file: string): Record<string, unknown> | undefined => {
  const json: unknown = JSON.parse(fs.readFileSync(file, "utf8"))

  return isPlainObject(json) ? json : undefined
}

const toStrings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item: unknown): item is string => typeof item === "string")
    : []

/**
 * Read a workspace package from its package.json. Returns `undefined` when the
 * file is missing, or names no package.
 */
const readWorkspacePackage = (
  packageJsonFile: string
): WorkspacePackage | undefined => {
  const json = readJsonObject(packageJsonFile)
  const name = json?.["name"]

  if (json === undefined || typeof name !== "string") {
    return undefined
  }

  const root = path.dirname(packageJsonFile)

  return {
    name,
    root,
    parentFolder: path.basename(path.dirname(root)),
    isPrivate: json["private"] === true,
    keywords: toStrings(json["keywords"]),
  }
}

// Warn the way ESLint does, so `--no-warnings` silences this warning and
// ESLint's
const warnNoWorkspace = (reason: string): void => {
  process.emitWarning(
    `${reason}, so the rules of @asd14/eslint-plugin-workspace are disabled. Run ESLint from the workspace root`,
    "WorkspacePluginWarning"
  )
}

/**
 * Read each package that `workspaces` lists, in the package.json in `root`.
 *
 * Returns `[]` when `root` has no package.json, or it lists no `workspaces`.
 * It warns then, because each rule is disabled.
 *
 * @example
 * readWorkspacePackages("/code/acme")
 * // => [{ name: "@acme/ui", root: "/code/acme/libs/ui", parentFolder: "libs", isPrivate: false, keywords: ["react"] }]
 */
const readWorkspacePackages = (root: string): WorkspacePackage[] => {
  const packageJsonFile = path.join(root, "package.json")

  if (!fs.existsSync(packageJsonFile)) {
    warnNoWorkspace(`No package.json in "${root}"`)

    return []
  }

  const globs = toStrings(readJsonObject(packageJsonFile)?.["workspaces"])

  if (globs.length === 0) {
    warnNoWorkspace(`No "workspaces" in "${packageJsonFile}"`)

    return []
  }

  // Read the globs the way @npmcli/map-workspaces does for `npm install`: a
  // glob that starts with `!` excludes the packages it matches
  const [excludes, includes] = partition(glob => glob.startsWith("!"), globs)
  const toPackageJsonGlob = (glob: string): string =>
    path.posix.join(glob.replace(/^!/, ""), "package.json")

  return fs
    .globSync(includes.map(toPackageJsonGlob), {
      cwd: root,
      exclude: ["**/node_modules/**", ...excludes.map(toPackageJsonGlob)],
    })
    .map(file => readWorkspacePackage(path.join(root, file)))
    .filter(item => item !== undefined)
}

// Read the workspace once per `cwd`, not once per file: ESLint calls a rule's
// `create` for each file it lints. Nothing clears the cache, so a long-running
// ESLint, eg. in an editor, sees a package.json change only after a restart
const packagesByCwd = new Map<string, WorkspacePackage[]>()

/**
 * Read each package that `workspaces` lists, in the package.json in `cwd`,
 * once per `cwd`.
 *
 * @see {@link readWorkspacePackages} for the read, without the cache
 */
const findWorkspacePackages = (cwd: string): WorkspacePackage[] => {
  const packages =
    packagesByCwd.get(cwd) ?? readWorkspacePackages(path.resolve(cwd))

  packagesByCwd.set(cwd, packages)

  return packages
}

/**
 * Find the workspace package whose folder contains a path. A package can sit
 * inside another, eg. a nested workspace: it returns the package with the
 * deepest folder.
 *
 * @example
 * findPackageByPath(packages, { path: "/code/acme/libs/ui/src/index.ts" })
 * // => { name: "@acme/ui", root: "/code/acme/libs/ui", … }
 */
const findPackageByPath = (
  packages: readonly WorkspacePackage[],
  { path: file }: { path: string }
): WorkspacePackage | undefined =>
  packages
    .filter(item => isInside(file, { dir: item.root }))
    .toSorted((a, b) => b.root.length - a.root.length)[0]

export { findPackageByPath, findWorkspacePackages, readWorkspacePackages }
export type { WorkspacePackage }
