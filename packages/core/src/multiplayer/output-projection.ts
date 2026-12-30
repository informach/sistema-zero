import { multiplayerActionChannel } from './action-channel'
import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import type {
  ActionDefinition,
  ConfirmedSnapshot,
  EntityDefinition,
  EntityStateView,
  EntityTarget,
  PlayerSlot,
  PrivateState,
  PublicState,
  RuleEffect,
  RulesArtifact,
  RuleValueType,
  SharedValue,
} from './rule-bindings.generated'
import { ENTITY_KEYS } from './snapshot-delta'

/**
 * MP-58: a saída que a sala online de um jogo vai precisar, calculada das regras antes de a sala
 * abrir. É a medida da recusa na publicação (`ROOM_OUTPUT_EXCEEDED`): o jogo que projeta passar de
 * 256 KiB/s (`roomOutputBytesPerSecond`) não abre sala.
 *
 * A sala manda a cada pessoa, no ritmo das entregas (`deltaHz`, 15 por segundo), o delta do estado
 * (`@sistemazero/core/multiplayer/snapshot-delta`: só o que mudou desde a entrega anterior) e, uma
 * vez por segundo (`referenceSnapshotHz`), o retrato inteiro de referência. A projeção é a do pior
 * segundo que as regras permitem, com quatro pessoas:
 *
 * - um retrato inteiro por pessoa, com todos os modelos em `maxInstances` instâncias vivas (o
 *   estado público tem todas; o privado de cada pessoa tem as dela, e cada instância tem um dono só);
 * - `deltaHz - referenceSnapshotHz` deltas por pessoa, cada um com TUDO o que as regras deixam mudar
 *   entre duas entregas (`changeOf`): a posição e a velocidade de quem tem corpo que se mexe,
 *   controle, teletransporte ou é peça do mapa da campanha; o giro de quem tem corpo que se mexe; os
 *   campos que algum efeito escreve; o dono de quem pode trocar de dono; a época do teletransporte; e
 *   as chaves do estado da partida que podem mudar. O que não pode mudar vai como o número da
 *   entidade. A instância que nasce entra inteira: até todas em cada delta quando nascem por regra
 *   automática, e no máximo o que as ações confirmáveis permitem num segundo (`controlActionsPerSecond`
 *   mais a rajada, por pessoa) quando só nascem por ação;
 * - sem efeitos e resultados (saem fora do ritmo e cabem na rajada de 512 KiB), nem a entrada e a
 *   volta (o retrato inteiro de quem entra também cabe na rajada).
 *
 * Os valores na forma mais longa do tipo: números de ponto flutuante (posição, rotação,
 * velocidades, campos numéricos, placar) com 19 caracteres, 17 algarismos significativos (a física
 * guarda em 32 bits e o JSON escreve o número de 64 bits), o sinal e o ponto; zero onde o contrato
 * garante zero (o eixo z e o giro fora do z no 2D, a velocidade do corpo parado). Contadores (tick,
 * revisão, geração, época) com o teto de 32 bits, o número da entidade com o maior possível nas
 * regras e vagas com 1. Um número menor que 0,1 pode passar de 19 caracteres; o teste com o kernel
 * (`multiplayer-sim/tests/output-projection.test.ts`) confere, segundo a segundo, que a projeção
 * nunca fica abaixo do que a sala manda.
 *
 * O tamanho é o do JSON que o serviço conta no teto (`RoomOutputBudget`, `JSON.stringify` em UTF-8).
 * `fullBytesPerSecond` é o mesmo jogo com o retrato inteiro em toda entrega (o protocolo 1, de quem
 * ainda não recebe deltas). Função pura, sem dependências de serviço: serve ao editor e ao servidor.
 */
export interface RoomOutputDefinitionShare {
  readonly definitionId: string
  readonly instances: number
  /** O que as instâncias deste modelo somam na saída da sala, por segundo (com deltas). */
  readonly bytesPerSecond: number
}

