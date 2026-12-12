import { parse } from '@babel/parser'
import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
import { CODE_IDEAS_MAX_CHARS, javaScriptAstChildren } from '../blockly/codeIdeas'
import {
  checkScriptScopeBodies,
  isCheckScriptBindingName,
  type JavaScriptSyntaxNode,
  javaScriptNode,
} from './checkScriptScopes'

type Node = JavaScriptSyntaxNode
export type JavaScriptBindingKind = 'variable' | 'function' | 'class'
export interface JavaScriptBindingDefinition {
  kind: JavaScriptBindingKind
  node: Node
}
export interface JavaScriptRootBinding {
  name: string
  kinds: readonly JavaScriptBindingKind[]
  identity: object
  definition?: JavaScriptBindingDefinition
  variables: number
  functions: number
  classes: number
  calls: number
}
interface Binding {
  variables: number
  functions: number
  classes: number
  calls: number
}
interface Scope {
  parent?: Scope
  ownsVar: boolean
  bindings: Map<string, Binding>
}
const nodeOf = javaScriptNode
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
  const index = collectJavaScriptProgramBindings(program)
  index.assertComplete()
  return index
}

/** Internal compiler adapter. Call only with the host's own native-parser program. */
export function collectJavaScriptProgramBindings(program: unknown) {
  if (!nodeOf(program) || program.type !== 'Program') throw new ProjectSymbolResolutionError()
  let remaining = 200_000
  let dynamicScope = false
  const spend = (depth: number) => {
    if (--remaining < 0 || depth > 128) throw new ProjectStructureAnalysisLimitError()
  }
  const scopeFor = new WeakMap<object, Scope>()
  const declarations = new WeakMap<object, Binding>()
  const definitions = new WeakMap<Binding, JavaScriptBindingDefinition[]>()
  const identities = new WeakMap<object, Binding>()
  const selfAliases = new Map<Binding, Binding>()
  const functionOrigins = new WeakMap<object, Binding>()
  const references: { node: Node; scope: Scope }[] = []
  const define = (binding: Binding, node: Node, kind: JavaScriptBindingKind) => {
    const entries = definitions.get(binding) ?? []
    entries.push({ node, kind })
    definitions.set(binding, entries)
  }
  const identity = (binding: Binding) => {
    let current = binding
    if (!selfAliases.has(binding)) return binding
    const seen = new Set<Binding>()
    while (selfAliases.has(current)) {
      if (seen.has(current)) throw new ProjectSymbolResolutionError()
      seen.add(current)
      const parent = selfAliases.get(current)
      if (!parent) break
      current = parent
    }
    return current
  }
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
      binding = { variables: 0, functions: 0, classes: 0, calls: 0 }
      scope.bindings.set(name, binding)
    }
    return binding
  }
  const pattern = (
    value: unknown,
    scope: Scope,
    variable: boolean,
    depth = 0,
    definition?: Node,
  ): void => {
    spend(depth)
    if (!nodeOf(value)) return
    if (value.type === 'Identifier' && typeof value.name === 'string') {
      const binding = bind(scope, value.name)
      declarations.set(value, binding)
      if (variable) binding.variables++
      if (definition) define(binding, definition, 'variable')
    } else if (value.type === 'ObjectPattern' && Array.isArray(value.properties)) {
      for (const entry of value.properties)
        if (nodeOf(entry))
          pattern(
            entry.type === 'RestElement' ? entry.argument : entry.value,
            scope,
            variable,
            depth + 1,
            definition,
          )
    } else if (value.type === 'ArrayPattern' && Array.isArray(value.elements)) {
      for (const entry of value.elements) pattern(entry, scope, variable, depth + 1, definition)
    } else if (value.type === 'AssignmentPattern')
      pattern(value.left, scope, variable, depth + 1, definition)
    else if (value.type === 'RestElement')
      pattern(value.argument, scope, variable, depth + 1, definition)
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
  const visit = (
    value: unknown,
    parent: Scope,
    depth: number,
    reuseBlock = false,
    parentNode?: Node,
    field?: string,
  ): void => {
    spend(depth)
    if (Array.isArray(value)) {
      for (const child of value) visit(child, parent, depth + 1, false, parentNode, field)
      return
    }
    if (!nodeOf(value)) return
    const node = value
    if (node.type === 'Identifier' && typeof node.name === 'string') {
      const literal =
        parentNode &&
        ((field === 'key' &&
          !parentNode.computed &&
          [
            'ObjectProperty',
            'ObjectMethod',
            'ClassMethod',
            'ClassPrivateMethod',
            'ClassProperty',
            'ClassPrivateProperty',
          ].includes(parentNode.type)) ||
          (field === 'property' &&
            !parentNode.computed &&
            ['MemberExpression', 'OptionalMemberExpression'].includes(parentNode.type)) ||
          (field === 'label' &&
            ['LabeledStatement', 'BreakStatement', 'ContinueStatement'].includes(
              parentNode.type,
            )) ||
          parentNode.type === 'MetaProperty' ||
          parentNode.type === 'PrivateName' ||
          (field === 'imported' && parentNode.type === 'ImportSpecifier') ||
          (field === 'exported' && parentNode.type === 'ExportSpecifier'))
      if (!literal) references.push({ node, scope: parent })
      return
    }
    if (node.type === 'WithStatement') dynamicScope = true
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
        pattern(declaration.id, target, true, 0, declaration)
        const name = identifier(declaration.id)
        if (name && nodeOf(declaration.init)) {
          const binding = bind(target, name)
          if (functionValues.has(declaration.init.type)) binding.functions++
          if (declaration.init.type === 'ClassExpression') binding.classes++
          if (
            functionValues.has(declaration.init.type) ||
            declaration.init.type === 'ClassExpression'
          )
            functionOrigins.set(declaration.init, binding)
        }
      }
    }
    if (node.type === 'ImportDeclaration' && Array.isArray(node.specifiers))
      for (const specifier of node.specifiers)
        if (nodeOf(specifier)) pattern(specifier.local, scope, false)
    if (node.type === 'CatchClause') pattern(node.param, scope, false)
    if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') {
      const name = identifier(node.id)
      let owner = functionOrigins.get(node)
      if (name && node.type === 'ClassDeclaration') {
        owner = bind(scope, name)
        owner.classes++
        define(owner, node, 'class')
        if (nodeOf(node.id)) declarations.set(node.id, owner)
      }
      const classScope = makeScope(scope)
      if (name) {
        const self = bind(classScope, name)
        if (owner && owner !== self) selfAliases.set(self, owner)
        if (node.type === 'ClassExpression' && nodeOf(node.id)) declarations.set(node.id, self)
      }
      for (const [key, child] of javaScriptAstChildren(node))
        visit(child, key === 'body' ? classScope : scope, depth + 1, false, node, key)
      return
    }
    if (functionNodes.has(node.type)) {
      const name = identifier(node.id)
      if (name && node.type === 'FunctionDeclaration') {
        const binding = bind(scope, name)
        binding.functions++
        define(binding, node, 'function')
        if (nodeOf(node.id)) declarations.set(node.id, binding)
      }
      // Default parameters run outside the function body's var environment.
      const self = makeScope(scope)
      if (name && node.type === 'FunctionExpression') {
        const binding = bind(self, name)
        const origin = functionOrigins.get(node)
        if (origin) selfAliases.set(binding, origin)
        if (nodeOf(node.id)) declarations.set(node.id, binding)
      }
      const parameters = makeScope(self, true)
      if (Array.isArray(node.params))
        for (const parameter of node.params) pattern(parameter, parameters, false)
      const body = makeScope(parameters, true)
      for (const [key, child] of javaScriptAstChildren(node)) {
        if (key === 'id') continue
        const childScope = key === 'body' ? body : key === 'params' ? parameters : scope
        visit(child, childScope, depth + 1, key === 'body', node, key)
      }
      return
    }
    if (node.type === 'CallExpression' || node.type === 'OptionalCallExpression')
      calls.push({ node, scope })
    if (node.type === 'AssignmentExpression') assignments.push({ node, scope })
    for (const [key, child] of javaScriptAstChildren(node))
      visit(
        child,
        node.type === 'SwitchStatement' && key === 'discriminant' ? parent : scope,
        depth + 1,
        false,
        node,
        key,
      )
  }
  const root = makeScope(undefined, true)
  visit(program, root, 0)
  for (const { node, scope } of references) {
    const binding =
      declarations.get(node) ??
      (typeof node.name === 'string' ? lookup(scope, node.name) : undefined)
    if (binding) identities.set(node, identity(binding))
  }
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
    if (name === 'eval' && !binding) dynamicScope = true
    if (binding) identity(binding).calls++
  }
  const scopes = checkScriptScopeBodies(program).map((node) => {
    const scope = scopeFor.get(node)
    if (!scope) throw new ProjectSymbolResolutionError()
    const roots: JavaScriptRootBinding[] = []
    for (const [name, binding] of scope.bindings) {
      if (!isCheckScriptBindingName(name)) continue
      const kinds: JavaScriptBindingKind[] = []
      if (binding.variables) kinds.push('variable')
      if (binding.functions) kinds.push('function')
      if (binding.classes) kinds.push('class')
      if (!kinds.length) kinds.push('variable') // Imported values still have lexical identity.
      const entries = definitions.get(binding) ?? []
      roots.push({
        name,
        kinds,
        identity: identity(binding),
        ...binding,
        ...(entries.length === 1 && entries[0] ? { definition: entries[0] } : {}),
      })
    }
    return { node, roots, names: roots.map(({ name }) => name) }
  })
  const roots = scopes.flatMap(({ roots }) => roots)
  const rootsByName = new Map<string, JavaScriptRootBinding[]>()
  for (const root of roots) {
    const entries = rootsByName.get(root.name) ?? []
    entries.push(root)
    rootsByName.set(root.name, entries)
  }
  const rootIdentities: ReadonlySet<object> = new Set(roots.map((root) => root.identity))
  const assertComplete = () => {
    if (dynamicScope) throw new ProjectSymbolResolutionError()
  }
  const get = (name: string): Readonly<Binding> => {
    assertComplete()
    const candidates = rootsByName.get(name) ?? []
    if (candidates.length !== 1 || !candidates[0]) throw new ProjectSymbolResolutionError()
    return candidates[0]
  }
  return Object.assign(get, {
    scopes,
    roots,
    assertComplete,
    rootsNamed: (name: string): readonly JavaScriptRootBinding[] => rootsByName.get(name) ?? [],
    rootIdentities,
    identifierBinding: (node: object): object | undefined => {
      const binding = identities.get(node) ?? declarations.get(node)
      return binding ? identity(binding) : undefined
    },
    declarationIdentifier: (node: object) => declarations.has(node),
  })
}
