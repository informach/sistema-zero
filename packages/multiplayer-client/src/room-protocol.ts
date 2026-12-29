import type {
  StudioSealedPartRef,
  StudioSealedReceipt,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  type ConfirmedSnapshot,
  MULTIPLAYER_LIMITS_V1 as limits,
  type MultiplayerErrorCode,
  type PlayerSlot,
  parsePlayerInput,
  parseRuleCommand,
} from '@sistemazero/core/multiplayer'
import {
  parseRoomReactionRequest,
  type RoomReactionEvent,
  type RoomReactionRequest,
} from '@sistemazero/core/multiplayer/reactions'
import type { SnapshotDelta } from '@sistemazero/core/multiplayer/snapshot-delta'

/**
 * Protocolo da sala online (MP-18), o mesmo dos dois lados: o serviço de salas confere cada
 * mensagem com estes parsers, e o anfitrião do navegador (MP-21) monta as mensagens por eles.
 * Quem escreve aqui nunca escolhe regras, semente, motor, vaga ou época: a sala sabe quem é o
 * cliente pela reserva que ele consumiu ao entrar.
 */
export const ROOM_PROTOCOL_VERSION = 2

/**
 * MP-58: a partir desta versão a sala manda o estado em deltas (`mp.delta`, o formato de
 * `@sistemazero/core/multiplayer/snapshot-delta`) e o retrato inteiro (`mp.snapshot`) de
 * referência uma vez por segundo, na entrada e na volta. A negociação não quebra quem não sabe
 * delta: a sala diz a versão dela no `mp.room` (`protocol`; a sala antiga não diz nada) e só manda
 * delta a quem pediu (`mp.protocol`); o cliente só pede à sala que disse que sabe. A página aberta
 * antes da atualização (sem `mp.protocol`) recebe o retrato inteiro em toda entrega, como antes, e
 * a página nova numa sala antiga também.
 */
export const ROOM_DELTA_PROTOCOL_VERSION = 2
/** As versões que esta sala atende: a atual e a anterior (N/N-1 do `SdkReleaseManifest`). */
export const ROOM_ACCEPTED_PROTOCOL_VERSIONS: readonly number[] = Object.freeze([2, 1])

/** Nome da sala do Colyseus que roda a autoridade. Não existe matchmaking público para ela. */
export const AUTHORITATIVE_ROOM_NAME = 'mp-authoritative'

/**
 * O caminho público do socket na borda (`/multiplayer/v1/socket/:nodeBinding/:roomId?ticket=…`).
 * O gateway tem o mesmo prefixo (`MULTIPLAYER_SOCKET_PATH_PREFIX`), conferido por teste.
 */
export const MULTIPLAYER_SOCKET_PATH = '/multiplayer/v1/socket'

/**
 * Fechamentos da sala para o cliente. Faixa 41xx: o Colyseus usa 4000-4010 (`CloseCode`) e o SDK
 * reage a eles (4001 é desligamento do servidor, 4002 é erro na entrada, 4010 é reconexão).
 */
export const ROOM_CLOSE_CODES = Object.freeze({
  replaced: 4101,
  protocol: 4102,
  slow: 4103,
  ended: 4104,
  failed: 4105,
  fenced: 4106,
} as const)

/**
 * Fechamentos que a borda emite (o gateway tem a mesma tabela, `SOCKET_CLOSE_CODES`). `slow` é o
 * mesmo da sala; 1009 é o quadro acima do teto, do próprio WebSocket.
 */
export const GATEWAY_CLOSE_CODES = Object.freeze({
  tooLarge: 1009,
  slow: 4103,
  rateLimited: 4429,
  unavailable: 4503,
} as const)

/**
 * Código do erro de entrada no socket quando a sala recusa (bilhete, lugar, geração). A mensagem
 * do erro é o código do contrato (`MultiplayerErrorCode`), nunca texto interno.
 */
export const ROOM_JOIN_REFUSED_CODE = 4900

/**
 * O pedido de criação de sala (o corpo de `POST /v1/rooms`): a origem do jogo por um tipo
 * explícito (`@sistemazero/core/multiplayer/room-origin`). O navegador escolhe só o projeto; quem
 * monta este pedido é o BFF, com o recibo do Members e os endereços que ele assinou. As regras
 * nunca vão no pedido: o serviço compila a cópia que ele mesmo leu.
 */
export interface SavedProjectRoomRequest {
  kind: 'saved-project'
  projectId: string
  /** A revisão da cópia na conta (o contador do "Guardado na sua conta"). */
  revision: number
  audience: 'kids' | 'adult'
  receipt: StudioSealedReceipt
  source: { storageKey: string; url: string }
  parts: { ref: StudioSealedPartRef; storageKey: string; url: string }[]
}
/**
 * MP-27: a sala de um jogo publicado no Mural, na revisão ATIVA presa à sala no studio-runtime. O
 * BFF confere o autor, pede ao Worker o pin da revisão (`room-pin` de
 * `@sistemazero/core/studio/artifact-authorization`) e manda aqui as capacidades que o Worker
 * assinou: a leitura única da fonte e o lease do pin (renovar e soltar). O serviço de salas
 * pergunta o autor ao Members, lê a fonte, confere revisão e hash e compila ele mesmo.
 */
