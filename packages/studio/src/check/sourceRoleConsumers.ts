import { ProjectSymbolResolutionError } from '@sistemazero/core/learning'
import { javaScriptAstChildren } from '../blockly/codeIdeas'
import { type JavaScriptSyntaxNode, javaScriptNode } from './checkScriptScopes'
import type { ProjectRoleDeclaration } from './projectRoleDeclaration'
import type { SourceSignatureContext } from './sourceRoleSignature'

type Node = JavaScriptSyntaxNode
const functionArgument = (value: unknown): value is Node =>
  javaScriptNode(value) && ['ArrowFunctionExpression', 'FunctionExpression'].includes(value.type)

/** Incoming uses distinguish equally initialized roles by callback writes and
 * call headers that read them. Lexical identities exclude shadowing locals.
 * Assigned values and callback bodies are not evidence of a correct solution.
 */
export function sourceRoleConsumerSignatures(
  declaration: ProjectRoleDeclaration,
  context: SourceSignatureContext,
) {
  const index = context.syntax.index(declaration.project)
  index.assertComplete()
  const target = context.syntax.root(declaration.project, declaration.name, declaration.native)
  const program = index.scopes.find((scope) => scope.node.type === 'Program')?.node
  if (!program) throw new ProjectSymbolResolutionError()
  const signatures = new Set<string>()
  let readsTarget = false
  const canonical = (value: unknown, depth: number): unknown | undefined => {
    context.spend(depth)
    if (!javaScriptNode(value)) return undefined
    if (value.type === 'Identifier' && typeof value.name === 'string') {
      context.spend(depth, value.name)
      const identity = index.identifierBinding(value)
      if (!identity) return ['global', value.name]
      if (identity === target.identity) {
        readsTarget = true
        return ['self']
      }
      const role = context.role(index, identity)
      return role === undefined ? undefined : ['role', role]
    }
    if (['StringLiteral', 'NumericLiteral', 'BooleanLiteral', 'NullLiteral'].includes(value.type)) {
      if (typeof value.value === 'string') context.spend(depth, value.value)
      return [value.type, value.value ?? null]
    }
    if (value.type === 'MemberExpression' && value.optional !== true) {
      const owner = canonical(value.object, depth + 1)
      const property = javaScriptNode(value.property)
        ? !value.computed && value.property.type === 'Identifier'
          ? value.property.name
          : value.computed && value.property.type === 'StringLiteral'
            ? value.property.value
            : undefined
        : undefined
      return owner === undefined || typeof property !== 'string'
        ? undefined
        : ['member', owner, property]
    }
    if (
      functionArgument(value) &&
      value.async !== true &&
      value.generator !== true &&
      Array.isArray(value.params) &&
      value.params.every((param) => javaScriptNode(param) && param.type === 'Identifier')
    ) {
      if (javaScriptNode(value.body) && value.body.type === 'BlockStatement')
        return ['callback', value.params.length]
      const body = canonical(value.body, depth + 1)
      return body === undefined ? undefined : ['read', body]
    }
    return undefined
  }
  const callSignature = (call: Node, kind: 'callback-write' | 'call-read' = 'callback-write') => {
    readsTarget = false
    const callee = canonical(call.callee, 0)
    if (callee === undefined || !Array.isArray(call.arguments)) return undefined
    let argumentsToMatch = call.arguments
    const member = call.callee
    // These optional SDK arguments are compiler registration IDs, regenerated
    // after a Blockly round trip (generators/js.ts). Keep the event key/actors,
    // but do not mistake a new handler ID for a different memory's use.
    if (
      javaScriptNode(member) &&
      member.type === 'MemberExpression' &&
      !member.computed &&
      javaScriptNode(member.object) &&
      member.object.type === 'Identifier' &&
      member.object.name === 'SZGame2D' &&
      !index.identifierBinding(member.object) &&
      javaScriptNode(member.property) &&
      member.property.type === 'Identifier'
    ) {
      const slot = new Map<string, number>([
        ['onStart', 1],
        ['onKey', 2],
        ['onOverlap', 3],
        ['gameLoop', 1],
      ]).get(String(member.property.name))
      const token = slot === undefined ? undefined : call.arguments[slot]
      if (
        slot !== undefined &&
        call.arguments.length === slot + 1 &&
        javaScriptNode(token) &&
        token.type === 'StringLiteral'
      )
        argumentsToMatch = call.arguments.slice(0, slot)
    }
    const args = argumentsToMatch.map((argument) => canonical(argument, 0))
    return args.some((argument) => argument === undefined) || (kind === 'call-read' && !readsTarget)
      ? undefined
      : JSON.stringify([kind, callee, args])
  }
  const pending: { value: unknown; depth: number; callbacks: readonly Node[] }[] = [
    { value: program, depth: 0, callbacks: [] },
  ]
  while (pending.length) {
    const entry = pending.pop()
    if (!entry) continue
    context.spend(entry.depth)
    if (Array.isArray(entry.value)) {
      for (const value of entry.value) pending.push({ ...entry, value, depth: entry.depth + 1 })
      continue
    }
    if (!javaScriptNode(entry.value)) continue
    const node = entry.value
    if (
      node.type === 'AssignmentExpression' &&
      javaScriptNode(node.left) &&
      node.left.type === 'Identifier' &&
      index.identifierBinding(node.left) === target.identity
    ) {
      for (const call of entry.callbacks) {
        const signature = callSignature(call)
        if (signature) signatures.add(signature)
      }
    }
    if (node.type === 'CallExpression' && Array.isArray(node.arguments)) {
      const signature = callSignature(node, 'call-read')
      if (signature) signatures.add(signature)
      pending.push({ value: node.callee, depth: entry.depth + 1, callbacks: entry.callbacks })
      for (const argument of node.arguments)
        pending.push({
          value: argument,
          depth: entry.depth + 1,
          callbacks: functionArgument(argument) ? [...entry.callbacks, node] : entry.callbacks,
        })
    } else {
      for (const [, value] of javaScriptAstChildren(node))
        pending.push({ value, depth: entry.depth + 1, callbacks: entry.callbacks })
    }
  }
  return signatures
}
