import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { effectiveBodyExecution } from '../blockly/blockContracts'
import { GROUP_DECL_BLOCKS, SPRITE_DECL_BLOCKS } from '../blockly/fields/declaringBlocks'
import {
  CANVAS_CONTEXT_LITERAL_BINDERS,
  CANVAS_CONTEXT_LOCAL_BINDERS,
  CHARACTER_LOOP_BINDERS,
  CLASS_DECL_BLOCKS,
  ENTITY3D_LOOP_BINDERS,
  FUNCTION_DECL_BLOCKS,
  FUNCTION_LOCAL_BINDERS,
  G3D_WORLD_DECL_BLOCKS,
  GROUP3D_DECL_BLOCKS,
  OBJECT3D_DECL_BLOCKS,
  OBJECT3D_LOOP_BINDERS,
  type ScopedBinderRegistry,
  SPRITE_LOOP_BINDERS,
  VARIABLE_DECL_BLOCKS,
  VARIABLE_LOOP_BINDERS,
} from '../blockly/fields/symbolBindingContracts'
import { normalizeIdentifier } from '../generators/identifier'

type Node = Record<string, unknown>
interface Scope {
  parent?: Scope
  names: ReadonlySet<string>
  uncertain?: boolean
}
const record = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const enabled = (value: Node) =>
  value.disabled !== true &&
  value.enabled !== false &&
  !(Array.isArray(value.disabledReasons) && value.disabledReasons.length)
const catalog = new Map(SERVER_BLOCK_CATALOG.map((block) => [block.type, block]))
const declarations = [
  VARIABLE_DECL_BLOCKS,
  FUNCTION_DECL_BLOCKS,
  CLASS_DECL_BLOCKS,
  G3D_WORLD_DECL_BLOCKS,
  OBJECT3D_DECL_BLOCKS,
  GROUP3D_DECL_BLOCKS,
  GROUP_DECL_BLOCKS,
]
const binders: readonly ScopedBinderRegistry[] = [
  VARIABLE_LOOP_BINDERS,
  FUNCTION_LOCAL_BINDERS,
  OBJECT3D_LOOP_BINDERS,
  CHARACTER_LOOP_BINDERS,
  ENTITY3D_LOOP_BINDERS,
  CANVAS_CONTEXT_LOCAL_BINDERS,
  SPRITE_LOOP_BINDERS,
]

/** Index the serialized occurrence's lexical scopes without Blockly or an extra IR interpreter.
 * Selectors and analysis consume the same declaration/callback tables.
 */
export function createBlockSymbolScopes(project: unknown) {
  const contexts = new WeakMap<object, Scope>()
  let remaining = 200_000
  const spend = () => {
    if (--remaining < 0) throw new ProjectStructureAnalysisLimitError()
  }
  const next = (node: Node): unknown => (record(node.next) ? node.next.block : undefined)
  const inputChild = (input: unknown): unknown =>
    record(input) ? (input.block ?? input.shadow) : undefined
  const add = (into: Set<string>, value: unknown) => {
    if (typeof value === 'string' && value) into.add(normalizeIdentifier(value))
  }
  const namesInChain = (head: unknown): Set<string> => {
    const names = new Set<string>()
    let node = head
    while (record(node)) {
      spend()
      if (enabled(node)) {
        const fields = record(node.fields) ? node.fields : {}
        for (const registry of declarations)
          for (const field of registry[String(node.type)] ?? []) add(names, fields[field])
        const sprite = SPRITE_DECL_BLOCKS[String(node.type)]
        if (sprite) add(names, fields[sprite.nameField ?? 'NAME'])
      }
      node = next(node)
    }
    return names
  }
  const fieldsFor = (
    registry: ScopedBinderRegistry,
    type: string,
    input: string,
    statement: boolean,
  ): readonly string[] => {
    const binder = registry[type]
    if (!binder) return []
    if (Array.isArray(binder)) return statement ? binder : []
    // Readonly array narrowing is not supplied by Array.isArray; Object.entries stays typed.
    const named = Object.entries(binder).find(([name]) => name === input)?.[1]
    return Array.isArray(named) ? named : []
  }
  const roots =
    record(project) &&
    record(project.blocksState) &&
    record(project.blocksState.blocks) &&
    Array.isArray(project.blocksState.blocks.blocks)
      ? project.blocksState.blocks.blocks
      : []
  const pending: { head: unknown; scope: Scope; depth: number }[] = []
  for (const root of roots)
    if (record(root) && enabled(root) && record(root.inputs)) {
      for (const input of Object.values(root.inputs))
        pending.push({ head: inputChild(input), scope: { names: new Set() }, depth: 0 })
    }
  while (pending.length) {
    const current = pending.pop()
    if (!current) continue
    if (current.depth > 64) throw new ProjectStructureAnalysisLimitError()
    let node = current.head
    while (record(node)) {
      spend()
      if (contexts.has(node)) throw new ProjectSymbolResolutionError()
      contexts.set(node, current.scope)
      if (enabled(node) && record(node.inputs)) {
        const type = String(node.type),
          definition = catalog.get(type)
        const fields = record(node.fields) ? node.fields : {}
        for (const [inputName, input] of Object.entries(node.inputs)) {
          const head = inputChild(input)
          const statement =
            definition?.connections.children.some(
              (child) => child.name === inputName && child.kind === 'statement',
            ) === true
          const names = statement ? namesInChain(head) : new Set<string>()
          for (const registry of binders)
            for (const field of fieldsFor(registry, type, inputName, statement))
              add(names, fields[field])
          for (const name of fieldsFor(CANVAS_CONTEXT_LITERAL_BINDERS, type, inputName, statement))
            add(names, name)
          if (
            statement &&
            effectiveBodyExecution(definition?.contract) === 'function' &&
            record(node.extraState) &&
            Array.isArray(node.extraState.params)
          )
            for (const parameter of node.extraState.params)
              if (record(parameter)) add(names, parameter.name)
          pending.push({
            head,
            scope:
              !definition || statement || names.size
                ? { parent: current.scope, names, ...(!definition ? { uncertain: true } : {}) }
                : current.scope,
            depth: current.depth + 1,
          })
        }
      }
      node = next(node)
    }
  }
  return (node: object, name: string): boolean => {
    let scope = contexts.get(node)
    if (!scope) throw new ProjectSymbolResolutionError()
    const emitted = normalizeIdentifier(name)
    while (scope) {
      if (scope.uncertain) throw new ProjectSymbolResolutionError()
      if (scope.names.has(emitted)) return true
      scope = scope.parent
    }
    return false
  }
}
