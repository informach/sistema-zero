import { parse } from '@babel/parser'
import { VISITOR_KEYS } from '@babel/types'
import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
import { CODE_IDEAS_MAX_CHARS } from '../blockly/codeIdeas'
import { checkScriptObservedScopes } from './instrumentCheckScript'

type Node = Record<string, unknown> & { type: string }
interface Binding {
  variables: number
  functions: number
  calls: number
}
interface Scope {
  parent?: Scope
  ownsVar: boolean
  bindings: Map<string, Binding>
}
const nodeOf = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && 'type' in value && typeof value.type === 'string'
const functionValues = new Set(['ArrowFunctionExpression', 'FunctionExpression'])
const functionNodes = new Set([
  ...functionValues,
  'FunctionDeclaration',
  'ObjectMethod',
  'ClassMethod',
  'ClassPrivateMethod',
])

/** Compile-time syntax evidence for the SAME roots exposed by the runtime reader.
 * Bindings, not identifier spellings, connect calls to declarations. This proves
 * syntax only; behavioral objectives still execute the captured learner source.
 */
export function collectJavaScriptBindingConcepts(source: string) {
  if (source.length > CODE_IDEAS_MAX_CHARS) throw new ProjectStructureAnalysisLimitError()
  let program: ReturnType<typeof parse>['program']
  try {
    program = parse(source, {
      sourceType: 'unambiguous',
      allowAwaitOutsideFunction: true,
      allowReturnOutsideFunction: true,
      errorRecovery: false,
    }).program
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw new ProjectStructureAnalysisLimitError()
    throw new ProjectSymbolResolutionError()
  }
  let remaining = 200_000
  const spend = (depth: number) => {
    if (--remaining < 0 || depth > 128) throw new ProjectStructureAnalysisLimitError()
  }
  const scopeFor = new WeakMap<object, Scope>()
  const calls: { node: Node; scope: Scope }[] = []
  const assignments: { node: Node; scope: Scope }[] = []
  const makeScope = (parent?: Scope, ownsVar = false): Scope => ({
    parent,
    ownsVar,
    bindings: new Map(),
  })
  const bind = (scope: Scope, name: string) => {
    let binding = scope.bindings.get(name)
    if (!binding) {
      binding = { variables: 0, functions: 0, calls: 0 }
      scope.bindings.set(name, binding)
    }
    return binding
  }
  const pattern = (value: unknown, scope: Scope, variable: boolean, depth = 0): void => {
    spend(depth)
    if (!nodeOf(value)) return
    if (value.type === 'Identifier' && typeof value.name === 'string') {
      const binding = bind(scope, value.name)
      if (variable) binding.variables++
    } else if (value.type === 'ObjectPattern' && Array.isArray(value.properties)) {
      for (const entry of value.properties)
        if (nodeOf(entry))
          pattern(
            entry.type === 'RestElement' ? entry.argument : entry.value,
            scope,
            variable,
            depth + 1,
          )
    } else if (value.type === 'ArrayPattern' && Array.isArray(value.elements)) {
      for (const entry of value.elements) pattern(entry, scope, variable, depth + 1)
    } else if (value.type === 'AssignmentPattern') pattern(value.left, scope, variable, depth + 1)
    else if (value.type === 'RestElement') pattern(value.argument, scope, variable, depth + 1)
  }
  const nearestVar = (scope: Scope): Scope => {
    let current = scope
    while (!current.ownsVar && current.parent) current = current.parent
    return current
  }
  const lookup = (scope: Scope, name: string): Binding | undefined => {
    let current: Scope | undefined = scope
    while (current) {
      const binding = current.bindings.get(name)
      if (binding) return binding
      current = current.parent
    }
    return undefined
  }
  const identifier = (value: unknown) =>
    nodeOf(value) && value.type === 'Identifier' && typeof value.name === 'string'
      ? value.name
      : undefined
  const visit = (value: unknown, parent: Scope, depth: number, reuseBlock = false): void => {
    spend(depth)
    if (Array.isArray(value)) {
      for (const child of value) visit(child, parent, depth + 1)
      return
    }
    if (!nodeOf(value)) return
    const node = value
    if (node.type === 'WithStatement') throw new ProjectSymbolResolutionError()
    let scope = parent
    if (
      (node.type === 'BlockStatement' && !reuseBlock) ||
      [
        'ForStatement',
        'ForOfStatement',
        'ForInStatement',
        'CatchClause',
        'SwitchStatement',
        'ClassBody',
      ].includes(node.type)
    )
      scope = makeScope(parent)
    if (node.type === 'StaticBlock') scope = makeScope(parent, true)
    scopeFor.set(node, scope)
    if (node.type === 'VariableDeclaration' && Array.isArray(node.declarations)) {
      const target = node.kind === 'var' ? nearestVar(scope) : scope
      for (const declaration of node.declarations) {
        if (!nodeOf(declaration)) continue
        pattern(declaration.id, target, true)
        const name = identifier(declaration.id)
        if (name && nodeOf(declaration.init) && functionValues.has(declaration.init.type))
          bind(target, name).functions++
      }
    }
    if (node.type === 'ImportDeclaration' && Array.isArray(node.specifiers))
      for (const specifier of node.specifiers)
        if (nodeOf(specifier)) pattern(specifier.local, scope, false)
    if (node.type === 'CatchClause') pattern(node.param, scope, false)
    if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') {
      const name = identifier(node.id)
      if (name && node.type === 'ClassDeclaration') bind(scope, name)
      const classScope = makeScope(scope)
      if (name) bind(classScope, name)
      for (const key of VISITOR_KEYS[node.type] ?? [])
        visit(node[key], key === 'body' ? classScope : scope, depth + 1)
      return
    }
    if (functionNodes.has(node.type)) {
      const name = identifier(node.id)
      if (name && node.type === 'FunctionDeclaration') bind(scope, name).functions++
      // Default parameters run outside the function body's var environment.
      const self = makeScope(scope)
      if (name && node.type === 'FunctionExpression') bind(self, name)
      const parameters = makeScope(self, true)
      if (Array.isArray(node.params))
        for (const parameter of node.params) pattern(parameter, parameters, false)
      const body = makeScope(parameters, true)
      for (const key of VISITOR_KEYS[node.type] ?? []) {
        if (key === 'id') continue
        const childScope = key === 'body' ? body : key === 'params' ? parameters : scope
        visit(node[key], childScope, depth + 1, key === 'body')
      }
      return
    }
    if (node.type === 'CallExpression' || node.type === 'OptionalCallExpression')
      calls.push({ node, scope })
    if (node.type === 'AssignmentExpression') assignments.push({ node, scope })
    for (const key of VISITOR_KEYS[node.type] ?? [])
      visit(
        node[key],
        node.type === 'SwitchStatement' && key === 'discriminant' ? parent : scope,
        depth + 1,
      )
  }
  const root = makeScope(undefined, true)
  visit(program, root, 0)
  for (const { node, scope } of assignments) {
    const name = identifier(node.left)
    if (name && nodeOf(node.right) && functionValues.has(node.right.type)) {
      const binding = lookup(scope, name)
      if (binding) binding.functions++
    }
  }
  for (const { node, scope } of calls) {
    let name = identifier(node.callee)
    if (
      !name &&
      nodeOf(node.callee) &&
      ['MemberExpression', 'OptionalMemberExpression'].includes(node.callee.type)
    ) {
      const member = node.callee
      const property = !member.computed
        ? identifier(member.property)
        : nodeOf(member.property) && member.property.type === 'StringLiteral'
          ? member.property.value
          : undefined
      if (property === 'call' || property === 'apply') name = identifier(member.object)
    }
    if (!name) continue
    const binding = lookup(scope, name)
    if (name === 'eval' && !binding) throw new ProjectSymbolResolutionError()
    if (binding) binding.calls++
  }
  const observed = checkScriptObservedScopes(program)
  return (name: string): Readonly<Binding> => {
    const candidates = new Set<Binding>()
    for (const entry of observed) {
      if (!entry.names.includes(name)) continue
      const binding = scopeFor.get(entry.node)?.bindings.get(name)
      if (binding) candidates.add(binding)
    }
    if (candidates.size !== 1) throw new ProjectSymbolResolutionError()
    const binding = candidates.values().next().value
    if (!binding) throw new ProjectSymbolResolutionError()
    return binding
  }
}
