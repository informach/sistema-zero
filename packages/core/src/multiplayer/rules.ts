import { canonicalJson } from '../creations/content-fingerprint'
import { actionValuesWidth } from './action-values'
import { multiplayerErrorView } from './errors'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import { decodePackedMillimetres } from './packed-heightfield'
import { decodePackedTrimesh } from './packed-trimesh'
import type {
  ActionDefinition,
  EntityDefinition,
  EntityTarget,
  RuleEffect,
  RuleExpression,
  RulesArtifact,
  RuleValueType,
  SharedFieldDefinition,
  SharedValue,
} from './rule-bindings.generated'
import { parseRulesArtifactShape } from './rule-bindings.generated'
import { estimateRuleCost } from './rule-budget'
import { dominantMultiplayerMode } from './schemas'
import type { ParseResult } from './types'

/** Maior meia largura (ou meia altura) da caixa de um corpo de peças, em células (`tiles2d.rs`). */
export const TILE_BODY_MAX_HALF_EXTENT = 8

/**
 * As zonas das peças da campanha para o corpo de peças (MP-35, 27/12/2026): a plataforma de passar
 * por baixo, a água, a escada e a zona simples (os espinhos), que o corpo encosta pela célula do
 * centro. Paradas, sensoras, do mundo e de caixas sem giro (a régua de `Program::validate`).
 */
export const TILE_ZONE_CONTROLLERS: ReadonlySet<string> = new Set([
  'tile-one-way',
  'tile-water',
  'tile-ladder',
  'tile-zone',
])

/**
 * Os inimigos da campanha (MP-35, parte 2, 28/12/2026): o terrestre, o com espinhos e o casco andam
 * no chão; o voador e o guardião seguem o seno do relógio da fase (`tiles2d.rs`). 2D, cinemáticos,
 * sensores, do mundo, uma caixa no centro sem giro e com os campos públicos do tipo (o estado deles,
 * que o kernel lê e escreve a cada tick). A mesma régua do `Program::validate` do kernel.
 */
export const TILE_ACTOR_FIELDS: Readonly<
  Record<string, readonly (readonly [string, 'number' | 'boolean'])[]>
> = Object.freeze({
  'tile-walker': [
    ['velocidade', 'number'],
    ['direcao', 'number'],
    ['no-chao', 'boolean'],
  ],
  'tile-spiky': [
    ['velocidade', 'number'],
    ['direcao', 'number'],
    ['no-chao', 'boolean'],
  ],
  'tile-shell': [
    ['velocidade', 'number'],
    ['direcao', 'number'],
    ['no-chao', 'boolean'],
    ['casco', 'number'],
    ['graca', 'number'],
  ],
  'tile-flyer': [
    ['velocidade', 'number'],
    ['alcance', 'number'],
    ['origem-x', 'number'],
    ['origem-y', 'number'],
  ],
  'tile-boss': [
    ['velocidade', 'number'],
    ['alcance', 'number'],
    ['origem-x', 'number'],
    ['origem-y', 'number'],
    ['vida', 'number'],
    ['vida-inicial', 'number'],
  ],
})
export const TILE_ACTOR_CONTROLLERS: ReadonlySet<string> = new Set(Object.keys(TILE_ACTOR_FIELDS))
/**
 * Onde há inimigos, o corpo de peças tem o ponto de retorno (o dano volta para ele) e, se tiver a
 * forma (0 pequeno, 1 forte, 2 invencível), tem o tick do pisca junto.
 */
export const TILE_HERO_HARM_FIELDS = Object.freeze({
  returnX: 'retorno-x',
  returnY: 'retorno-y',
  form: 'forma',
  shield: 'protegido-ate',
} as const)

class InvalidRule extends Error {
  constructor(readonly path: string) {
    super('Regra inválida.')
  }
}
function requireRule(condition: unknown, path: string): asserts condition {
  if (!condition) throw new InvalidRule(path)
}
function unique<T>(values: readonly T[], key: (item: T) => string | number, path: string): void {
  requireRule(new Set(values.map(key)).size === values.length, path)
}
function byId<T extends { readonly id: string }>(
  values: readonly T[],
  path: string,
): Map<string, T> {
  unique(values, (item) => item.id, path)
  return new Map(values.map((item) => [item.id, item]))
}
type Info = {
  type: RuleValueType
  labels: ReadonlySet<string>
  constant?: SharedValue
  player?: string
}
type Target = { definition: EntityDefinition; owner: string | null; labels: ReadonlySet<string> }
type Iterator = { kind: 'players' } | { kind: 'entities'; definition: EntityDefinition }
type Context = {
  action: ActionDefinition | null
  iterators: ReadonlyMap<string, Iterator>
  controls: ReadonlySet<string>
}
const numberType: RuleValueType = {
  kind: 'number',
  minimum: -limits.maxNumericMagnitude,
  maximum: limits.maxNumericMagnitude,
}
const booleanType: RuleValueType = { kind: 'boolean' }
const playerType: RuleValueType = { kind: 'player-ref' }
const labelsOf = (...sets: readonly ReadonlySet<string>[]): ReadonlySet<string> =>
  new Set(sets.flatMap((set) => [...set]))
