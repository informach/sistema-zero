import { ProjectStructureAnalysisLimitError } from '@sistemazero/core/learning'
import { normalizeIdentifier } from '../generators/identifier'
import { PROGRAMMING_VARIABLE_DECLARATION_FIELDS } from '../ir/programmingReferences'

type Node = Record<string, unknown>
type Kind = 'variable' | 'function'
interface Declaration {
  scope: 'global' | 'game'
  kind: Kind
  type: string
  name: string
  id: string | null
}
const record = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Only observable declarations, using the IR's existing semantic contract. A node ID
 * selects a candidate role; it is never evidence that the learner's behavior is correct.
 * Functions' locals cannot replace the enclosing game's objects through a matching ID.
 */
function declarations(project: unknown): Declaration[] {
  if (!record(project) || !record(project.ir)) return []
  const ir = project.ir
  const roots: { scope: Declaration['scope']; body: unknown }[] = record(ir.behavior)
    ? [
        { scope: 'global', body: ir.behavior.molds },
        { scope: 'game', body: ir.behavior.start },
      ]
    : [{ scope: 'global', body: ir.js }]
  const result: Declaration[] = []
  let budget = 200_000
  for (const root of roots) {
    if (!Array.isArray(root.body)) continue
    for (const node of root.body) {
      if (--budget < 0) throw new ProjectStructureAnalysisLimitError()
      if (
        !record(node) ||
        node.disabled === true ||
        node.enabled === false ||
        typeof node.type !== 'string'
      )
        continue
      const kind = node.type === 'funcDecl' ? 'function' : 'variable'
      const field =
        kind === 'function' ? 'name' : PROGRAMMING_VARIABLE_DECLARATION_FIELDS[node.type]
      if (!field || typeof node[field] !== 'string' || !node[field]) continue
      result.push({
        scope: root.scope,
        kind,
        type: node.type,
        name: node[field],
        id: typeof node.__id === 'string' && node.__id.length > 0 ? node.__id : null,
      })
    }
  }
  return result
}

/** Resolve only a declaration whose provenance is unambiguous. No source text,
 * material IDs, literals, properties or learner documents are rewritten here.
 * A missing candidate stays unresolved for the subsequent semantic matcher.
 */
export function bindInitialProjectSymbolNames(project: unknown, reference: unknown) {
  const original = declarations(reference),
    current = declarations(project)
  const originalByName = new Map<string, Declaration[]>()
  const currentByOrigin = new Map<string, Declaration[]>()
  const originKey = (item: Declaration) =>
    JSON.stringify([item.scope, item.kind, item.type, item.id])
  for (const item of original) {
    const key = `${item.kind}:${item.name}`
    const entries = originalByName.get(key) ?? []
    entries.push(item)
    originalByName.set(key, entries)
  }
  for (const item of current) {
    if (!item.id) continue
    const key = originKey(item)
    const entries = currentByOrigin.get(key) ?? []
    entries.push(item)
    currentByOrigin.set(key, entries)
  }
  const resolve = (name: string, kind: Kind): string => {
    const available = originalByName.get(`${kind}:${name}`) ?? []
    // The game's binding shadows a global binding exactly as in the generated run scope.
    const scoped = available.some((item) => item.scope === 'game')
      ? available.filter((item) => item.scope === 'game')
      : available
    if (scoped.length !== 1) return name
    const source = scoped[0]
    if (!source?.id) return name
    const matched = currentByOrigin.get(originKey(source)) ?? []
    return matched.length === 1 ? (matched[0]?.name ?? name) : name
  }
  return {
    variable: (name: string) => resolve(name, 'variable'),
    function: (name: string) => resolve(name, 'function'),
    emittedVariable: (name: string) => normalizeIdentifier(resolve(name, 'variable')),
    emittedFunction: (name: string) => normalizeIdentifier(resolve(name, 'function')),
  }
}
