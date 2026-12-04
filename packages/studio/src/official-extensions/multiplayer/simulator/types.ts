import type {
  ConfirmedSnapshot,
  KernelEffect,
  KernelFrame,
  KernelOutcome,
  KernelSeed,
  PlayerSlot,
  PredictionRender,
  PrivateState,
  PublicState,
} from '@sistemazero/core/multiplayer'

/**
 * Contrato do simulador local da MP-32: uma sala de teste com até quatro jogadores numa máquina
 * só, com o kernel WASM real, as regras compiladas e uma rede simulada. Nada aqui abre socket,
 * chama serviço, consome vaga de hospedagem ou exige autorização: é teste local.
 *
 * Unidades e relógios:
 * - **tick**: o tick lógico do kernel, 30 por segundo (`authoritativeHz`). Cada `step()` avança
 *   exatamente um tick da autoridade e um tick de cada jogador.
 * - **rede**: milissegundos de um relógio próprio da rede simulada, que anda `1000 / 30` ms a
 *   cada tick. Atraso, variação e reenvio são medidos nele, nunca no relógio de parede.
 * - O relógio de parede só existe no navegador (`clock.ts`), para chamar `step()` 30 vezes por
 *   segundo; ele não entra no kernel.
 */

export type { PlayerSlot }

export const PLAYER_SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

/** Perfil da rede simulada de uma conexão (ida e volta usam o mesmo perfil). */
export interface NetworkProfile {
  /** Atraso de ida, em ms (0 a 1000). */
  latencyMs: number
  /** Variação máxima somada ao atraso, em ms (0 a 500). */
  jitterMs: number
  /** Chance de perder um pacote (0 a 0,5). */
  loss: number
  /** Chance de um pacote chegar duas vezes (0 a 0,5). */
  duplicate: number
  /** Chance de um controle passar na frente de outro (0 a 0,5). Só controles: ver `transport.ts`. */
  reorder: number
}

export type NetworkPresetId = 'ideal' | 'good-wifi' | 'bad-wifi' | 'unstable-mobile'

export const NETWORK_PRESETS: Readonly<Record<NetworkPresetId, NetworkProfile>> = {
  ideal: { latencyMs: 0, jitterMs: 0, loss: 0, duplicate: 0, reorder: 0 },
  'good-wifi': { latencyMs: 25, jitterMs: 10, loss: 0.01, duplicate: 0.01, reorder: 0.01 },
  'bad-wifi': { latencyMs: 90, jitterMs: 60, loss: 0.08, duplicate: 0.05, reorder: 0.1 },
  'unstable-mobile': { latencyMs: 180, jitterMs: 150, loss: 0.15, duplicate: 0.1, reorder: 0.2 },
}

export interface LocalRoomConfig {
  /** O artefato de regras compilado (validado pelo kernel e por `validateRules`). */
  rules: unknown
  /** O kernel WASM real; o hash é conferido por `createSimulation` antes de instanciar. */
  kernel: { bytes: Uint8Array; hash: string }
  /** Mínimo de jogadores para começar (2, 3 ou 4). Padrão: 2. */
  minimumPlayers?: 2 | 3 | 4
  /** Semente do kernel. Sem ela, é sorteada com `crypto.getRandomValues` e nunca sai da sala. */
  seed?: KernelSeed
  /** UUID da simulação (minúsculo). Sem ele, `crypto.randomUUID()`. */
  simulationId?: string
  /** Perfil inicial de todas as conexões. Padrão: `ideal`. */
  network?: NetworkProfile
  /** Semente da rede simulada: a mesma semente repete a mesma rede. */
  networkSeed?: number
  /** Guarda os frames entregues ao kernel (prova de paridade). Limite: `JOURNAL_LIMIT`. */
  recordJournal?: boolean
}

/** Teto do diário de frames guardado; acima disso os mais antigos saem e `truncated` liga. */
export const JOURNAL_LIMIT = 20_000

/** Owner-captured participation. The Worker checks both fields before any execution command. */
export interface LocalRoomParticipation {
  readonly generation: number
  readonly seatEpoch: number
}

export type LocalRoomStatus = 'lobby' | 'running' | 'paused' | 'failed' | 'disposed'

export type LocalRoomErrorCode =
  | 'INVALID_SLOT'
  | 'ROOM_FULL'
  | 'ALREADY_JOINED'
  | 'NOT_JOINED'
  | 'NOT_ENOUGH_PLAYERS'
  | 'INVALID_INPUT'
  | 'INVALID_NETWORK'
  | 'INPUT_QUEUE_FULL'
  | 'COMMAND_QUEUE_FULL'
  | 'WRONG_STATUS'
  | 'PAUSED'
  | 'STALE_VIEW'
  | 'DISPOSED'
  | 'FAILED'

export class LocalRoomError extends Error {
  constructor(
    readonly code: LocalRoomErrorCode,
    message: string = code,
  ) {
    super(message)
    this.name = 'LocalRoomError'
  }
}

