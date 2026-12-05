type Ast = { type: string; [key: string]: unknown }
type Scope = {
  parent: Scope | null
  variableScope: Scope | null
  bound: boolean
  shadowed?: boolean
}
const functions = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'ObjectMethod',
  'ClassMethod',
  'ClassPrivateMethod',
])
const lexical = new Set([
  'BlockStatement',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'CatchClause',
  'SwitchStatement',
  'ClassDeclaration',
  'ClassExpression',
  'StaticBlock',
  'WithStatement',
])
function ast(value: unknown): value is Ast {
  return (
    value !== null && typeof value === 'object' && 'type' in value && typeof value.type === 'string'
  )
}
function bindsNamespace(pattern: unknown): boolean {
  const pending = [pattern]
  while (pending.length) {
    const value = pending.pop()
    if (!ast(value)) continue
    if (value.type === 'Identifier' && value.name === 'mp') return true
    if (value.type === 'ObjectPattern')
      pending.push(...(Array.isArray(value.properties) ? value.properties : []))
    else if (value.type === 'ArrayPattern')
      pending.push(...(Array.isArray(value.elements) ? value.elements : []))
    else if (value.type === 'ObjectProperty') pending.push(value.value)
    else if (value.type === 'RestElement') pending.push(value.argument)
    else if (value.type === 'AssignmentPattern') pending.push(value.left)
  }
  return false
}
function scope(parent: Scope | null, boundary: boolean): Scope {
  return {
    parent,
    variableScope: boundary ? null : (parent?.variableScope ?? parent),
    bound: false,
  }
}

/** Lexical ownership of the reserved API name, without evaluating student code. Bindings are
 * collected before any query, so hoisting and temporal dead zones cannot invent global API calls.
 * Property names do not bind identifiers. A child scope never shadows an unrelated outer call. */
export function multiplayerNamespaceScopes(body: readonly unknown[]) {
  const root = scope(null, true),
    owners = new WeakMap<object, Scope>()
  const pending = body.map((node) => ({ node, owner: root }))
  while (pending.length) {
    const next = pending.pop()
    if (!next || !ast(next.node)) continue
    const node = next.node,
      parent = next.owner
    if (
      (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') &&
      bindsNamespace(node.id)
    )
      parent.bound = true
    let owner = parent
    if (functions.has(node.type) || lexical.has(node.type)) {
      owner = scope(parent, functions.has(node.type) || node.type === 'StaticBlock')
      if (functions.has(node.type)) {
        if (
          bindsNamespace(node.id) ||
          (Array.isArray(node.params) && node.params.some(bindsNamespace))
        )
          owner.bound = true
      } else if (node.type === 'CatchClause') owner.bound = bindsNamespace(node.param)
      else if (node.type === 'ClassExpression') owner.bound = bindsNamespace(node.id)
      else if (node.type === 'WithStatement') owner.bound = true
    }
    owners.set(node, owner)
    if (node.type === 'VariableDeclaration') {
      for (const declaration of Array.isArray(node.declarations) ? node.declarations : []) {
        if (ast(declaration) && bindsNamespace(declaration.id))
          (node.kind === 'var' ? (owner.variableScope ?? owner) : owner).bound = true
      }
    }
    if (node.type === 'ImportDeclaration') {
      for (const specifier of Array.isArray(node.specifiers) ? node.specifiers : []) {
        if (ast(specifier) && bindsNamespace(specifier.local)) owner.bound = true
      }
    }
    // Babel parse results are plain trees. Inspect child nodes directly instead of importing
    // the CommonJS types package (which pulls all AST builders into every editor mode).
    // Non-node metadata such as positions, comments and source locations cannot bind mp.
    for (const [key, value] of Object.entries(node)) {
      const outside =
        (node.type === 'SwitchStatement' && key === 'discriminant') ||
        (node.type === 'WithStatement' && key === 'object') ||
        (functions.has(node.type) && key === 'key')
      const childOwner = outside ? parent : owner
      for (const child of Array.isArray(value) ? value : [value])
        if (ast(child)) pending.push({ node: child, owner: childOwner })
    }
  }
  return (node: unknown): boolean => {
    if (!ast(node)) return false
    const owner = owners.get(node)
    if (!owner) return false
    const ancestors: Scope[] = []
    let cursor: Scope | null = owner
    while (cursor && cursor.shadowed === undefined) {
      ancestors.push(cursor)
      cursor = cursor.parent
    }
    let shadowed = cursor?.shadowed ?? false
    for (let index = ancestors.length - 1; index >= 0; index--) {
      const current = ancestors[index]
      if (!current) continue
      shadowed ||= current.bound
      current.shadowed = shadowed
    }
    return !owner.shadowed
  }
}