export interface RoomOutputProjection {
  /** A saída projetada da sala inteira, por segundo, com deltas e o retrato de referência. */
  readonly bytesPerSecond: number
  /** A mesma sala com o retrato inteiro em toda entrega (protocolo 1). */
  readonly fullBytesPerSecond: number
  /** O teto do contrato (`roomOutputBytesPerSecond`). */
  readonly limitBytesPerSecond: number
  readonly fits: boolean
  /** Um retrato no pior momento: o envelope, o público e o privado de quem tiver todas as instâncias. */
  readonly snapshotBytes: number
  /** O maior delta de uma pessoa (o público inteiro e o privado de quem tiver todas as instâncias). */
  readonly deltaBytes: number
  /** Entregas por segundo, somando as pessoas (`deltaHz` × `playersPerRoom`). */
  readonly snapshotsPerSecond: number
  /** Os modelos que mais pesam, do mais pesado ao mais leve (para dizer o que diminuir). */
  readonly definitions: readonly RoomOutputDefinitionShare[]
}

/** 17 algarismos, o sinal e o ponto: `-123.45678901234568`. */
const FLOAT = -123.45678901234568
/**
 * Um número da física em 32 bits no delta (`snapshot-delta`, chave em maiúscula): até 9
 * algarismos, o sinal, o zero e o ponto, `-0.123456789`.
 */
const SINGLE = -0.123456789
/** O teto de 32 bits: `4294967295`. */
const COUNTER = limits.maxUint32
const SLOT: PlayerSlot = 4
const HASH = 'f'.repeat(64)
const SIMULATION_ID = 'f'.repeat(36)
const MODES = ['cooperative', 'turn-based', 'competitive-action'] as const

const encoder = new TextEncoder()
const jsonBytes = (value: unknown): number => encoder.encode(JSON.stringify(value)).length

const longestId = (ids: readonly string[]): string =>
  ids.reduce((longest, id) => (jsonBytes(id) > jsonBytes(longest) ? id : longest), ids[0] ?? 'x')

/** O valor mais longo que um campo deste tipo pode ter no retrato. */
function longestValue(type: RuleValueType): SharedValue {
  switch (type.kind) {
    case 'number':
      return FLOAT
    case 'boolean':
      return false
    case 'choice':
      return {
        kind: 'choice',
        id: type.options.reduce(
          (longest, option) =>
            String(option.id).length > String(longest).length ? option.id : longest,
          type.options[0]?.id ?? 0,
        ),
      }
    case 'entity-ref':
      return { kind: 'entity-ref', entityId: COUNTER, generation: COUNTER }
    case 'player-ref':
      return { kind: 'player-ref', slot: SLOT }
  }
}

/**
 * A entidade no retrato, com o que o contrato garante zerado: no 2D, o z da posição e da
 * velocidade e o giro só em torno do z (`validateRules` e a leitura da física 2D do kernel); o
 * corpo parado (`static`) não tem velocidade. O resto, número de 19 caracteres.
 */
function entityView(
  rules: RulesArtifact,
  definition: EntityDefinition,
  scope: 'public' | 'owner',
  entityId: number,
): EntityStateView {
  const flat = rules.dimension === '2d'
  const still = definition.bodyKind === 'static'
  const axis = (planar: boolean) => (planar ? 0 : FLOAT)
  const speed = (planar: boolean) => (still || planar ? 0 : FLOAT)
  return {
    entityId,
    generation: COUNTER,
    definitionId: definition.id,
    ownerSlot: definition.owner === 'player' ? SLOT : null,
    position: [FLOAT, FLOAT, axis(flat)],
    rotation: [axis(flat), axis(flat), FLOAT, FLOAT],
    fields: definition.fields
      .filter((field) => field.scope === scope)
      .map((field) => ({ fieldId: field.id, value: longestValue(field.valueType) })),
    playerBinding: false,
    velocity: [speed(false), speed(false), speed(flat)],
    angularVelocity: [speed(flat), speed(flat), speed(false)],
    transformEpoch: COUNTER,
  }
}

