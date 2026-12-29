import { MULTIPLAYER_LIMITS_V1 as limits } from './limits'
import type {
  ConfirmedSnapshot,
  EntityDefinition,
  EntityStateView,
  PlayerSlot,
  RulesArtifact,
  RuleValueType,
  SharedValue,
} from './rule-bindings.generated'

/**
 * MP-58: a saída que a sala online de um jogo vai precisar, calculada das regras antes de a sala
 * abrir. É a medida da "recusa na publicação do jogo que projeta passar de 256 KiB/s"; a recusa em
 * si espera a decisão da dona (`docs/qa/multiplayer/MP-58-RECUSA-E-VOLTA-20261229.md`: com o
 * retrato inteiro a cada entrega, quase todos os jogos de hoje passariam do teto).
 *
 * A sala online manda a cada pessoa o retrato confirmado inteiro (o estado público, o privado dela,
 * os efeitos e os resultados) no ritmo dos deltas (`deltaHz`, 15 por segundo; o efeito ou resultado
 * próprio sai na hora, fora do ritmo), e a saída da sala inteira tem teto de 256 KiB/s
 * (`roomOutputBytesPerSecond`, com rajada de 512 KiB). O que passa do teto espera: a tela recebe o
 * retrato seguinte, com menos frequência.
 *
 * A projeção é o retrato do pior momento que as regras permitem:
 *
 * - todos os modelos com `maxInstances` instâncias vivas (o estado público tem todas, paradas ou
 *   não; o privado de cada pessoa tem as dela, e cada instância tem um dono só);
 * - os campos, os globais, os times e os objetivos declarados, cada valor na forma mais longa do
 *   tipo dele;
 * - números de ponto flutuante (posição, rotação, velocidades, campos numéricos, placar) com 19
 *   caracteres: 17 algarismos significativos (a física guarda em 32 bits e o JSON escreve o número
 *   de 64 bits, como `-12.345678329467773`), o sinal e o ponto; zero onde o contrato garante zero
 *   (o eixo z e o giro fora do z no 2D, a velocidade do corpo parado). Contadores (tick, revisão,
 *   geração, época) com o teto de 32 bits (10 caracteres), o número da entidade com o maior possível
 *   nas regras e vagas com 1. Um número menor que 0,1 pode passar de 19 caracteres; o teste com o
 *   kernel (`multiplayer-sim/tests/output-projection.test.ts`) confere que a projeção nunca fica
 *   abaixo do retrato real;
 * - o ritmo normal (`deltaHz`) para `playersPerRoom` pessoas, sem efeitos nem resultados (que saem
 *   fora do ritmo e cabem na rajada).
 *
 * O tamanho é o do JSON que o serviço conta no teto (`RoomOutputBudget`, `JSON.stringify` em UTF-8).
 * Função pura, sem dependências de serviço: serve ao editor e ao servidor.
 */
export interface RoomOutputDefinitionShare {
  readonly definitionId: string
  readonly instances: number
  /** O que as instâncias deste modelo somam na saída da sala, por segundo. */
  readonly bytesPerSecond: number
}

export interface RoomOutputProjection {
  /** A saída projetada da sala inteira, por segundo, no ritmo normal. */
  readonly bytesPerSecond: number
  /** O teto do contrato (`roomOutputBytesPerSecond`). */
  readonly limitBytesPerSecond: number
  readonly fits: boolean
  /** Um retrato no pior momento: o envelope, o público e o privado de quem tiver todas as instâncias. */
  readonly snapshotBytes: number
  /** Retratos por segundo, somando as pessoas (`deltaHz` × `playersPerRoom`). */
  readonly snapshotsPerSecond: number
  /** Os modelos que mais pesam, do mais pesado ao mais leve (para dizer o que diminuir). */
  readonly definitions: readonly RoomOutputDefinitionShare[]
}

/** 17 algarismos, o sinal e o ponto: `-123.45678901234568`. */
const FLOAT = -123.45678901234568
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

/** Os bytes de `count` instâncias numa lista JSON que já tem outros itens (com as vírgulas). */
const listShare = (item: unknown, count: number): number => count * (jsonBytes(item) + 1)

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
  const envelope = jsonBytes(snapshot)
  // O maior número de entidade: os das regras iniciais ou, nas vagas livres, os menores números
  // ainda não usados (no máximo `maxEntities` vagas além das iniciais).
  const entityId = Math.max(
    limits.maxEntities + rules.initialState.entities.length,
    ...rules.initialState.entities.map((instance) => instance.entityId),
  )
  const shares = rules.entities.map((definition) => {
    const instances = definition.maxInstances
    const publicBytes = listShare(entityView(rules, definition, 'public', entityId), instances)
    // Cada instância de jogador tem um dono só: somando as pessoas, o privado dela sai uma vez.
    const ownedBytes =
      definition.owner === 'player'
        ? listShare(entityView(rules, definition, 'owner', entityId), instances)
        : 0
    return { definition, instances, publicBytes, ownedBytes }
  })
  const publicBytes = shares.reduce((total, share) => total + share.publicBytes, 0)
  const ownedBytes = shares.reduce((total, share) => total + share.ownedBytes, 0)
  // Uma entrega para as quatro pessoas: o envelope e o público para cada uma, o privado de todas.
  const perRound = players * (envelope + publicBytes) + ownedBytes
  const bytesPerSecond = perRound * limits.deltaHz
  return {
    bytesPerSecond,
    limitBytesPerSecond: limits.roomOutputBytesPerSecond,
    fits: bytesPerSecond <= limits.roomOutputBytesPerSecond,
    snapshotBytes: envelope + publicBytes + ownedBytes,
    snapshotsPerSecond: players * limits.deltaHz,
    definitions: shares
      .map((share) => ({
        definitionId: share.definition.id,
        instances: share.instances,
        bytesPerSecond: (players * share.publicBytes + share.ownedBytes) * limits.deltaHz,
      }))
      .sort((a, b) => b.bytesPerSecond - a.bytesPerSecond),
  }
}
