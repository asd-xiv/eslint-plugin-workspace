import type { Rule } from "eslint"

/** The node of an import's source, eg. `"@acme/ui"` in an import declaration */
type SourceNode = { type: string; value?: unknown } | null | undefined

type OnImportFn = (node: Rule.Node, specifier: string) => void

/**
 * Call `onImport` once for each import, re-export and `import()` whose source
 * is a string, with that string.
 *
 * @example
 * create: context =>
 *   visitImports((node, specifier) => {
 *     context.report({ node, message: `Imports ${specifier}` })
 *   })
 */
const visitImports = (onImport: OnImportFn): Rule.RuleListener => {
  const visit = (node: Rule.Node, source: SourceNode): void => {
    if (source?.type === "Literal" && typeof source.value === "string") {
      onImport(node, source.value)
    }
  }

  return {
    ImportDeclaration: node => {
      visit(node, node.source)
    },
    ExportAllDeclaration: node => {
      visit(node, node.source)
    },
    ExportNamedDeclaration: node => {
      visit(node, node.source)
    },
    ImportExpression: node => {
      visit(node, node.source)
    },
  }
}

export { visitImports }
export type { OnImportFn }