/** Uma ação confirmável pedida por um jogador. `operationId` e revisão podem vir do chamador. */
export interface LocalActionRequest {
  action: string
  values?: readonly number[]
  entityId?: number | null
  /** UUID minúsculo; sem ele, `crypto.randomUUID()`. Reenvios usam sempre o mesmo. */
  operationId?: string
  /** Revisão que o jogador viu; sem ela, a do último estado confirmado da visão. */
  expectedRevision?: number
}

/** Situação de uma ação confirmável, do ponto de vista do jogador que pediu. */
export interface LocalActionStatus {
  operationId: string
  action: string
  /** `pending` até chegar o resultado do kernel; o primeiro resultado vale. */
  state: 'pending' | 'accepted' | 'refused'
  code: string | null
  attempts: number
}

/**
 * O que um jogador enxerga: só a projeção da própria vaga. Nunca contém o frame autoritativo,
 * checkpoint, seed, diagnósticos nem o estado privado de outra vaga.
 */
export interface PlayerViewState {
  slot: PlayerSlot
  seatEpoch: number
  /** Tick do relógio deste jogador. */
  tick: number
  connected: boolean
  /** Esperando um estado confirmado novo para voltar a prever (histórico cheio ou fila cheia). */
  needsResync: boolean
  confirmed: { publicState: PublicState; privateState: PrivateState } | null
  render: PredictionRender | null
  /** Os efeitos confirmados mais recentes (no máximo `VIEW_EFFECT_LIMIT`), sem repetição. */
  effects: readonly KernelEffect[]
  /** Os resultados mais recentes dos próprios controles e ações. */
  outcomes: readonly KernelOutcome[]
  actions: readonly LocalActionStatus[]
  network: NetworkProfile
}

export const VIEW_EFFECT_LIMIT = 50
export const CONFIRMATION_SUBSCRIBER_LIMIT = 16
export const CONFIRMATION_CLOSE_REASONS = [
  'left',
  'replaced',
  'disposed',
  'failed',
  'observer',
  'runtime-budget',
] as const
export type ConfirmationCloseReason = (typeof CONFIRMATION_CLOSE_REASONS)[number]
export const VIEW_OUTCOME_LIMIT = 50
export const VIEW_ACTION_LIMIT = 32

/**
 * O formato estreito que a ponte real da MP-21 vai oferecer a um jogo (`HostBridge`:
 * `sendInput`, `sendAction`, `subscribeState`, `leave`). Aqui ele só é declarado, para a visão
 * local ter o mesmo formato. Não existe ligação com as prévias: isso é das MP-21/22.
 */
export interface LocalPlayerBridge {
  sendInput(input: { action: string; values?: readonly number[] }): void
  sendAction(request: LocalActionRequest): string
  subscribeState(listener: (state: PlayerViewState) => void): () => void
  leave(): Promise<void>
}

export interface PlayerView extends LocalPlayerBridge {
  readonly slot: PlayerSlot
  current(): PlayerViewState
  /** O mesmo que `subscribeState`. */
  subscribe(listener: (state: PlayerViewState) => void): () => void
  /** Host-only delivery of complete accepted recipient snapshots, independent of the UI summary. */
  subscribeConfirmations(
    listener: (snapshot: ConfirmedSnapshot) => void,
    onClose: (reason: ConfirmationCloseReason) => void,
  ): () => void
}

export interface LocalRoomStats {
  status: LocalRoomStatus
  /** Sobe a cada `reset()`; visões e retornos de uma geração anterior são ignorados. */
  generation: number
  tick: number
  finished: boolean
  winner: PlayerSlot | null
  players: readonly PlayerSlot[]
  /** Quem pediu para entrar e ainda espera a janela de admissão do kernel. */
  pendingJoins: readonly PlayerSlot[]
  /** Instâncias WASM vivas (autoridade + uma previsão por jogador). */
  liveKernelInstances: number
  failure: string | null
  queues: {
    inputs: Readonly<Record<PlayerSlot, number>>
    commands: number
    pendingActions: number
    downlinkMessages: Readonly<Record<PlayerSlot, number>>
    downlinkBytes: Readonly<Record<PlayerSlot, number>>
  }
  network: {
    sent: number
    delivered: number
    lost: number
    duplicated: number
    reordered: number
    staleInputs: number
    refused: number
  }
  journal: { frames: number; truncated: boolean }
}

export interface LocalRoomController {
  readonly status: LocalRoomStatus
  join(slot: number): Promise<void>
  leave(slot: number): Promise<void>
  start(): Promise<void>
  injectNetwork(profile: NetworkProfile, slot?: number): void
  step(ticks?: number): Promise<void>
  pause(): void
  resume(): void
  reset(): Promise<void>
  dispose(): Promise<void>
  view(slot: number): PlayerView
  stats(): LocalRoomStats
  /** Frames entregues ao kernel nesta geração (só com `recordJournal`). */
  journal(): readonly KernelFrame[]
}