/** O que as regras deixam mudar numa instância de um modelo entre duas entregas. */
interface DefinitionChange {
  /** Posição e velocidade (`p`, `v`). */
  moves: boolean
  /** Rotação e velocidade angular (`r`, `w`). */
  turns: boolean
  /** Os campos públicos e os do dono (`f`): mudou um, vai a lista inteira daquele escopo. */
  publicFields: boolean
  ownerFields: boolean
  /** Dono e vínculo (`o`, `b`): a instância também entra e sai do privado de alguém. */
  owner: boolean
  /** A época do teletransporte (`t`). */
  epoch: boolean
  /** Nasce por regra automática (todo delta pode trazer todas as instâncias novas). */
  bornEveryDelta: boolean
  /** Instâncias que podem nascer por ação confirmável, no pior segundo. */
  bornPerSecond: number
}

/** Os efeitos que alcançam um modelo: o alvo resolvido pelo modelo, ou todos quando não dá. */
interface RulesReach {
  setFields: Map<string, Set<string>>
  transform: Set<string>
  control: Set<string>
  bind: Set<string>
  /** Spawn com `bindPlayer`: as outras instâncias do mesmo modelo perdem o vínculo. */
  rebind: Set<string>
  /** Por modelo: nasce por regra automática. */
  bornAutomatically: Set<string>
  /** Por modelo: o maior número de nascimentos de UMA ação confirmável. */
  bornPerCommand: Map<string, number>
  publicGlobals: boolean
  teams: boolean
  objectives: boolean
  publicRandom: boolean
}

const ALL = '*'

function containsPublicRandom(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(containsPublicRandom)
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  if ((record.kind === 'random' || record.kind === 'choose') && record.stream === 'public')
    return true
  return Object.values(record).some(containsPublicRandom)
}

function reachOf(rules: RulesArtifact): RulesReach {
  const reach: RulesReach = {
    setFields: new Map(),
    transform: new Set(),
    control: new Set(),
    bind: new Set(),
    rebind: new Set(),
    bornAutomatically: new Set(),
    bornPerCommand: new Map(),
    publicGlobals: false,
    teams: false,
    objectives: false,
    publicRandom: containsPublicRandom(rules.actions) || containsPublicRandom(rules.phases),
  }
  const initial = new Map(
    rules.initialState.entities.map((instance) => [instance.entityId, instance.definitionId]),
  )
  const publicGlobal = new Set(
    rules.globals.filter((field) => field.scope === 'public').map((field) => field.id),
  )
  const add = (set: Set<string>, definition: string) => set.add(definition)

  function walk(
    action: ActionDefinition,
    effects: readonly RuleEffect[],
    iterators: Map<string, string>,
    multiplier: number,
    born: Map<string, number>,
  ) {
    const targetOf = (target: EntityTarget): string => {
      switch (target.kind) {
        case 'player':
        case 'actor':
          return target.definitionId
        case 'fixed':
          return initial.get(target.entityId) ?? ALL
        case 'iterated':
          return iterators.get(target.iteratorId) ?? ALL
        case 'argument': {
          const argument = action.arguments.find((item) => item.id === target.argumentId)
          return argument?.valueType.kind === 'entity-ref' ? argument.valueType.definitionId : ALL
        }
      }
    }
    for (const effect of effects) {
      switch (effect.kind) {
        case 'set-entity': {
          const definition = targetOf(effect.target)
          const fields = reach.setFields.get(definition) ?? new Set<string>()
          fields.add(effect.fieldId)
          reach.setFields.set(definition, fields)
          break
        }
        case 'transform':
          add(reach.transform, targetOf(effect.target))
          break
        case 'control':
          add(reach.control, targetOf(effect.target))
          break
        case 'bind-player':
          add(reach.bind, targetOf(effect.target))
          break
        case 'spawn':
          born.set(effect.definitionId, (born.get(effect.definitionId) ?? 0) + multiplier)
          if (effect.bindPlayer) add(reach.rebind, effect.definitionId)
          break
        case 'set-global':
          if (publicGlobal.has(effect.fieldId)) reach.publicGlobals = true
          break
        case 'score':
        case 'set-score':
        case 'set-team':
          reach.teams = true
          break
        case 'objective':
          reach.objectives = true
          break
        case 'if': {
          // Só um dos dois lados roda: o pior é o maior de cada modelo.
          const yes = new Map<string, number>()
          const no = new Map<string, number>()
          walk(action, effect.onTrue, iterators, multiplier, yes)
          walk(action, effect.onFalse, iterators, multiplier, no)
          for (const key of new Set([...yes.keys(), ...no.keys()]))
            born.set(key, (born.get(key) ?? 0) + Math.max(yes.get(key) ?? 0, no.get(key) ?? 0))
          break
        }
        case 'for-players':
          walk(action, effect.body, iterators, multiplier * effect.maxIterations, born)
          break
        case 'for-entities': {
          const inner = new Map(iterators).set(effect.iteratorId, effect.definitionId)
          walk(action, effect.body, inner, multiplier * effect.maxIterations, born)
          break
        }
        case 'hitscan': {
          const target = rules.entities.find((item) => item.id === effect.targetDefinitionId)
          const inner = new Map(iterators).set(effect.iteratorId, effect.targetDefinitionId)
          walk(action, effect.onHit, inner, multiplier * (target?.maxInstances ?? 1), born)
          break
        }
        default:
          break
      }
    }
  }

  for (const action of rules.actions) {
    const born = new Map<string, number>()
    walk(action, action.effects, new Map(), 1, born)
    const byCommand = multiplayerActionChannel(action) === 'command'
    for (const [definition, count] of born) {
      if (count <= 0) continue
      if (byCommand)
        reach.bornPerCommand.set(
          definition,
          Math.max(reach.bornPerCommand.get(definition) ?? 0, count),
        )
      else reach.bornAutomatically.add(definition)
    }
  }
  return reach
}