const plain = (type: RuleValueType): Info => ({ type, labels: new Set() })

/** Análise semântica pura. As verificações de execução e de projeção são repetidas no kernel. */
function inspect(rules: RulesArtifact): void {
  const definitions = byId(rules.entities, '$.entities'),
    globals = byId(rules.globals, '$.globals')
  const phases = byId(rules.phases, '$.phases'),
    teams = byId(rules.teams, '$.teams')
  const objectives = byId(rules.objectives, '$.objectives'),
    assets = byId(rules.assets, '$.assets')
  byId(rules.actions, '$.actions')
  unique(rules.initialState.entities, (e) => e.entityId, '$.initialState.entities')
  const instances = new Map(rules.initialState.entities.map((e) => [e.entityId, e]))
  unique(rules.enabledModes, (m) => m, '$.enabledModes')
  requireRule(dominantMultiplayerMode(rules.enabledModes) === rules.mode, '$.mode')
  requireRule(phases.has(rules.initialPhaseId), '$.initialPhaseId')
  requireRule(
    rules.enabledModes.every((m) => rules.phases.some((p) => p.mode === m)),
    '$.enabledModes',
  )
  const root: Context = { action: null, iterators: new Map(), controls: new Set() }
  const isInput = (context: Context) => context.action?.trigger === 'input'
  const hasActor = (context: Context) =>
    ['input', 'player-joined', 'player-left'].includes(context.action?.trigger ?? '')
  function turnOnly(context: Context, path: string) {
    const active = context.action?.phaseIds.length
      ? context.action.phaseIds.map((id) => phases.get(id))
      : rules.phases
    requireRule(active.length && active.every((p) => p?.mode === 'turn-based'), path)
  }
  function valueType(type: RuleValueType, path: string, field: boolean) {
    switch (type.kind) {
      case 'number':
        requireRule(type.minimum <= type.maximum, path)
        break
      case 'choice':
        unique(type.options, (o) => o.id, path)
        break
      case 'entity-ref':
        requireRule(
          definitions.has(type.definitionId) && (!field || type.ownership === 'any'),
          path,
        )
        break
    }
  }
  function literal(value: SharedValue, path: string): Info {
    if (typeof value === 'number')
      return { ...plain({ kind: 'number', minimum: value, maximum: value }), constant: value }
    if (typeof value === 'boolean') return { ...plain(booleanType), constant: value }
    if (value.kind === 'choice')
      return {
        ...plain({ kind: 'choice', options: [{ id: value.id, label: '' }] }),
        constant: value,
      }
    if (value.kind === 'player-ref')
      return { ...plain(playerType), constant: value, player: `slot:${value.slot}` }
    const instance = instances.get(value.entityId)
    requireRule(instance && instance.generation === value.generation, path)
    return {
      ...plain({ kind: 'entity-ref', definitionId: instance.definitionId, ownership: 'any' }),
      constant: value,
    }
  }
  function assign(type: RuleValueType, info: Info, path: string) {
    requireRule(type.kind === info.type.kind, path)
    if (type.kind === 'choice' && info.type.kind === 'choice')
      requireRule(
        info.type.options.every((o) => type.options.some((allowed) => allowed.id === o.id)),
        path,
      )
    if (type.kind === 'entity-ref' && info.type.kind === 'entity-ref')
      requireRule(
        type.definitionId === info.type.definitionId &&
          (type.ownership === 'any' || info.type.ownership === 'actor'),
        path,
      )
    if (type.kind === 'number' && typeof info.constant === 'number')
      requireRule(info.constant >= type.minimum && info.constant <= type.maximum, path)
  }
  function fieldDefinitions(
    fields: readonly SharedFieldDefinition[],
    path: string,
    owner: 'world' | 'player',
  ) {
    byId(fields, path)
    for (const field of fields) {
      requireRule(owner === 'player' || field.scope !== 'owner', path)
      valueType(field.valueType, path, true)
      assign(field.valueType, literal(field.initialValue, path), path)
    }
  }
  function sink(
    scope: 'public' | 'owner' | 'server',
    owner: string | null,
    info: Info,
    context: Context,
    path: string,
  ) {
    const labels = labelsOf(info.labels, context.controls)
    requireRule(
      scope === 'server' ||
        [...labels].every(
          (label) => scope === 'owner' && owner !== null && label === `owner:${owner}`,
        ),
      path,
    )
  }
  function read(
    field: SharedFieldDefinition,
    owner: string | null,
    context: Context,
    path: string,
  ): Info {
    if (isInput(context))
      requireRule(field.scope !== 'server' && (field.scope !== 'owner' || owner === 'actor'), path)
    requireRule(field.scope !== 'owner' || owner !== null, path)
    return {
      type: field.valueType,
      labels: new Set(
        field.scope === 'public' ? [] : [field.scope === 'server' ? 'server' : `owner:${owner}`],
      ),
    }
  }
  function target(node: EntityTarget, context: Context, path: string, depth: number): Target {
    requireRule(depth <= limits.maxExpressionDepth, path)
    let definition: EntityDefinition | undefined,
      owner: string | null = null
    let labels: ReadonlySet<string> = new Set()
    switch (node.kind) {
      case 'fixed': {
        const instance = instances.get(node.entityId)
        requireRule(instance && instance.generation === node.generation, path)
        definition = definitions.get(instance.definitionId)
        owner = instance.ownerSlot === null ? null : `slot:${instance.ownerSlot}`
        break
      }
      case 'actor':
        requireRule(hasActor(context), path)
        definition = definitions.get(node.definitionId)
        owner = 'actor'
        break
      case 'player': {
        const player = expression(node.player, context, `${path}.player`, depth + 1)
        requireRule(player.type.kind === 'player-ref', path)
        definition = definitions.get(node.definitionId)
        owner = player.player ?? `expression:${canonicalJson(node.player)}`
        labels = player.labels
        break
      }
      case 'argument': {
        const argument = context.action?.arguments.find((a) => a.id === node.argumentId)
        requireRule(argument?.valueType.kind === 'entity-ref', path)
        definition = definitions.get(argument.valueType.definitionId)
        owner = argument.valueType.ownership === 'actor' ? 'actor' : `argument:${node.argumentId}`
        break
      }
      case 'iterated': {
        const iterator = context.iterators.get(node.iteratorId)
        requireRule(iterator?.kind === 'entities', path)
        definition = iterator.definition
        owner = definition.owner === 'player' ? `entity:${node.iteratorId}` : null
        break
      }
    }
    requireRule(definition, path)
    if (node.kind === 'actor' || node.kind === 'player')
      requireRule(definition.owner === 'player', path)
    if (definition.owner === 'world') owner = null
    return { definition, owner, labels }
  }
  function expression(node: RuleExpression, context: Context, path: string, depth = 1): Info {
    requireRule(depth <= limits.maxExpressionDepth, path)
    const child = (value: RuleExpression, suffix: string) =>
      expression(value, context, `${path}.${suffix}`, depth + 1)
    const numeric = (info: Info) => requireRule(info.type.kind === 'number', path)
    switch (node.kind) {
      case 'literal':
        return literal(node.value, path)
      case 'binary': {
        const a = child(node.left, 'left'),
          b = child(node.right, 'right'),
          labels = labelsOf(a.labels, b.labels)
        if (node.op === 'and' || node.op === 'or') {
          requireRule(a.type.kind === 'boolean' && b.type.kind === 'boolean', path)
          return { type: booleanType, labels }
        }
        if (node.op === 'eq') {
          requireRule(a.type.kind === b.type.kind, path)
          if (a.type.kind === 'entity-ref' && b.type.kind === 'entity-ref')
            requireRule(a.type.definitionId === b.type.definitionId, path)
          return { type: booleanType, labels }
        }
        numeric(a)
        numeric(b)
        if (node.op === 'divide' || node.op === 'modulo') requireRule(b.constant !== 0, path)
        return { type: node.op === 'lt' || node.op === 'lte' ? booleanType : numberType, labels }
      }
      case 'unary': {
        const info = child(node.value, 'value')
        requireRule(info.type.kind === (node.op === 'not' ? 'boolean' : 'number'), path)
        return { type: info.type, labels: info.labels }
      }
      case 'reveal':
        requireRule(!isInput(context), path)
        return { ...child(node.value, 'value'), labels: new Set() }
      case 'global': {
        const field = globals.get(node.fieldId)
        requireRule(field, path)
        return read(field, null, context, path)
      }
      case 'entity-field': {
        const entity = target(node.target, context, `${path}.target`, depth + 1)
        const field = entity.definition.fields.find((f) => f.id === node.fieldId)
        requireRule(field, path)
        const info = read(field, entity.owner, context, path)
        return { ...info, labels: labelsOf(info.labels, entity.labels) }
      }
      case 'argument': {
        requireRule(isInput(context), path)
        const argument = context.action?.arguments.find((a) => a.id === node.argumentId)
        requireRule(argument, path)
        return plain(argument.valueType)
      }
      case 'random':
      case 'choose': {
        requireRule(!isInput(context) || node.stream === 'public', path)
        const labels = new Set(node.stream === 'private' ? ['server'] : [])
        if (node.kind === 'random') {
          requireRule(node.minimum <= node.maximum, path)
          return { type: { kind: 'number', minimum: node.minimum, maximum: node.maximum }, labels }
        }
        unique(node.choices, (n) => n, path)
        return {
          type: { kind: 'choice', options: node.choices.map((id) => ({ id, label: '' })) },
          labels,
        }
      }
      case 'player': {
        if (node.source === 'actor') {
          requireRule(hasActor(context) && node.iteratorId === null, path)
          return { ...plain(playerType), player: 'actor' }
        }
        if (node.source === 'current-turn') {
          requireRule(node.iteratorId === null, path)
          turnOnly(context, path)
          return { ...plain(playerType), player: 'current-turn' }
        }
        const iterator =
          node.iteratorId === null ? undefined : context.iterators.get(node.iteratorId)
        requireRule(
          iterator && (iterator.kind === 'players' || iterator.definition.owner === 'player'),
          path,
        )
        return {
          ...plain(playerType),
          player: `${iterator.kind === 'players' ? 'player' : 'entity'}:${node.iteratorId}`,
        }
      }
      case 'exists':
        return { type: booleanType, labels: target(node.target, context, path, depth + 1).labels }
      case 'position':
        requireRule(rules.dimension === '3d' || node.axis !== 2, path)
        return { type: numberType, labels: target(node.target, context, path, depth + 1).labels }
      case 'distance':
      case 'touching':
        return {
          type: node.kind === 'distance' ? numberType : booleanType,
          labels: labelsOf(
            target(node.a, context, path, depth + 1).labels,
            target(node.b, context, path, depth + 1).labels,
          ),
        }
      case 'in-phase':
        requireRule(phases.has(node.phaseId), path)
        return plain(booleanType)
      case 'my-turn':
        requireRule(hasActor(context), path)
        turnOnly(context, path)
        return plain(booleanType)
      case 'connected': {
        const info = child(node.player, 'player')
        requireRule(info.type.kind === 'player-ref', path)
        return { type: booleanType, labels: info.labels }
      }
      case 'team-score':
        requireRule(teams.has(node.teamId), path)
        return plain(numberType)
      case 'objective-progress':
      case 'objective-completed':
        requireRule(objectives.has(node.objectiveId), path)
        return plain(node.kind === 'objective-completed' ? booleanType : numberType)
      case 'in-team': {
        requireRule(teams.has(node.teamId), path)
        const info = child(node.player, 'player')
        requireRule(info.type.kind === 'player-ref', path)
        return { type: booleanType, labels: info.labels }
      }
      case 'round-finished':
        return plain(booleanType)
      case 'player-count':
      case 'elapsed-ticks':
      case 'phase-elapsed-ticks':
      case 'round-number':
        return plain(numberType)
    }
  }
  function effects(nodes: readonly RuleEffect[], context: Context, path: string, depth = 1): void {
    requireRule(depth <= limits.maxRuleEffectDepth, path)
    for (const [index, node] of nodes.entries()) {
      const at = `${path}[${index}]`
      const get = (value: RuleExpression) => expression(value, context, at)
      const publicInfo = (info: Info) => sink('public', null, info, context, at)
      // No 2D o terceiro eixo é zero, menos no controle do corpo de peças, em que ele é correr
      // (0 ou 1, conferido pelo kernel a cada entrada: `TileInput::new`).
      const vector = (values: readonly RuleExpression[], thirdAxis = false) => {
        for (const [i, value] of values.entries()) {
          const info = get(value)
          requireRule(info.type.kind === 'number', at)
          publicInfo(info)
          if (rules.dimension === '2d' && i === 2 && !thirdAxis)
            requireRule(info.constant === 0, at)
        }
      }
      switch (node.kind) {
        case 'hitscan': {
          requireRule(isInput(context) && !context.iterators.has(node.iteratorId), at)
          const active = context.action?.phaseIds.length
            ? context.action.phaseIds.map((id) => phases.get(id))
            : rules.phases
          requireRule(
            active.every((p) => p?.mode === 'competitive-action'),
            at,
          )
          const actor = definitions.get(node.actorDefinitionId),
            targetDefinition = definitions.get(node.targetDefinitionId)
          requireRule(
            actor?.owner === 'player' &&
              targetDefinition &&
              actor.colliders.length > 0 &&
              targetDefinition.colliders.length > 0,
            at,
          )
          vector(node.direction)
          publicInfo(plain(booleanType))
          effects(
            node.onHit,
            {
              ...context,
              iterators: new Map([
                ...context.iterators,
                [node.iteratorId, { kind: 'entities', definition: targetDefinition }],
              ]),
            },
            `${at}.onHit`,
            depth + 1,
          )
          break
        }
        case 'if': {
          const condition = get(node.condition)
          requireRule(condition.type.kind === 'boolean', at)
          const branch = { ...context, controls: labelsOf(context.controls, condition.labels) }
          effects(node.onTrue, branch, `${at}.onTrue`, depth + 1)
          effects(node.onFalse, branch, `${at}.onFalse`, depth + 1)
          break
        }
        case 'for-players':
        case 'for-entities': {
          requireRule(!context.iterators.has(node.iteratorId), at)
          let iterator: Iterator = { kind: 'players' }
          if (node.kind === 'for-entities') {
            const definition = definitions.get(node.definitionId)
            requireRule(definition && node.maxIterations === definition.maxInstances, at)
            iterator = { kind: 'entities', definition }
          }
          effects(
            node.body,
            { ...context, iterators: new Map([...context.iterators, [node.iteratorId, iterator]]) },
            `${at}.body`,
            depth + 1,
          )
          break
        }
        case 'set-global': {
          const field = globals.get(node.fieldId)
          requireRule(field, at)
          const info = get(node.value)
          assign(field.valueType, info, at)
          sink(field.scope, null, info, context, at)
          break
        }
        case 'set-entity': {
          const entity = target(node.target, context, `${at}.target`, 1)
          const field = entity.definition.fields.find((f) => f.id === node.fieldId)
          requireRule(field, at)
          if (isInput(context) && field.scope === 'owner') requireRule(entity.owner === 'actor', at)
          const info = get(node.value)
          assign(field.valueType, info, at)
          sink(
            field.scope,
            entity.owner,
            { ...info, labels: labelsOf(info.labels, entity.labels) },
            context,
            at,
          )
          break
        }
        case 'spawn': {
          const definition = definitions.get(node.definitionId)
          requireRule(definition, at)
          const owner = node.owner ? get(node.owner) : null
          requireRule(
            definition.owner === 'player' ? owner?.type.kind === 'player-ref' : owner === null,
            at,
          )
          requireRule(!node.bindPlayer || definition.owner === 'player', at)
          if (owner) {
            publicInfo(owner)
            if (isInput(context)) requireRule(owner.player === 'actor', at)
          }
          vector(node.position)
          unique(node.fields, (f) => f.fieldId, at)
          publicInfo(plain(booleanType))
          for (const assignment of node.fields) {
            const field = definition.fields.find((f) => f.id === assignment.fieldId)
            requireRule(field, at)
            const info = get(assignment.value)
            assign(field.valueType, info, at)
            sink(field.scope, owner?.player ?? null, info, context, at)
          }
          break
        }
        case 'despawn':
        case 'transform':
        case 'control':
        case 'bind-player': {
          const entity = target(node.target, context, `${at}.target`, 1)
          publicInfo({ ...plain(booleanType), labels: entity.labels })
          if (isInput(context) && entity.definition.owner === 'player')
            requireRule(entity.owner === 'actor', at)
          if (node.kind === 'bind-player') {
            requireRule(entity.definition.owner === 'player', at)
            const player = get(node.player)
            requireRule(player.type.kind === 'player-ref', at)
            publicInfo(player)
            if (isInput(context)) requireRule(player.player === 'actor', at)
          } else if (node.kind !== 'despawn') {
            requireRule(entity.definition.bodyKind !== 'static', at)
            if (node.kind === 'transform') vector(node.position)
            else {
              requireRule(entity.definition.controller !== 'none', at)
              // O inimigo da campanha anda sozinho: não tem controle.
              requireRule(!TILE_ACTOR_CONTROLLERS.has(entity.definition.controller), at)
              vector(node.axes, entity.definition.controller === 'tile-platformer')
              const jump = get(node.jump)
              requireRule(jump.type.kind === 'boolean', at)
              publicInfo(jump)
            }
          }
          break
        }
        case 'score':
        case 'set-score':
        case 'objective': {
          requireRule(
            node.kind === 'objective' ? objectives.has(node.objectiveId) : teams.has(node.teamId),
            at,
          )
          const info = get(node.value)
          requireRule(info.type.kind === 'number', at)
          publicInfo(info)
          break
        }
        case 'phase':
          requireRule(phases.has(node.phaseId), at)
          publicInfo(plain(booleanType))
          break
        case 'set-team': {
          requireRule(teams.has(node.teamId), at)
          const info = get(node.player)
          requireRule(info.type.kind === 'player-ref', at)
          publicInfo(info)
          if (isInput(context) && context.action?.allowedRoles.includes('player'))
            requireRule(info.player === 'actor', at)
          break
        }
        case 'round':
          publicInfo(plain(booleanType))
          break
        case 'turn': {
          turnOnly(context, at)
          const info = get(node.player)
          requireRule(info.type.kind === 'player-ref', at)
          publicInfo(info)
          break
        }
        case 'result':
          if (node.winner) {
            const info = get(node.winner)
            requireRule(info.type.kind === 'player-ref', at)
            publicInfo(info)
          } else publicInfo(plain(booleanType))
          break
        case 'reaction':
          publicInfo(plain(booleanType))
          break
      }
    }
  }
  fieldDefinitions(rules.globals, '$.globals', 'world')
  const tileBodies = rules.entities.some(
    (definition) => definition.controller === 'tile-platformer',
  )
  const tileActors = rules.entities.some((definition) =>
    TILE_ACTOR_CONTROLLERS.has(definition.controller),
  )
  for (const definition of rules.entities) {
    const path = `$.entities.${definition.id}`
    fieldDefinitions(definition.fields, path, definition.owner)
    requireRule(
      definition.physics.moveSpeed <= definition.physics.maxSpeed &&
        definition.physics.jumpSpeed <= definition.physics.maxSpeed,
      path,
    )
    unique(definition.colliders, (collider) => collider.id, path)
    requireRule(
      definition.colliders.every((collider) => assets.has(collider.assetId)),
      path,
    )
    requireRule(definition.bodyKind !== 'none' || definition.colliders.length === 0, path)
    for (const collider of definition.colliders) {
      requireRule(
        definition.bodyKind !== 'dynamic' ||
          (assets.get(collider.assetId)?.kind !== 'heightfield' &&
            assets.get(collider.assetId)?.kind !== 'packed-heightfield'),
        path,
      )
      // A malha (MP-36/38) é chão e parede PARADOS, sem sensor nem controle (`program.rs`).
      requireRule(
        assets.get(collider.assetId)?.kind !== 'packed-trimesh' ||
          (definition.bodyKind === 'static' &&
            !definition.physics.sensor &&
            definition.controller === 'none'),
        path,
      )
      requireRule(Math.abs(collider.rotation.reduce((n, v) => n + v * v, 0) - 1) < 0.00001, path)
      if (rules.dimension === '2d')
        requireRule(
          collider.position[2] === 0 && collider.rotation[0] === 0 && collider.rotation[1] === 0,
          path,
        )
    }
    const zone = TILE_ZONE_CONTROLLERS.has(definition.controller)
    requireRule(definition.bodyKind !== 'static' || definition.controller === 'none' || zone, path)
    if (zone) {
      requireRule(
        rules.dimension === '2d' &&
          definition.bodyKind === 'static' &&
          definition.physics.sensor &&
          definition.owner === 'world',
        path,
      )
      for (const collider of definition.colliders)
        requireRule(
          assets.get(collider.assetId)?.kind === 'box' &&
            collider.rotation[2] === 0 &&
            collider.rotation[3] === 1,
          path,
        )
    }
    // Corpo de peças (o resolvedor de peças da campanha no kernel, `tiles2d.rs`): 2D, cinemático,
    // uma caixa no centro, sem giro e de até 8 células por lado; onde ele existe, o que o segura
    // (estático ou cinemático, não sensor) é caixa. A mesma régua do `Program::validate` do kernel.
    if (definition.controller === 'tile-platformer') {
      const [attachment] = definition.colliders
      const asset = attachment ? assets.get(attachment.assetId) : undefined
      requireRule(
        rules.dimension === '2d' &&
          definition.bodyKind === 'kinematic' &&
          !definition.physics.sensor &&
          definition.colliders.length === 1 &&
          attachment !== undefined &&
          attachment.position[0] === 0 &&
          attachment.position[1] === 0 &&
          attachment.rotation[2] === 0 &&
          attachment.rotation[3] === 1 &&
          asset?.kind === 'box' &&
          asset.halfExtents[0] <= TILE_BODY_MAX_HALF_EXTENT &&
          asset.halfExtents[1] <= TILE_BODY_MAX_HALF_EXTENT,
        path,
      )
    } else if (
      tileBodies &&
      !definition.physics.sensor &&
      (definition.bodyKind === 'static' || definition.bodyKind === 'kinematic')
    )
      for (const collider of definition.colliders)
        requireRule(assets.get(collider.assetId)?.kind === 'box', path)
    const actorFields = TILE_ACTOR_FIELDS[definition.controller]
    if (actorFields) {
      const [attachment] = definition.colliders
      const asset = attachment ? assets.get(attachment.assetId) : undefined
      requireRule(
        rules.dimension === '2d' &&
          definition.bodyKind === 'kinematic' &&
          definition.physics.sensor &&
          definition.owner === 'world' &&
          definition.colliders.length === 1 &&
          attachment !== undefined &&
          attachment.position[0] === 0 &&
          attachment.position[1] === 0 &&
          attachment.rotation[2] === 0 &&
          attachment.rotation[3] === 1 &&
          asset?.kind === 'box' &&
          asset.halfExtents[0] <= TILE_BODY_MAX_HALF_EXTENT &&
          asset.halfExtents[1] <= TILE_BODY_MAX_HALF_EXTENT,
        path,
      )
      for (const [id, kind] of actorFields) {
        const field = definition.fields.find((f) => f.id === id)
        requireRule(field?.scope === 'public' && field.valueType.kind === kind, path)
      }
    }
    if (definition.controller === 'tile-platformer' && tileActors) {
      const number = (id: string) => {
        const field = definition.fields.find((f) => f.id === id)
        return field ? field.scope === 'public' && field.valueType.kind === 'number' : undefined
      }
      const form = number(TILE_HERO_HARM_FIELDS.form)
      requireRule(
        number(TILE_HERO_HARM_FIELDS.returnX) === true &&
          number(TILE_HERO_HARM_FIELDS.returnY) === true &&
          form === number(TILE_HERO_HARM_FIELDS.shield) &&
          form !== false,
        path,
      )
    }
    if (definition.controller === 'drawing')
      requireRule(rules.dimension === '2d' && definition.bodyKind === 'none', path)
    if (definition.controller === 'free-3d' || definition.controller === 'vehicle')
      requireRule(rules.dimension === '3d', path)
  }
  unique(
    rules.teams.flatMap((team) => team.players),
    (slot) => slot,
    '$.teams',
  )
  for (const team of rules.teams) unique(team.players, (slot) => slot, `$.teams.${team.id}`)
  for (const objective of rules.objectives)
    requireRule(
      objective.target > 0 &&
        objective.initialProgress >= 0 &&
        objective.initialProgress <= objective.target,
      `$.objectives.${objective.id}`,
    )
  function assignments(
    values: readonly { readonly fieldId: string; readonly value: SharedValue }[],
    fields: readonly SharedFieldDefinition[],
    path: string,
  ) {
    unique(values, (v) => v.fieldId, path)
    for (const value of values) {
      const field = fields.find((f) => f.id === value.fieldId)
      requireRule(field, path)
      assign(field.valueType, literal(value.value, path), path)
    }
  }
  const bindings = new Set<string>()
  for (const instance of rules.initialState.entities) {
    const path = `$.initialState.entities.${instance.entityId}`,
      definition = definitions.get(instance.definitionId)
    requireRule(definition, path)
    requireRule(
      definition.owner === 'player' ? instance.ownerSlot !== null : instance.ownerSlot === null,
      path,
    )
    requireRule(!instance.playerBinding || instance.ownerSlot !== null, path)
    if (instance.playerBinding) {
      const key = `${instance.definitionId}:${instance.ownerSlot}`
      requireRule(!bindings.has(key), path)
      bindings.add(key)
    }
    requireRule(
      rules.initialState.entities.filter((e) => e.definitionId === definition.id).length <=
        definition.maxInstances,
      path,
    )
    requireRule(
      Math.abs(instance.rotation.reduce((n, value) => n + value * value, 0) - 1) < 0.00001,
      path,
    )
    if (rules.dimension === '2d')
      requireRule(
        instance.position[2] === 0 && instance.rotation[0] === 0 && instance.rotation[1] === 0,
        path,
      )
    assignments(instance.fields, definition.fields, path)
  }
  assignments(rules.initialState.globals, rules.globals, '$.initialState.globals')
  for (const asset of rules.assets) {
    const path = `$.assets.${asset.id}`
    if (asset.kind === 'box')
      requireRule(
        asset.halfExtents[0] >= 1 / limits.collisionExtentScale &&
          asset.halfExtents[1] >= 1 / limits.collisionExtentScale &&
          (rules.dimension === '2d'
            ? asset.halfExtents[2] === 0
            : asset.halfExtents[2] >= 1 / limits.collisionExtentScale),
        path,
      )
    if (asset.kind === 'convex') {
      requireRule(asset.vertices.length >= (rules.dimension === '2d' ? 3 : 4), path)
      if (rules.dimension === '2d')
        requireRule(
          asset.vertices.every((v) => v[2] === 0),
          path,
        )
    }
    if (asset.kind === 'heightfield')
      requireRule(
        rules.dimension === '3d' &&
          asset.rows * asset.columns === asset.heights.length &&
          asset.scale.every((v) => v >= 1 / limits.collisionExtentScale) &&
          asset.heights.every((v) => Math.abs(v * asset.scale[1]) <= limits.maxNumericMagnitude),
        path,
      )
    if (asset.kind === 'packed-heightfield') {
      // A mesma régua do kernel (`collision_assets.rs`): forma canônica e a contagem exata.
      const heights = decodePackedMillimetres(asset.millimetres, asset.rows * asset.columns)
      requireRule(
        rules.dimension === '3d' &&
          heights !== null &&
          asset.scale.every((v) => v >= 1 / limits.collisionExtentScale) &&
          heights.every((v) => Math.abs(v * asset.scale[1]) <= limits.maxNumericMagnitude),
        path,
      )
    }
    if (asset.kind === 'packed-trimesh')
      // A mesma régua do kernel (`collision_assets.rs`): forma canônica, contagens exatas, índices
      // no intervalo, nenhum triângulo sem área e todo vértice usado.
      requireRule(rules.dimension === '3d' && decodePackedTrimesh(asset) !== null, path)
  }
  for (const phase of rules.phases) {
    const path = `$.phases.${phase.id}`
    requireRule(
      rules.enabledModes.includes(phase.mode) &&
        (phase.mode === 'turn-based'
          ? phase.turnDurationTicks !== null
          : phase.turnDurationTicks === null),
      path,
    )
    requireRule(phase.nextPhaseId === null || phases.has(phase.nextPhaseId), path)
    const info = expression(
      phase.transition,
      {
        ...root,
        action: {
          id: phase.id,
          trigger: 'tick',
          allowedRoles: [],
          phaseIds: [phase.id],
          arguments: [],
          condition: phase.transition,
          effects: [],
        },
      },
      path,
    )
    requireRule(info.type.kind === 'boolean', path)
    sink('public', null, info, root, path)
    // Uma transição é enfileirada para o próximo tick. Recusamos também ciclos incondicionais conhecidos.
    const visited = new Set<string>()
    let current: typeof phase | undefined = phase
    while (
      current?.nextPhaseId &&
      current.transition.kind === 'literal' &&
      current.transition.value === true
    ) {
      requireRule(!visited.has(current.id), path)
      visited.add(current.id)
      current = phases.get(current.nextPhaseId)
    }
  }
  for (const action of rules.actions) {
    const path = `$.actions.${action.id}`,
      context: Context = { ...root, action }
    unique(action.phaseIds, (id) => id, path)
    unique(action.allowedRoles, (role) => role, path)
    byId(action.arguments, path)
    requireRule(actionValuesWidth(action.arguments) <= limits.maxActionValues, path)
    requireRule(
      action.phaseIds.every((id) => phases.has(id)),
      path,
    )
    requireRule(
      action.trigger === 'input'
        ? action.allowedRoles.length > 0
        : action.allowedRoles.length === 0 && action.arguments.length === 0,
      path,
    )
    for (const argument of action.arguments) valueType(argument.valueType, path, false)
    const info = expression(action.condition, context, `${path}.condition`)
    requireRule(info.type.kind === 'boolean', path)
    effects(action.effects, { ...context, controls: info.labels }, `${path}.effects`)
  }
}