export interface PublicationRoomRequest {
  kind: 'publication'
  /** O id da publicação (uuid). */
  publicationId: string
  /** A revisão ativa que o pin prendeu (SHA-256 em hex). */
  revision: string
  audience: 'kids' | 'adult'
  pin: {
    /** A referência da sala no runtime: o uuid que o BFF deriva da chave de criação. */
    roomId: string
    /** SHA-256 dos bytes de `source.json` da revisão. */
    sourceHash: string
    /** `GET` único e curto da fonte (`/v1/room-sources/<token>`). */
    sourceUrl: string
    /** `POST` renova e `DELETE` solta o pin (`/v1/room-leases/<token>`). */
    leaseUrl: string
    /** Até quando o pin vale sem renovação (ms desde a época). */
    leaseUntil: number
  }
}
/**
 * Multiplayer na escola (origem `school-lesson-draft`, aprovada em 23/12/2026): o rascunho do bloco
 * do Estúdio da aula, na revisão confirmada, lido pelo BFF do tablet com a sessão do crachá. Nenhum
 * endereço vai no pedido: o serviço deriva as chaves do perfil da sessão do crachá (nunca do corpo),
 * da geração do armazenamento, do bloco e da revisão, e só aceita os endereços assinados delas. A
 * escola e o perfil são os da sessão do crachá.
 */
export interface SchoolLessonDraftRoomRequest {
  kind: 'school-lesson-draft'
  lessonId: string
  blockId: string
  /** A revisão confirmada do rascunho do bloco. */
  revision: number
  /** A geração do armazenamento canônico do aluno (o começo do endereço do rascunho). */
  generationCreatedAt: string
  /** O manifesto selado do rascunho, no endereço assinado pelo BFF. */
  source: { url: string }
  /** Cada parte: o SHA-256 do JSON, os bytes comprimidos e a revisão em que subiu. */
  parts: { hash: string; bytes: number; rev: number; url: string }[]
}
export type RoomOriginRequest =
  | SavedProjectRoomRequest
  | PublicationRoomRequest
  | SchoolLessonDraftRoomRequest

/** O jogo da sala para quem tem lugar: o projeto conferido e as regras do servidor. */
export interface RoomArtifactResponse {
  /** MP-45: a geração da sala agora (a página de quem entra confere antes do ambiente Python). */
  generation?: number
  project: unknown
  rules: unknown
  declarationRules: unknown
}

export const ROOM_CLIENT_MESSAGES = Object.freeze({
  input: 'mp.input',
  command: 'mp.command',
  ready: 'mp.ready',
  start: 'mp.start',
  pause: 'mp.pause',
  resume: 'mp.resume',
  restart: 'mp.restart',
  leave: 'mp.leave',
  /** MP-45: uma das seis reações prontas (`@sistemazero/core/multiplayer/reactions`). */
  react: 'mp.react',
  /** MP-58: a versão do protocolo que o cliente quer (só depois de a sala dizer a dela). */
  protocol: 'mp.protocol',
} as const)

export const ROOM_SERVER_MESSAGES = Object.freeze({
  snapshot: 'mp.snapshot',
  room: 'mp.room',
  ack: 'mp.ack',
  refused: 'mp.refused',
  /** MP-45: a reação de um jogador, repassada a todos com o número do lugar. */
  reaction: 'mp.reaction',
  /** MP-58: o delta do estado sobre o último que a sala mandou a esta conexão (protocolo 2). */
  delta: 'mp.delta',
} as const)

export type RoomClientMessageType = (typeof ROOM_CLIENT_MESSAGES)[keyof typeof ROOM_CLIENT_MESSAGES]

/** Controle de movimento do tick, com a sequência e o tick do cliente. */
export interface RoomInputMessage {
  seq: number
  tick: number
  action: string
  values: number[]
}

/** Ação confirmável. O mesmo `operationId` num reenvio é a mesma operação. */
export interface RoomCommandMessage {
  operationId: string
  expectedRevision: number
  action: string
  entityId: number | null
  values: number[]
  /** O último tick confirmado que o cliente viu (rebobinar da ação competitiva). */
  viewTick: number
}

/** MP-58: a versão do protocolo que o cliente pede (uma das que a sala disse atender). */
export interface RoomProtocolMessage {
  version: number
}

export type RoomClientMessage =
  | { type: 'mp.input'; value: RoomInputMessage }
  | { type: 'mp.command'; value: RoomCommandMessage }
  | { type: 'mp.react'; value: RoomReactionRequest }
  | { type: 'mp.protocol'; value: RoomProtocolMessage }
  | {
      type: 'mp.ready' | 'mp.start' | 'mp.pause' | 'mp.resume' | 'mp.restart' | 'mp.leave'
      value: Record<string, never>
    }

export type RoomLifecycle = 'lobby' | 'running' | 'paused' | 'closing'

