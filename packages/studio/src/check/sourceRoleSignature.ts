import { ProjectStructureAnalysisLimitError } from '@sistemazero/core/learning'
import { javaScriptAstChildren } from '../blockly/codeIdeas'
import { type JavaScriptSyntaxNode, javaScriptNode } from './checkScriptScopes'
import type { ProjectRoleDeclaration } from './projectRoleDeclaration'
import type { createProjectSymbolSyntax, ProjectJavaScriptIndex } from './projectSymbolSyntax'

export interface SourceSignatureContext {
  syntax: ReturnType<typeof createProjectSymbolSyntax>
  role(index: ProjectJavaScriptIndex, identity: object): number | undefined
  spend(depth: number, text?: string): void
}

const callable = (node: unknown) =>
  javaScriptNode(node) &&
  ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)
const definition = (declaration: ProjectRoleDeclaration, context: SourceSignatureContext) =>
  context.syntax.root(declaration.project, declaration.name, declaration.native)

/** A coarse candidate category is not a verdict. Behavior still checks the actual value. */
export function sourceRoleCategory(
  declaration: ProjectRoleDeclaration,
  context: SourceSignatureContext,
) {
  const root = definition(declaration, context)
  if (root.functions) return 'function'
  if (root.classes) return 'class'
  const node = root.definition?.node
  const initial = node?.type === 'VariableDeclarator' ? node.init : undefined
  if (!javaScriptNode(initial)) return 'unknown'
  switch (initial.type) {
    case 'ObjectExpression':
      return 'object'
    case 'ArrayExpression':
      return 'array'
    case 'NumericLiteral':
      return 'number'
    case 'StringLiteral':
    case 'TemplateLiteral':
      return 'string'
    case 'BooleanLiteral':
      return 'boolean'
    case 'NullLiteral':
      return 'null'
    default:
      return 'expression'
  }
}

/** Normalize syntax by lexical identity, never replacing source strings. Public
 * properties, module names and literal values retain their authored contracts. */
export function sourceRoleSignature(
  declaration: ProjectRoleDeclaration,
  context: SourceSignatureContext,
): string | undefined {
  context.spend(0)
  const index = context.syntax.index(declaration.project)
  const root = definition(declaration, context)
  const node = root.definition?.node
  if (!node) return undefined
  const locals = new Set<object>()
  const pending: { value: unknown; depth: number }[] = [{ value: node, depth: 0 }]
  while (pending.length) {
    const entry = pending.pop()
    if (!entry) continue
    context.spend(entry.depth)
    if (Array.isArray(entry.value)) {
      for (const value of entry.value) pending.push({ value, depth: entry.depth + 1 })
      continue
    }
    if (!javaScriptNode(entry.value)) continue
    if (index.declarationIdentifier(entry.value)) {
      const identity = index.identifierBinding(entry.value)
      if (identity && identity !== root.identity && !index.rootIdentities.has(identity))
        locals.add(identity)
    }
    for (const [, value] of javaScriptAstChildren(entry.value))
      pending.push({ value, depth: entry.depth + 1 })
  }
  const localIds = new Map<object, number>()
  let supported = true
  const literalIdentifier = (parent: JavaScriptSyntaxNode | undefined, key: string | undefined) =>
    parent &&
    ((key === 'key' &&
      !parent.computed &&
      [
        'ObjectProperty',
        'ObjectMethod',
        'ClassMethod',
        'ClassPrivateMethod',
        'ClassProperty',
        'ClassPrivateProperty',
      ].includes(parent.type)) ||
      (key === 'property' &&
        !parent.computed &&
        ['MemberExpression', 'OptionalMemberExpression'].includes(parent.type)) ||
      (key === 'label' &&
        ['LabeledStatement', 'BreakStatement', 'ContinueStatement'].includes(parent.type)) ||
      parent.type === 'MetaProperty' ||
      parent.type === 'PrivateName' ||
      (key === 'imported' && parent.type === 'ImportSpecifier') ||
      (key === 'exported' && parent.type === 'ExportSpecifier'))
  const canonical = (
    value: unknown,
    depth: number,
    parent?: JavaScriptSyntaxNode,
    field?: string,
    pattern = false,
  ): unknown => {
    context.spend(depth, typeof value === 'string' ? value : undefined)
    if (Array.isArray(value))
      return value.map((item) => canonical(item, depth + 1, parent, field, pattern))
    if (!javaScriptNode(value)) return value === undefined ? ['undefined'] : value
    if (
      value.type === 'Identifier' &&
      typeof value.name === 'string' &&
      !literalIdentifier(parent, field)
    ) {
      const identity = index.identifierBinding(value)
      if (identity === root.identity) return ['self']
      if (identity) {
        if (pattern && index.declarationIdentifier(value)) return ['other-pattern-binding']
        const role = context.role(index, identity)
        if (role !== undefined) return ['role', role]
        if (locals.has(identity)) {
          let local = localIds.get(identity)
          if (local === undefined) {
            local = localIds.size
            localIds.set(identity, local)
          }
          return ['local', local]
        }
        supported = false
      }
      return ['identifier', value.name]
    }
    const children = new Map(javaScriptAstChildren(value))
    return Object.entries(value)
      .filter(
        ([key]) =>
          ![
            'start',
            'end',
            'loc',
            'extra',
            'comments',
            'leadingComments',
            'trailingComments',
            'innerComments',
            'errors',
            'tokens',
            'shorthand',
          ].includes(key),
      )
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, child]) => [
        key,
        canonical(child, depth + 1, value, key, pattern && (children.has(key) || key === 'name')),
      ])
  }
  let shape: unknown
  const initial = node.type === 'VariableDeclarator' ? node.init : node
  if (callable(initial) && javaScriptNode(initial)) {
    const body = initial.body
    const returned =
      javaScriptNode(body) &&
      body.type === 'BlockStatement' &&
      Array.isArray(body.body) &&
      body.body.length === 1 &&
      javaScriptNode(body.body[0]) &&
      body.body[0].type === 'ReturnStatement'
        ? body.body[0].argument
        : undefined
    shape = [
      'function',
      Boolean(initial.async),
      Boolean(initial.generator),
      canonical(initial.params, 1),
      returned !== undefined
        ? ['return', canonical(returned, 1)]
        : javaScriptNode(body) && body.type !== 'BlockStatement'
          ? ['return', canonical(body, 1)]
          : canonical(body, 1),
    ]
  } else if (node.type === 'VariableDeclarator') {
    shape = ['variable', canonical(node.id, 1, node, 'id', true), canonical(node.init, 1)]
  } else if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') {
    shape = ['class', canonical(node.superClass, 1), canonical(node.body, 1)]
  } else return undefined
  if (!supported) return undefined
  const result = JSON.stringify(shape)
  if (result.length > 2_000_000) throw new ProjectStructureAnalysisLimitError()
  return result
}