export function validateRules(input: unknown): ParseResult<RulesArtifact> {
  const parsed = parseRulesArtifactShape(input)
  function invalid(
    code: 'RULES_INVALID' | 'RULES_BUDGET_EXCEEDED',
    path: string,
  ): ParseResult<RulesArtifact> {
    return {
      ok: false,
      diagnostics: [{ code, path, message: multiplayerErrorView(code, 'child').message }],
    }
  }
  if (!parsed.ok)
    return invalid(
      parsed.issue.reason === 'budget' ? 'RULES_BUDGET_EXCEEDED' : 'RULES_INVALID',
      parsed.issue.path,
    )
  const rules = parsed.value
  const budget = estimateRuleCost(rules)
  if (
    budget.maxOpsPerTick > limits.maxRuleOpsPerTick ||
    budget.maxEffectsPerCommand > limits.maxEffectsPerCommand ||
    budget.maxEntities > limits.maxEntities ||
    budget.maxColliders > limits.maxColliders ||
    budget.collisionGeometryBytes > limits.maxCollisionGeometryBytes ||
    rules.entities.reduce((n, e) => n + (e.bodyKind === 'dynamic' ? e.maxInstances : 0), 0) >
      limits.maxDynamicBodies
  )
    return invalid('RULES_BUDGET_EXCEEDED', '$')
  try {
    inspect(rules)
    return { ok: true, value: rules }
  } catch (error) {
    if (error instanceof InvalidRule) return invalid('RULES_INVALID', error.path)
    throw error
  }
}

