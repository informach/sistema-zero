import { parse } from '@babel/parser'
import * as t from '@babel/types'
import {
  MULTIPLAYER_LOCAL_BRIDGE_OPERATIONS,
  MULTIPLAYER_OPERATIONS,
} from '@sistemazero/core/multiplayer'
import { lowerBuilder, operationName } from './lower-ir'
import {
  CompilerProblem,
  compilerLimits,
  type EngineCall,
  type LoweredSource,
  reservedKeys,
  type StaticCall,
} from './source-map'

/** Declarações da aventura lidas como dados (MP-35). */
export const CAMPAIGN_DECLARATION_METHODS: ReadonlySet<string> = new Set([
  'defineCampaign',
  'defineCampaignStage',
  'startCampaign',
])
/** Trocas de fase locais: na partida, quem troca a fase é o kernel (a saída da aventura). */
export const CAMPAIGN_NAVIGATION_METHODS: ReadonlySet<string> = new Set([
  'goToStage',
  'nextStage',
  'warpToStage',
  'loadCampaign',
  'restartAtCheckpoint',
  'setCampaignCheckpoint',
])
/**
 * O cenário do Molda (lote D; MP-36 e MP-37): `loadScene` e `sceneStart` dos motores 3D, guardados
 * com o lugar no código. No Jogo 3D e no Jogo 3D Avançado o compilador lê a colisão do cenário do
 * `loadScene` (o primeiro texto da chamada); no Mundo 3D é a recusa da partida.
 */
export const MOLDA_SCENE_METHODS: ReadonlySet<string> = new Set(['loadScene', 'sceneStart'])
const STATIC_INVALID = Symbol('static-invalid')
/** Só literais JSON (como o leitor dos blocos de aventura): nada de constante, conta ou chamada. */
function jsonLiteral(node: t.Node, budget: { nodes: number }, depth = 0): unknown {
  if (--budget.nodes < 0 || depth > compilerLimits.depth) return STATIC_INVALID
  if (t.isStringLiteral(node) || t.isBooleanLiteral(node)) return node.value
  if (t.isNumericLiteral(node)) return Number.isFinite(node.value) ? node.value : STATIC_INVALID
  if (t.isNullLiteral(node)) return null
  if (t.isUnaryExpression(node) && node.operator === '-' && t.isNumericLiteral(node.argument))
    return -node.argument.value
  if (t.isArrayExpression(node)) {
    const out: unknown[] = []
    for (const element of node.elements) {
      if (!element || t.isSpreadElement(element)) return STATIC_INVALID
      const value = jsonLiteral(element, budget, depth + 1)
      if (value === STATIC_INVALID) return STATIC_INVALID
      out.push(value)
    }
    return out
  }
  if (t.isObjectExpression(node)) {
    const out: Record<string, unknown> = {}
    for (const property of node.properties) {
      if (!t.isObjectProperty(property) || property.computed) return STATIC_INVALID
      const key = t.isIdentifier(property.key)
        ? property.key.name
        : t.isStringLiteral(property.key)
          ? property.key.value
          : null
      if (key === null || reservedKeys.has(key) || Object.hasOwn(out, key)) return STATIC_INVALID
      const value = jsonLiteral(property.value, budget, depth + 1)
      if (value === STATIC_INVALID) return STATIC_INVALID
      out[key] = value
    }
    return out
  }
  return STATIC_INVALID
}

