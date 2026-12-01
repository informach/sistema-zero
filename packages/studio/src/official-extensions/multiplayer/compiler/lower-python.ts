import {
  MULTIPLAYER_LOCAL_BRIDGE_OPERATIONS,
  MULTIPLAYER_OPERATIONS,
} from '@sistemazero/core/multiplayer'
import { pythonFloatFromHex } from '../../../python/blocks/float'
import { pythonBindingResolver } from '../../../python/blocks/scope'
import type { PythonNode, PythonValue } from '../../../python/language/types'
import { lowerBuilder, operationName } from './lower-ir'
import {
  CompilerProblem,
  compilerLimits,
  type LoweredSource,
  record,
  reservedKeys,
  type StaticCall,
} from './source-map'

const node = (v: PythonValue | undefined): PythonNode | null =>
  v && !Array.isArray(v) && typeof v === 'object' && 'kind' in v ? v : null
function member(value: PythonValue | undefined): string[] | null {
  const n = node(value)
  if (n?.kind === 'Name' && typeof n.fields.id === 'string') return [n.fields.id]
  if (n?.kind === 'Attribute' && typeof n.fields.attr === 'string') {
    const prefix = member(n.fields.value)
    return prefix && [...prefix, n.fields.attr]
  }
  return null
}
export function lowerPython(tree: PythonNode, path: string, sourceLength: number): LoweredSource {
  const location = (n: PythonNode) => ({
    path,
    start: n.range?.start ?? 0,
    end: n.range?.end ?? sourceLength,
  })
  function fail(
    n: PythonNode,
    message = 'Use parâmetros estruturados nas regras Multiplayer. Seu código foi preservado.',
  ): never {
    throw new CompilerProblem(message, location(n))
  }
  const calls: StaticCall[] = [],
    sourceMap: LoweredSource['sourceMap'] = []
  const constants = new Map<string, PythonNode>(),
    resolving = new Set<string>()
  let expandedNodes = 0
  const duplicates = new Set<string>(),
    usedConstants = new Set<string>()
  const writes: { root: string; n: PythonNode }[] = []
  const literalNodes = new Set<PythonNode>(),
    reads: PythonNode[] = []
  const builderCandidates: PythonNode[] = []
  const body = tree.fields.body
  if (!Array.isArray(body)) fail(tree)
  for (const raw of body) {
    const s = node(raw)
    if (s?.kind === 'Assign' && Array.isArray(s.fields.targets) && s.fields.targets.length === 1) {
      const target = node(s.fields.targets[0]),
        value = node(s.fields.value)
      if (target?.kind === 'Name' && typeof target.fields.id === 'string' && value) {
        if (constants.has(target.fields.id)) duplicates.add(target.fields.id)
        constants.set(target.fields.id, value)
      }
    }
  }
  function argument(call: PythonNode, depth: number): unknown {
    const args = call.fields.args,
      keywords = call.fields.keywords
    if (
      !Array.isArray(args) ||
      !Array.isArray(keywords) ||
      args.length > 1 ||
      (args.length && keywords.length)
    )
      fail(call)
    if (args.length === 1) return literal(node(args[0]) ?? fail(call), depth + 1)
    const out: Record<string, unknown> = {}
    for (const raw of keywords) {
      const key = node(raw),
        name = key?.fields.arg
      if (!key || typeof name !== 'string' || reservedKeys.has(name) || Object.hasOwn(out, name))
        fail(call)
      out[name] = literal(node(key.fields.value) ?? fail(call), depth + 1)
    }
    return out
  }
  function literal(n: PythonNode, depth = 0): unknown {
    literalNodes.add(n)
    if (++expandedNodes > compilerLimits.nodes || depth > compilerLimits.depth) fail(n)
    if (n.kind === 'Constant') {
      const v = n.fields.value
      if (v === null || typeof v === 'boolean' || typeof v === 'string') return v
      if (
        record(v) &&
        (v.literal === 'int' || v.literal === 'float') &&
        typeof v.value === 'string'
      ) {
        const number =
          v.literal === 'float'
            ? v.value === '0x0.0p+0'
              ? 0
              : pythonFloatFromHex(v.value)
            : Number(v.value)
        if (!Number.isFinite(number) || (v.literal === 'int' && !Number.isSafeInteger(number)))
          fail(n)
        return number
      }
      return fail(n)
    }
    if (n.kind === 'UnaryOp') {
      const op = node(n.fields.op)?.kind,
        value = literal(node(n.fields.operand) ?? fail(n), depth + 1)
      if (typeof value !== 'number' || (op !== 'USub' && op !== 'UAdd')) fail(n)
      return op === 'USub' ? -value : value
    }
    if (n.kind === 'Name' && typeof n.fields.id === 'string' && constants.has(n.fields.id)) {
      const name = n.fields.id
      usedConstants.add(name)
      if (duplicates.has(name)) fail(n, 'Uma declaração usada nas regras não pode ser redefinida.')
      if (resolving.has(name)) fail(n)
      resolving.add(name)
      const value = literal(constants.get(name)!, depth + 1)
      resolving.delete(name)
      return value
    }
    if ((n.kind === 'List' || n.kind === 'Tuple') && Array.isArray(n.fields.elts))
      return n.fields.elts.map((v) => literal(node(v) ?? fail(n), depth + 1))
    if (n.kind === 'Dict' && Array.isArray(n.fields.keys) && Array.isArray(n.fields.values)) {
      const out: Record<string, unknown> = {}
      for (let i = 0; i < n.fields.keys.length; i++) {
        const key = literal(node(n.fields.keys[i]) ?? fail(n), depth + 1)
        if (typeof key !== 'string' || reservedKeys.has(key) || Object.hasOwn(out, key)) fail(n)
        out[key] = literal(node(n.fields.values[i]) ?? fail(n), depth + 1)
      }
      return out
    }
    if (n.kind === 'Call') {
      const chain = member(n.fields.func),
        normalized = chain?.[2] && operationName(chain[2])
      if (chain?.length !== 3 || chain[0] !== 'sz' || chain[1] !== 'rules' || !normalized) fail(n)
      const call: StaticCall = {
        method: normalized,
        rules: true,
        value: null,
        location: location(n),
      }
      sourceMap.push({ ...location(n), blockId: `multiplayer_${normalized}`, rulePath: null })
      return lowerBuilder(normalized, argument(n, depth + 1), call)
    }
    return fail(n)
  }
  // Resolve imported identities in their lexical scope. A method of the child's object
  // called import_module is not importlib; an imported function can have another local name.
  let bindings: ReturnType<typeof pythonBindingResolver> | undefined
  const resolver = () =>
    (bindings ??= pythonBindingResolver(tree, new Set(['builtins', 'importlib'])))
  const isModule = (value: PythonValue | undefined, module: string): boolean => {
    const receiver = node(value)
    if (receiver?.kind !== 'Name' || typeof receiver.fields.id !== 'string') return false
    const reference = resolver().declaredReference(receiver)
    return (
      (reference?.kind === 'import' && reference.module === module && !reference.member) ||
      (reference?.kind === 'unbound' &&
        (receiver.fields.id === module ||
          (module === 'builtins' && receiver.fields.id === '__builtins__')))
    )
  }
  const isLibraryFunction = (
    value: PythonValue | undefined,
    module: string,
    exported: string,
    builtin = false,
  ): boolean => {
    const callee = node(value),
      chain = member(value)
    if (!callee || !chain) return false
    if (chain.length === 1) {
      const reference = resolver().declaredReference(callee)
      return (
        (builtin && chain[0] === exported && reference?.kind === 'unbound') ||
        (reference?.kind === 'import' &&
          reference.module === module &&
          reference.member === exported)
      )
    }
    return chain.length === 2 && chain[1] === exported && isModule(callee.fields.value, module)
  }
  let count = 0
  const stack: { n: PythonNode; parent: PythonNode | null; depth: number; rules: boolean }[] = [
    { n: tree, parent: null, depth: 0, rules: false },
  ]
  while (stack.length) {
    const { n, parent, depth, rules } = stack.pop()!
    if (
      n.kind === 'Attribute' &&
      member(n)?.[0] === 'sz' &&
      !(
        (parent?.kind === 'Attribute' && parent.fields.value === n) ||
        (parent?.kind === 'Call' && parent.fields.func === n)
      )
    )
      fail(
        n,
        'Chame a API Multiplayer diretamente, sem guardar o namespace ou seus métodos em outra variável.',
      )
    if (
      n.kind === 'Subscript' &&
      node(n.fields.slice)?.fields.value === 'sz' &&
      ['globals', 'locals', 'vars'].includes(member(node(n.fields.value)?.fields.func)?.[0] ?? '')
    )
      fail(n, 'Use o namespace sz diretamente para declarar as regras.')
    if (n.kind === 'Name' && node(n.fields.ctx)?.kind === 'Load') reads.push(n)
    if (n.kind === 'AugAssign') {
      const root = member(n.fields.target)?.[0]
      if (root) writes.push({ root, n })
    }
    if (++count > compilerLimits.nodes || depth > compilerLimits.depth) fail(n)
    if (
      n.kind === 'Name' &&
      n.fields.id === 'sz' &&
      !(
        parent?.kind === 'Attribute' &&
        parent.fields.value === n &&
        node(n.fields.ctx)?.kind === 'Load'
      )
    )
      fail(n, 'O nome sz é reservado ao Multiplayer. Renomeie a variável sem apagar seu código.')
    if (n.kind === 'arg' && n.fields.arg === 'sz') fail(n)
    // `sz` é fornecido pelo complemento, nunca importado: `import sz as x`, `import sz.rules`
    // e `from sz import rules` criariam um apelido, e as regras escritas por ele sumiriam.
    // `from .sz import x` é um módulo do próprio aluno, não o namespace.
    const level = n.fields.level as { literal?: string; value?: string } | null | undefined
    const absolute = !level || (level.literal === 'int' && level.value === '0')
    const imported =
      n.kind === 'ImportFrom' && absolute
        ? n.fields.module
        : n.kind === 'alias' && parent?.kind === 'Import'
          ? n.fields.name
          : undefined
    const namespaceName = (value: unknown) =>
      typeof value === 'string' && (value === 'sz' || value.startsWith('sz.'))
    if (namespaceName(imported))
      fail(n, 'Use o namespace sz diretamente, sem importar nem dar outro nome a ele.')
    // `from builtins import sz as r` é o mesmo apelido por outro caminho.
    if (
      n.kind === 'ImportFrom' &&
      absolute &&
      n.fields.module === 'builtins' &&
      Array.isArray(n.fields.names) &&
      n.fields.names.some((item) => namespaceName(node(item)?.fields.name))
    )
      fail(n, 'Use o namespace sz diretamente, sem importar nem dar outro nome a ele.')
    // Os mesmos apelidos por caminhos dinâmicos: `__import__('sz')`, `importlib.import_module`,
    // `getattr(builtins, 'sz')` e `builtins.sz` (inclusive com `builtins` apelidado) também
    // esconderiam as regras.
    if (n.kind === 'Call') {
      const args = Array.isArray(n.fields.args) ? n.fields.args.map(node) : []
      const literalAt = (index: number) =>
        args[index]?.kind === 'Constant' ? args[index]?.fields.value : undefined
      if (
        (namespaceName(literalAt(0)) &&
          (isLibraryFunction(n.fields.func, 'builtins', '__import__', true) ||
            isLibraryFunction(n.fields.func, 'importlib', 'import_module'))) ||
        (literalAt(1) === 'sz' &&
          isLibraryFunction(n.fields.func, 'builtins', 'getattr', true) &&
          isModule(args[0] ?? undefined, 'builtins'))
      )
        fail(n, 'Use o namespace sz diretamente, sem importar nem dar outro nome a ele.')
    }
    if (n.kind === 'Attribute' && n.fields.attr === 'sz' && isModule(n.fields.value, 'builtins'))
      fail(n, 'Use o namespace sz diretamente, sem importar nem dar outro nome a ele.')
    if (
      (['FunctionDef', 'AsyncFunctionDef', 'ClassDef'].includes(n.kind) &&
        n.fields.name === 'sz') ||
      (n.kind === 'alias' &&
        (n.fields.asname === 'sz' || (!n.fields.asname && n.fields.name === 'sz'))) ||
      (['Global', 'Nonlocal'].includes(n.kind) &&
        Array.isArray(n.fields.names) &&
        n.fields.names.includes('sz'))
    )
      fail(n)
    if ((n.kind === 'Attribute' || n.kind === 'Subscript') && node(n.fields.ctx)?.kind !== 'Load') {
      const root = member(n.kind === 'Attribute' ? n : n.fields.value)?.[0]
      if (root === 'sz') fail(n)
      if (root) writes.push({ root, n })
    }
    let childRules = rules
    if (n.kind === 'Call') {
      const chain = member(n.fields.func)
      if (chain?.[0] === 'sz') {
        const isRule = chain[1] === 'rules',
          name = chain[isRule ? 2 : 1]
        if (chain.length !== (isRule ? 3 : 2) || !name) fail(n)
        const normalized = operationName(name),
          method = normalized ?? name
        if (isRule) {
          childRules = true
          if (!rules) {
            if (
              normalized &&
              ['expression', 'effect'].includes(MULTIPLAYER_OPERATIONS[normalized])
            ) {
              builderCandidates.push(n)
            } else {
              if (parent?.kind !== 'Expr' || !Array.isArray(body) || !body.includes(parent))
                fail(n, 'Declare as regras no nível principal do arquivo.')
              if (
                ![
                  'configure',
                  'action',
                  'define_shared',
                  'define_objective',
                  'define_action_rule',
                ].includes(method)
              )
                fail(n)
              calls.push({ method, rules: true, value: argument(n, 0), location: location(n) })
            }
          }
        } else {
          if (!normalized) fail(n)
          const kind = MULTIPLAYER_OPERATIONS[normalized]
          if (
            kind === 'declaration' ||
            (kind === 'effect' && !MULTIPLAYER_LOCAL_BRIDGE_OPERATIONS.includes(normalized))
          )
            fail(n, 'Esta mudança compartilhada precisa estar dentro de uma regra do servidor.')
          sourceMap.push({ ...location(n), blockId: `multiplayer_${normalized}`, rulePath: null })
        }
      }
    }
    const children: PythonNode[] = []
    for (const v of Object.values(n.fields)) {
      if (Array.isArray(v)) {
        for (const child of v) {
          const item = node(child)
          if (item) children.push(item)
        }
      } else {
        const item = node(v)
        if (item) children.push(item)
      }
    }
    for (let i = children.length - 1; i >= 0; i--)
      stack.push({ n: children[i]!, parent: n, depth: depth + 1, rules: childRules })
  }
  for (const candidate of builderCandidates)
    if (!literalNodes.has(candidate))
      fail(candidate, 'Use este builder em uma declaração de regra estática.')
  for (const write of writes)
    if (usedConstants.has(write.root))
      fail(write.n, 'Uma declaração usada nas regras não pode mudar depois de compilada.')
  for (const read of reads)
    if (
      typeof read.fields.id === 'string' &&
      usedConstants.has(read.fields.id) &&
      !literalNodes.has(read)
    )
      fail(
        read,
        'Uma constante usada nas regras não pode escapar para código local. Use uma cópia separada para a apresentação.',
      )
  return { calls, sourceMap }
}