/** O que cada cliente sabe da sala fora do estado do jogo: quem está, quem está pronto. */
export interface RoomInfoMessage {
  version: 1
  status: RoomLifecycle
  round: number
  minimumPlayers: number
  players: PlayerSlot[]
  ready: PlayerSlot[]
  hostSlot: PlayerSlot | null
  you: { slot: PlayerSlot; seatEpoch: number }
  /**
   * MP-58: a versão mais nova do protocolo que esta sala atende (`ROOM_PROTOCOL_VERSION`). A sala
   * antiga não manda; o cliente pede deltas (`mp.protocol`) só quando ela diz 2 ou mais.
   */
  protocol?: number
}

export interface RoomAckMessage {
  operationId: string
}

export interface RoomRefusedMessage {
  code: MultiplayerErrorCode
  operationId: string | null
}

export type RoomSnapshotMessage = ConfirmedSnapshot

/** MP-58: o delta do estado (`mp.delta`), só para quem pediu o protocolo 2. */
export type RoomDeltaMessage = SnapshotDelta

export type RoomReactionMessage = RoomReactionEvent

/**
 * Os lugares da sala para quem tem lugar nela (MP-45, `GET /v1/rooms/:id/roster`): o número, o
 * rótulo (nome para a família da sala, apelido público para quem é de fora; `null` = mostrar só o
 * número), quem abriu a sala e quem é você. Nunca o perfil de ninguém.
 */
export interface RoomRosterView {
  players: { slot: number; label: string | null; host: boolean; you: boolean }[]
}

/** O `operationId` que o kernel aceita (`native/src/session.rs`): UUID em hexadecimal minúsculo. */
export const KERNEL_OPERATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const EMPTY_TYPES = new Set<string>([
  ROOM_CLIENT_MESSAGES.ready,
  ROOM_CLIENT_MESSAGES.start,
  ROOM_CLIENT_MESSAGES.pause,
  ROOM_CLIENT_MESSAGES.resume,
  ROOM_CLIENT_MESSAGES.restart,
  ROOM_CLIENT_MESSAGES.leave,
])

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const tickNumber = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value >= 0 &&
  value <= limits.maxUint32

function exactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(value)
  return own.length === keys.length && own.every((key) => keys.includes(key))
}

/**
 * Confere a mensagem de um cliente da sala. Formato só: se a ação existe nas regras, se a vaga é
 * do cliente e se a época vale, quem decide é a sala com o estado dela.
 */
export function parseRoomClientMessage(
  type: unknown,
  payload: unknown,
): { ok: true; message: RoomClientMessage } | { ok: false } {
  if (typeof type !== 'string') return { ok: false }
  if (EMPTY_TYPES.has(type)) {
    if (payload !== undefined && !(isRecord(payload) && Object.keys(payload).length === 0))
      return { ok: false }
    return { ok: true, message: { type, value: {} } as RoomClientMessage }
  }
  if (!isRecord(payload)) return { ok: false }
  if (type === ROOM_CLIENT_MESSAGES.protocol) {
    if (
      !exactKeys(payload, ['version']) ||
      typeof payload.version !== 'number' ||
      !ROOM_ACCEPTED_PROTOCOL_VERSIONS.includes(payload.version)
    )
      return { ok: false }
    return { ok: true, message: { type, value: { version: payload.version } } }
  }
  if (type === ROOM_CLIENT_MESSAGES.react) {
    const reaction = parseRoomReactionRequest(payload)
    return reaction ? { ok: true, message: { type, value: reaction } } : { ok: false }
  }
  if (type === ROOM_CLIENT_MESSAGES.input) {
    if (!exactKeys(payload, ['seq', 'tick', 'action', 'values'])) return { ok: false }
    const parsed = parsePlayerInput(payload)
    if (!parsed.ok || !tickNumber(parsed.value.seq) || !tickNumber(parsed.value.tick))
      return { ok: false }
    return {
      ok: true,
      message: {
        type,
        value: {
          seq: parsed.value.seq,
          tick: parsed.value.tick,
          action: parsed.value.action,
          values: [...parsed.value.values],
        },
      },
    }
  }
  if (type === ROOM_CLIENT_MESSAGES.command) {
    if (
      !exactKeys(payload, [
        'operationId',
        'expectedRevision',
        'action',
        'entityId',
        'values',
        'viewTick',
      ]) ||
      !tickNumber(payload.viewTick)
    )
      return { ok: false }
    const { viewTick, ...command } = payload
    // Confere o valor cru: o resultado volta com o mesmo identificador que o cliente mandou.
    if (typeof command.operationId !== 'string' || !KERNEL_OPERATION_ID.test(command.operationId))
      return { ok: false }
    const parsed = parseRuleCommand(command)
    if (!parsed.ok || parsed.value.operationId !== command.operationId) return { ok: false }
    return {
      ok: true,
      message: {
        type,
        value: {
          operationId: parsed.value.operationId,
          expectedRevision: parsed.value.expectedRevision,
          action: parsed.value.action,
          entityId: parsed.value.entityId,
          values: [...parsed.value.values],
          viewTick: viewTick as number,
        },
      },
    }
  }
  return { ok: false }
}