/** As ações confirmáveis que cabem num segundo, somando as pessoas: a taxa mais a rajada. */
const COMMANDS_PER_SECOND =
  limits.playersPerRoom * (limits.controlActionsPerSecond + limits.controlActionBurst)

function changeOf(reach: RulesReach, definition: EntityDefinition): DefinitionChange {
  const has = (set: Set<string>) => set.has(definition.id) || set.has(ALL)
  const tile = definition.controller.startsWith('tile-')
  const body = definition.bodyKind === 'dynamic' || definition.bodyKind === 'kinematic'
  const written = new Set([
    ...(reach.setFields.get(definition.id) ?? []),
    ...(reach.setFields.get(ALL) ?? []),
  ])
  const rebound = has(reach.bind)
  // A troca de dono pode refazer os campos (`ownerPolicy`): todos, dos dois escopos.
  const fieldChanges = (scope: 'public' | 'owner') =>
    tile ||
    rebound ||
    definition.fields.some((field) => field.scope === scope && written.has(field.id))
  return {
    moves:
      body ||
      tile ||
      definition.controller !== 'none' ||
      has(reach.transform) ||
      (definition.bodyKind === 'none' && has(reach.control)),
    turns: body,
    publicFields: fieldChanges('public'),
    ownerFields: fieldChanges('owner'),
    owner: rebound || has(reach.rebind),
    epoch: tile || has(reach.transform),
    bornEveryDelta: reach.bornAutomatically.has(definition.id),
    bornPerSecond: (reach.bornPerCommand.get(definition.id) ?? 0) * COMMANDS_PER_SECOND,
  }
}

/**
 * O vetor como vai no delta. A física de corpo (`dynamic`, `kinematic`) guarda em 32 bits: posição,
 * velocidades e, no 3D, a rotação vão no decimal curto do número de 32 bits (a chave em maiúscula).
 * O giro do 2D o kernel calcula em 64 bits (seno e cosseno do ângulo), e o que não tem corpo anda em
 * 64 bits: esses vão no número inteiro de 19 caracteres. O zero do contrato continua zero.
 */