function member(node: t.Node): string[] | null {
  if (t.isIdentifier(node)) return [node.name]
  if (t.isMemberExpression(node) && !node.computed && t.isIdentifier(node.property)) {
    const prefix = member(node.object)
    return prefix && [...prefix, node.property.name]
  }
  return null
}
export function lowerJavaScript(source: string, path: string): LoweredSource {
  const location = (node: t.Node) => ({
    path,
    start: node.start ?? 0,
    end: node.end ?? source.length,
  })
  function fail(
    node: t.Node,
    message = 'Use regras estruturadas nos blocos Multiplayer. Seu código foi preservado.',
  ): never {
    throw new CompilerProblem(message, location(node))
  }
  let tree: ReturnType<typeof parse>
  try {
    tree = parse(source, {
      sourceType: 'module',
      errorRecovery: false,
      plugins: ['typescript', 'jsx'],
    })
  } catch (error) {
    const start =
      error && typeof error === 'object' && 'pos' in error && typeof error.pos === 'number'
        ? error.pos
        : 0
    throw new CompilerProblem(
      'Confira a sintaxe JavaScript no trecho indicado. O original foi preservado.',
      {
        path,
        start: Math.max(0, Math.min(source.length, start)),
        end: Math.max(0, Math.min(source.length, start + 1)),
      },
    )
  }
  const calls: StaticCall[] = [],
    sourceMap: LoweredSource['sourceMap'] = [],
    engineCalls: EngineCall[] = []
  const declarations = new Set(
    tree.program.body.filter(t.isExpressionStatement).map((s) => s.expression),
  )
  const constants = new Map<string, t.Expression>(),
    resolving = new Set<string>()
  let expandedNodes = 0
  const usedConstants = new Set<string>(),
    literalNodes = new Set<t.Node>()
  const writes: { root: string; node: t.Node }[] = []
  const reads: { name: string; node: t.Node; parent: t.Node | null }[] = []
  const builderCandidates: t.Node[] = []
  for (const statement of tree.program.body) {
    if (t.isVariableDeclaration(statement) && statement.kind === 'const') {
      for (const d of statement.declarations)
        if (t.isIdentifier(d.id) && d.init && t.isExpression(d.init))
          constants.set(d.id.name, d.init)
    }
  }
  function literal(node: t.Node, depth = 0): unknown {
    literalNodes.add(node)
    if (++expandedNodes > compilerLimits.nodes || depth > compilerLimits.depth) fail(node)
    if (t.isStringLiteral(node) || t.isBooleanLiteral(node) || t.isNumericLiteral(node)) {
      if (t.isNumericLiteral(node) && !Number.isFinite(node.value)) fail(node)
      return node.value
    }
    if (t.isNullLiteral(node)) return null
    if (t.isUnaryExpression(node) && (node.operator === '-' || node.operator === '+')) {
      const value = literal(node.argument, depth + 1)
      if (typeof value !== 'number') fail(node)
      return node.operator === '-' ? -value : value
    }
    if (t.isTSAsExpression(node) || t.isTSSatisfiesExpression(node))
      return literal(node.expression, depth + 1)
    if (t.isIdentifier(node) && constants.has(node.name)) {
      usedConstants.add(node.name)
      if (resolving.has(node.name)) fail(node)
      resolving.add(node.name)
      const value = literal(constants.get(node.name)!, depth + 1)
      resolving.delete(node.name)
      return value
    }
    if (t.isArrayExpression(node))
      return node.elements.map((e) => (e ? literal(e, depth + 1) : fail(node)))
    if (t.isObjectExpression(node)) {
      const result: Record<string, unknown> = {}
      for (const p of node.properties) {
        if (!t.isObjectProperty(p) || p.computed || !t.isExpression(p.value)) fail(p)
        const key = t.isIdentifier(p.key)
          ? p.key.name
          : t.isStringLiteral(p.key)
            ? p.key.value
            : fail(p)
        if (reservedKeys.has(key) || Object.hasOwn(result, key)) fail(p)
        result[key] = literal(p.value, depth + 1)
      }
      return result
    }
    if (t.isCallExpression(node)) {
      const chain = member(node.callee),
        method = chain?.[2],
        normalized = method && operationName(method)
      if (
        chain?.length !== 3 ||
        chain[0] !== 'mp' ||
        chain[1] !== 'rules' ||
        !normalized ||
        node.arguments.length > 1
      )
        fail(node)
      const call: StaticCall = {
        method: normalized,
        rules: true,
        value: null,
        location: location(node),
      }
      sourceMap.push({ ...location(node), blockId: `multiplayer_${normalized}`, rulePath: null })
      return lowerBuilder(
        normalized,
        node.arguments[0] ? literal(node.arguments[0], depth + 1) : {},
        call,
      )
    }
    return fail(node)
  }
  let count = 0
  const stack: { node: t.Node; parent: t.Node | null; depth: number; inRules: boolean }[] = [
    { node: tree, parent: null, depth: 0, inRules: false },
  ]
  while (stack.length) {
    const { node, parent, depth, inRules } = stack.pop()!
    if (++count > compilerLimits.nodes || depth > compilerLimits.depth)
      fail(node, 'O programa excede o limite de análise Multiplayer.')
    if (t.isMemberExpression(node)) {
      const chain = member(node)
      if (
        (chain &&
          ['globalThis', 'window', 'self', 'global'].includes(chain[0] ?? '') &&
          chain[1] === 'mp') ||
        (node.computed &&
          t.isStringLiteral(node.property, { value: 'mp' }) &&
          t.isIdentifier(node.object) &&
          ['globalThis', 'window', 'self', 'global'].includes(node.object.name))
      )
        fail(node, 'Use o namespace mp diretamente para declarar as regras.')
      if (
        chain?.[0] === 'mp' &&
        !(
          (t.isMemberExpression(parent) && parent.object === node) ||
          (t.isCallExpression(parent) && parent.callee === node)
        )
      )
        fail(
          node,
          'Chame a API Multiplayer diretamente, sem guardar o namespace ou seus métodos em outra variável.',
        )
    }
    const propertyName =
      (t.isMemberExpression(parent) && parent.property === node && !parent.computed) ||
      ((t.isObjectMethod(parent) || t.isClassMethod(parent) || t.isClassProperty(parent)) &&
        parent.key === node &&
        !parent.computed) ||
      (t.isPrivateName(parent) && parent.id === node) ||
      (t.isObjectProperty(parent) && parent.key === node && !parent.computed && !parent.shorthand)
    if (t.isIdentifier(node) && constants.has(node.name) && !propertyName)
      reads.push({ name: node.name, node, parent })
    if (
      t.isIdentifier(node) &&
      node.name === 'mp' &&
      !propertyName &&
      !(t.isMemberExpression(parent) && parent.object === node && !parent.computed)
    )
      fail(node, 'O nome mp é reservado ao Multiplayer. Renomeie a variável sem apagar seu código.')
    if (t.isAssignmentExpression(node) || t.isUpdateExpression(node)) {
      const target = t.isAssignmentExpression(node) ? node.left : node.argument
      const root = member(target)?.[0]
      if (root) writes.push({ root, node })
      if (root === 'mp')
        fail(node, 'Uma declaração usada nas regras não pode mudar depois de compilada.')
    }
    let childRules = inRules
    if (t.isCallExpression(node) || t.isOptionalCallExpression(node)) {
      const chain = member(node.callee)
      const sceneMethod = chain?.[chain.length - 1]
      if (sceneMethod && MOLDA_SCENE_METHODS.has(sceneMethod)) {
        const first = node.arguments.find((argument) => t.isStringLiteral(argument))
        engineCalls.push({
          method: sceneMethod,
          value: first && t.isStringLiteral(first) ? first.value : undefined,
          topLevel: declarations.has(node as t.Expression),
          location: location(node),
        })
      }
      const engineMethod = chain?.length === 2 && chain[0] === 'SZGameKit' ? chain[1]! : null
      if (
        engineMethod &&
        (CAMPAIGN_DECLARATION_METHODS.has(engineMethod) ||
          CAMPAIGN_NAVIGATION_METHODS.has(engineMethod))
      ) {
        const topLevel = declarations.has(node as t.Expression) && t.isCallExpression(node)
        let value: unknown
        if (topLevel && CAMPAIGN_DECLARATION_METHODS.has(engineMethod)) {
          const args = node.arguments
          const read =
            args.length === 0
              ? null
              : args.length === 1 && t.isExpression(args[0])
                ? jsonLiteral(args[0], { nodes: compilerLimits.nodes })
                : STATIC_INVALID
          value = read === STATIC_INVALID ? undefined : read
        }
        engineCalls.push({ method: engineMethod, value, topLevel, location: location(node) })
      }
      if (chain?.[0] === 'mp') {
        const rules = chain[1] === 'rules',
          name = chain[rules ? 2 : 1]
        if (chain.length !== (rules ? 3 : 2) || !name || t.isOptionalCallExpression(node))
          fail(node)
        const normalized = operationName(name)
        const method = normalized ?? name
        if (rules) {
          childRules = true
          if (!inRules) {
            if (
              normalized &&
              ['expression', 'effect'].includes(MULTIPLAYER_OPERATIONS[normalized])
            ) {
              builderCandidates.push(node)
            } else {
              if (!declarations.has(node as t.Expression))
                fail(
                  node,
                  'Declare as regras no nível principal do arquivo, fora de funções e condições.',
                )
              if (
                ![
                  'configure',
                  'action',
                  'define_shared',
                  'define_objective',
                  'define_action_rule',
                ].includes(method)
              )
                fail(node)
              if (node.arguments.length !== 1) fail(node)
              const value = literal(node.arguments[0]!)
              calls.push({ method, rules: true, value, location: location(node) })
            }
          }
        } else {
          if (!normalized) fail(node)
          const kind = MULTIPLAYER_OPERATIONS[normalized]
          if (
            kind === 'declaration' ||
            (kind === 'effect' && !MULTIPLAYER_LOCAL_BRIDGE_OPERATIONS.includes(normalized))
          )
            fail(node, 'Esta mudança compartilhada precisa estar dentro de uma regra do servidor.')
          sourceMap.push({
            ...location(node),
            blockId: `multiplayer_${normalized}`,
            rulePath: null,
          })
        }
      } else if (
        t.isMemberExpression(node.callee) &&
        node.callee.computed &&
        member(node.callee.object)?.[0] === 'mp'
      )
        fail(node)
    }
    const raw = node as unknown as Record<string, unknown>
    const children: t.Node[] = []
    for (const key of t.VISITOR_KEYS[node.type] ?? []) {
      const value = raw[key]
      if (Array.isArray(value))
        for (const child of value) {
          if (child) children.push(child as t.Node)
        }
      else if (value && typeof value === 'object') children.push(value as t.Node)
    }
    for (let i = children.length - 1; i >= 0; i--)
      stack.push({ node: children[i]!, parent: node, depth: depth + 1, inRules: childRules })
  }
  for (const candidate of builderCandidates)
    if (!literalNodes.has(candidate))
      fail(candidate, 'Use este builder em uma declaração de regra estática.')
  for (const write of writes)
    if (usedConstants.has(write.root))
      fail(write.node, 'Uma declaração usada nas regras não pode mudar depois de compilada.')
  for (const read of reads)
    if (
      usedConstants.has(read.name) &&
      !literalNodes.has(read.node) &&
      !(t.isVariableDeclarator(read.parent) && read.parent.id === read.node)
    )
      fail(
        read.node,
        'Uma constante usada nas regras não pode escapar para código local. Use uma cópia separada para a apresentação.',
      )
  return { calls, sourceMap, engineCalls }
}