/** A ordem dos efeitos e das escolhas aleatórias é semântica; definições executam em ordem de ID. */
export function canonicalRulesBytes(rules: RulesArtifact): Uint8Array {
  const result = validateRules(rules)
  if (!result.ok) throw new InvalidRule(result.diagnostics[0]?.path ?? '$')
  const sorted = <T extends { readonly id: string }>(values: readonly T[]) =>
    [...values].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const fields = (values: readonly SharedFieldDefinition[]) =>
    sorted(values).map((field) => ({
      ...field,
      valueType:
        field.valueType.kind === 'choice'
          ? {
              ...field.valueType,
              options: [...field.valueType.options].sort((a, b) => a.id - b.id),
            }
          : field.valueType,
    }))
  const assignments = <T extends { readonly fieldId: string }>(values: readonly T[]) =>
    [...values].sort((a, b) => (a.fieldId < b.fieldId ? -1 : a.fieldId > b.fieldId ? 1 : 0))
  const normalized = {
    ...result.value,
    enabledModes: [...rules.enabledModes].sort(),
    phases: sorted(rules.phases),
    entities: sorted(rules.entities).map((e) => ({
      ...e,
      fields: fields(e.fields),
      colliders: sorted(e.colliders),
    })),
    globals: fields(rules.globals),
    teams: sorted(rules.teams).map((t) => ({ ...t, players: [...t.players].sort() })),
    objectives: sorted(rules.objectives),
    actions: sorted(rules.actions).map((a) => ({
      ...a,
      phaseIds: [...a.phaseIds].sort(),
      allowedRoles: [...a.allowedRoles].sort(),
      arguments: a.arguments,
    })),
    assets: sorted(rules.assets),
    initialState: {
      globals: assignments(rules.initialState.globals),
      entities: [...rules.initialState.entities]
        .sort((a, b) => a.entityId - b.entityId)
        .map((e) => ({ ...e, fields: assignments(e.fields) })),
    },
  }
  return new TextEncoder().encode(canonicalJson(normalized))
}