function vectorItem(values: readonly number[], single: boolean): [string, readonly number[]] {
  return [
    single ? 'upper' : 'lower',
    single ? values.map((value) => (value === 0 ? 0 : SINGLE)) : values,
  ]
}

/** O item de uma instância no delta: o número dela, ou ela com as partes que podem mudar. */
function deltaItem(
  rules: RulesArtifact,
  definition: EntityDefinition,
  view: EntityStateView,
  change: DefinitionChange,
  fields: boolean,
): unknown {
  const partial: Record<string, unknown> = { '@': view.entityId }
  const body = definition.bodyKind === 'dynamic' || definition.bodyKind === 'kinematic'
  const put = (key: keyof typeof ENTITY_KEYS, values: readonly number[], single: boolean) => {
    const [form, value] = vectorItem(values, single)
    const short = ENTITY_KEYS[key]
    partial[form === 'upper' ? short.toUpperCase() : short] = value
  }
  if (change.moves) {
    put('position', view.position, body)
    put('velocity', view.velocity, body)
  }
  if (change.turns) {
    put('rotation', view.rotation, body && rules.dimension === '3d')
    put('angularVelocity', view.angularVelocity, body)
  }
  if (fields) partial[ENTITY_KEYS.fields] = view.fields
  if (change.owner) {
    partial[ENTITY_KEYS.ownerSlot] = view.ownerSlot
    partial[ENTITY_KEYS.playerBinding] = view.playerBinding
  }
  if (change.epoch) partial[ENTITY_KEYS.transformEpoch] = view.transformEpoch
  return Object.keys(partial).length > 1 ? partial : view.entityId
}

/** A instância nova no delta: inteira, pelas chaves curtas, com os vetores da física em 32 bits. */
function newItem(
  rules: RulesArtifact,
  definition: EntityDefinition,
  view: EntityStateView,
): unknown {
  const body = definition.bodyKind === 'dynamic' || definition.bodyKind === 'kinematic'
  const vector = (key: keyof typeof ENTITY_KEYS, values: readonly number[], single: boolean) => {
    const [form, value] = vectorItem(values, single)
    const short = ENTITY_KEYS[key]
    return [form === 'upper' ? short.toUpperCase() : short, value] as const
  }
  return Object.fromEntries([
    ['+', view.entityId],
    ['g', view.generation],
    ['d', view.definitionId],
    [ENTITY_KEYS.ownerSlot, view.ownerSlot],
    vector('position', view.position, body),
    vector('rotation', view.rotation, body && rules.dimension === '3d'),
    [ENTITY_KEYS.fields, view.fields],
    [ENTITY_KEYS.playerBinding, view.playerBinding],
    vector('velocity', view.velocity, body),
    vector('angularVelocity', view.angularVelocity, body),
    [ENTITY_KEYS.transformEpoch, view.transformEpoch],
  ])
}

/** Os bytes de `count` itens numa lista JSON que já tem outros itens (com as vírgulas). */
const listShare = (item: unknown, count: number): number => count * (jsonBytes(item) + 1)

/**
 * As chaves do estado que só mudam num acontecimento da sala (entrada, saída e troca de quem
 * hospeda; fase, vez, rodada e resultado; a janela de entrada que fecha): mudam junto com um efeito
 * (`player-joined`, `phase`, `turn`, `round`, `result`...) ou uma vez por rodada, nunca no ritmo do
 * tick. Como os efeitos, saem fora do ritmo e cabem na rajada de 512 KiB: a projeção do ritmo não
 * as conta, e o teste com o kernel confere essa parte à parte (`ROOM_EVENT_PUBLIC_KEYS`).
 */
