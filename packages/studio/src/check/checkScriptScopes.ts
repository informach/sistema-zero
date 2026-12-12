import { ProjectStructureAnalysisLimitError } from '@sistemazero/core/learning'
import { javaScriptAstChildren } from '../blockly/codeIdeas'
import { normalizeIdentifier } from '../generators/identifier'

export type JavaScriptSyntaxNode = Record<string, unknown> & { type: string }
export const javaScriptNode = (value: unknown): value is JavaScriptSyntaxNode =>
  typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string'
export const isCheckScriptBindingName = (name: string) =>
  normalizeIdentifier(name) === name && !name.startsWith('__sz')

/** Source-owned program/run bodies; this identifies scopes, never declaration names. */
export function checkScriptScopeBodies(program: unknown): readonly JavaScriptSyntaxNode[] {
  if (!javaScriptNode(program) || program.type !== 'Program') return []
  const runs: JavaScriptSyntaxNode[] = []
  const pending: unknown[] = [program]
  let remaining = 200_000
  while (pending.length) {
    if (--remaining < 0) throw new ProjectStructureAnalysisLimitError()
    const node = pending.pop()
    if (Array.isArray(node)) {
      for (const child of node) pending.push(child)
      continue
    }
    if (!javaScriptNode(node)) continue
    if (
      (node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration') &&
      javaScriptNode(node.id) &&
      node.id.name === '__szProjectRun' &&
      javaScriptNode(node.body) &&
      typeof node.body.start === 'number'
    )
      runs.push(node.body)
    for (const [, child] of javaScriptAstChildren(node)) pending.push(child)
  }
  return [program, ...runs.reverse()]
}