export const ROOM_EVENT_PUBLIC_KEYS: readonly (keyof PublicState)[] = Object.freeze([
  'phaseId',
  'mode',
  'phaseStartedTick',
  'currentPlayer',
  'turnDeadlineTick',
  'players',
  'seatEpochs',
  'hostSlot',
  'admissionOpen',
  'roundReady',
  'round',
  'finished',
  'winner',
  'winnerSeatEpoch',
])
export const ROOM_EVENT_PRIVATE_KEYS: readonly (keyof PrivateState)[] = Object.freeze(['seatEpoch'])

/** As chaves do estado que as regras deixam mudar no ritmo do tick, no valor mais longo. */
function changedPublic(state: PublicState, reach: RulesReach): Partial<PublicState> {
  const { version: _version, entities: _entities, ...scalars } = state
  const changed: Record<string, unknown> = { ...scalars }
  for (const key of ROOM_EVENT_PUBLIC_KEYS) delete changed[key]
  if (!reach.publicGlobals) delete changed.globals
  if (!reach.teams) delete changed.teams
  if (!reach.objectives) delete changed.objectives
  if (!reach.publicRandom) delete changed.publicRng
  return changed as Partial<PublicState>
}

function changedPrivate(state: PrivateState): Partial<PrivateState> {
  const { version: _version, entities: _entities, playerSlot: _slot, ...scalars } = state
  const changed: Record<string, unknown> = { ...scalars }
  for (const key of ROOM_EVENT_PRIVATE_KEYS) delete changed[key]
  return changed as Partial<PrivateState>
}

export function projectRoomOutput(rules: RulesArtifact): RoomOutputProjection {
  const players = limits.playersPerRoom
  const slots: PlayerSlot[] = Array.from({ length: players }, () => SLOT)
  // O envelope e o estado com as listas de entidades vazias; as entidades entram somadas depois.
  const snapshot: ConfirmedSnapshot = {
    version: 1,
    simulationId: SIMULATION_ID,
    processGeneration: COUNTER,
    kernelHash: HASH,
    rulesHash: HASH,
    publicState: {
      version: 1,
      tick: COUNTER,
      revision: COUNTER,
      phaseId: longestId(rules.phases.map((phase) => phase.id)),
      mode: MODES.filter((mode) => rules.enabledModes.includes(mode)).reduce(
        (longest, mode) => (mode.length > longest.length ? mode : longest),
        rules.mode,
      ),
      currentPlayer: SLOT,
      globals: rules.globals
        .filter((field) => field.scope === 'public')
        .map((field) => ({ fieldId: field.id, value: longestValue(field.valueType) })),
      entities: [],
      players: slots,
      teams: rules.teams.map((team) => ({ teamId: team.id, score: FLOAT, players: slots })),
      objectives: rules.objectives.map((objective) => ({
        objectiveId: objective.id,
        progress: FLOAT,
        target: FLOAT,
        completed: false,
      })),
      round: COUNTER,
      finished: false,
      winner: SLOT,
      publicRng: {
        key: [COUNTER, COUNTER, COUNTER, COUNTER, COUNTER, COUNTER, COUNTER, COUNTER],
        position: [COUNTER, COUNTER],
      },
      phaseStartedTick: COUNTER,
      turnDeadlineTick: COUNTER,
      seatEpochs: slots.map((slot) => ({ playerSlot: slot, epoch: COUNTER })),
      admissionOpen: false,
      roundReady: false,
      hostSlot: SLOT,
      winnerSeatEpoch: COUNTER,
    },
    privateState: {
      version: 1,
      tick: COUNTER,
      revision: COUNTER,
      playerSlot: SLOT,
      entities: [],
      seatEpoch: COUNTER,
      lastInputSeq: COUNTER,
    },
    effects: [],
    outcomes: [],
  }
  const reach = reachOf(rules)
  const envelope = jsonBytes(snapshot)
  // O delta no pior momento: a base, as chaves que podem mudar e as duas listas de entidades
  // (vazias aqui; as entidades entram somadas depois, como no retrato).
  const deltaEnvelope = jsonBytes({
    b: [COUNTER, COUNTER, COUNTER],
    u: changedPublic(snapshot.publicState, reach),
    e: [],
    q: changedPrivate(snapshot.privateState),
    k: [],
  })
  // O maior número de entidade: os das regras iniciais ou, nas vagas livres, os menores números
  // ainda não usados (no máximo `maxEntities` vagas além das iniciais).
  const entityId = Math.max(
    limits.maxEntities + rules.initialState.entities.length,
    ...rules.initialState.entities.map((instance) => instance.entityId),
  )
  // Por segundo, por pessoa: um retrato de referência e os deltas do resto das entregas.
  const references = limits.referenceSnapshotHz
  const deltas = limits.deltaHz - references
  const shares = rules.entities.map((definition) => {
    const instances = definition.maxInstances
    const change = changeOf(reach, definition)
    const owned = definition.owner === 'player'
    const publicView = entityView(rules, definition, 'public', entityId)
    const ownerView = entityView(rules, definition, 'owner', entityId)
    const publicFull = listShare(publicView, instances)
    // Cada instância de jogador tem um dono só: somando as pessoas, o privado dela sai uma vez.
    const ownedFull = owned ? listShare(ownerView, instances) : 0
    const publicItem = listShare(
      deltaItem(rules, definition, publicView, change, change.publicFields),
      1,
    )
    // Quem pode trocar de dono entra no privado de alguém: inteira, em todo delta.
    const ownerItem = change.owner
      ? listShare(newItem(rules, definition, ownerView), 1)
      : listShare(deltaItem(rules, definition, ownerView, change, change.ownerFields), 1)
    // Nascimentos por segundo, no máximo todas as instâncias em todos os deltas.
    const born = Math.min(
      instances * deltas,
      change.bornEveryDelta ? instances * deltas : change.bornPerSecond,
    )
    const publicNew = listShare(newItem(rules, definition, publicView), 1)
    const ownedNew = listShare(newItem(rules, definition, ownerView), 1)
    const publicBorn = born * Math.max(0, publicNew - publicItem)
    const ownedBorn = owned ? born * Math.max(0, ownedNew - ownerItem) : 0
    const publicPerSecond = references * publicFull + deltas * instances * publicItem + publicBorn
    const ownedPerSecond = owned
      ? references * ownedFull + deltas * instances * ownerItem + ownedBorn
      : 0
    return {
      definition,
      instances,
      publicFull,
      ownedFull,
      publicDelta: instances * publicItem,
      ownedDelta: owned ? instances * ownerItem : 0,
      perSecond: players * publicPerSecond + ownedPerSecond,
    }
  })
  const publicFull = shares.reduce((total, share) => total + share.publicFull, 0)
  const ownedFull = shares.reduce((total, share) => total + share.ownedFull, 0)
  const publicDelta = shares.reduce((total, share) => total + share.publicDelta, 0)
  const ownedDelta = shares.reduce((total, share) => total + share.ownedDelta, 0)
  // Uma entrega para as quatro pessoas: o envelope e o público para cada uma, o privado de todas.
  const fullRound = players * (envelope + publicFull) + ownedFull
  const fullBytesPerSecond = fullRound * limits.deltaHz
  const bytesPerSecond =
    players * (references * envelope + deltas * deltaEnvelope) +
    shares.reduce((total, share) => total + share.perSecond, 0)
  return {
    bytesPerSecond,
    fullBytesPerSecond,
    limitBytesPerSecond: limits.roomOutputBytesPerSecond,
    fits: bytesPerSecond <= limits.roomOutputBytesPerSecond,
    snapshotBytes: envelope + publicFull + ownedFull,
    deltaBytes: deltaEnvelope + publicDelta + ownedDelta,
    snapshotsPerSecond: players * limits.deltaHz,
    definitions: shares
      .map((share) => ({
        definitionId: share.definition.id,
        instances: share.instances,
        bytesPerSecond: share.perSecond,
      }))
      .sort((a, b) => b.bytesPerSecond - a.bytesPerSecond),
  }
}
