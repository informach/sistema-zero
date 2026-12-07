import {
  type ConfirmedSnapshot,
  canonicalRulesBytes,
  decodeActionValues,
  type KernelCommand,
  type KernelEffect,
  type KernelEvent,
  type KernelFrame,
  type KernelInput,
  type KernelOutcome,
  type KernelSeed,
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
  type PredictionRender,
  type PublicState,
  parsePlayerInput,
  parseRuleCommand,
  validateRules,
} from '@sistemazero/core/multiplayer'
import {
  createPredictionSession,
  PredictionError,
  type PredictionSession,
} from '@sistemazero/multiplayer-client/prediction'
import { createRecipientSnapshot } from '@sistemazero/multiplayer-sim/recipient'
import {
  createSimulation,
  SimulationError,
  type SimulationSession,
  type SimulationStepResult,
} from '@sistemazero/multiplayer-sim/session'
import {
  captureKernelSupervision,
  type KernelSupervision,
} from '@sistemazero/multiplayer-sim/supervision'
import { createVirtualNetwork, type UplinkCommand, type VirtualNetwork } from './transport'
import {
  CONFIRMATION_SUBSCRIBER_LIMIT,
  type ConfirmationCloseReason,
  JOURNAL_LIMIT,
  type LocalActionRequest,
  type LocalActionStatus,
  type LocalRoomConfig,
  type LocalRoomController,
  LocalRoomError,
  type LocalRoomStats,
  type LocalRoomStatus,
  NETWORK_PRESETS,
  type NetworkProfile,
  PLAYER_SLOTS,
  type PlayerView,
  type PlayerViewState,
  VIEW_ACTION_LIMIT,
  VIEW_EFFECT_LIMIT,
  VIEW_OUTCOME_LIMIT,
} from './types'

/**
 * A sala local da MP-32: o lado confiável. Ele tem a autoridade (o kernel WASM real), monta o
 * frame canônico de cada tick, gera a projeção de cada vaga com `createRecipientSnapshot` e a
 * entrega pela rede simulada à previsão de cada jogador (`createPredictionSession`). Física,
 * regras e previsão são as do kernel: nada é reimplementado aqui.
 *
 * Regras do kernel que a sala respeita ao montar o frame (`native/src/session.rs`):
 * - no máximo um controle por vaga, o de maior `seq` que chegou, dentro da janela de 60 ticks;
 * - comandos com cursor global e sequencial, na ordem de chegada (a revisão esperada vem do
 *   jogador; o kernel recusa a desatualizada e deduplica `operationId` nos 256 recentes);
 * - eventos de entrada, saída e fim de vez na ordem em que a sala os decide, com a época certa.
 *
 * O que NÃO existe aqui: sala real, assinatura, convite, slot de hospedagem, rede de verdade,
 * nem confirmação durável de ação (a deduplicação vale só pelo cache de 256 do kernel).
 */

/** Espera, no relógio da rede, antes de reenviar uma ação sem resposta (mesmo `operationId`). */
export const ACTION_RETRY_MS = 1500
/** Janela de rebobinar autorizada pelo broker (200 ms = 6 ticks). */
export const REWIND_WINDOW_TICKS = Math.floor(
  (limits.competitiveRewindMs * limits.authoritativeHz) / 1000,
)
const INPUT_WINDOW_TICKS = limits.authoritativeHz * 2
const PROCESS_GENERATION = 1
/** Teto de comandos num frame do kernel (`KernelFrame.commands`, maxItems 32). */
export const FRAME_COMMAND_LIMIT = 32
/** O `operationId` que o kernel aceita (`native/src/session.rs`, `uuid`): hexadecimal minúsculo. */
const KERNEL_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

const decoder = new TextDecoder()
const readState = (bytes: Uint8Array): PublicState => JSON.parse(decoder.decode(bytes))

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice())
  return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
}

function randomSeed(): KernelSeed {
  const words = crypto.getRandomValues(new Uint32Array(12))
  return {
    public: [words[0]!, words[1]!, words[2]!, words[3]!],
    private: [
      words[4]!,
      words[5]!,
      words[6]!,
      words[7]!,
      words[8]!,
      words[9]!,
      words[10]!,
      words[11]!,
    ],
  }
}

function slotOf(value: number): PlayerSlot {
  if (!PLAYER_SLOTS.includes(value as PlayerSlot))
    throw new LocalRoomError('INVALID_SLOT', 'A vaga precisa ser 1, 2, 3 ou 4.')
  return value as PlayerSlot
}

const pushBounded = <T>(list: T[], items: readonly T[], max: number) => {
  list.push(...items)
  if (list.length > max) list.splice(0, list.length - max)
}

interface ActionRecord {
  status: LocalActionStatus
  message: UplinkCommand
  lastSentAt: number
}

interface ConfirmationObserver {
  listener: (snapshot: ConfirmedSnapshot) => void
  onClose: (reason: ConfirmationCloseReason) => void
}

interface Seat {
  slot: PlayerSlot
  seatEpoch: number
  retired: boolean
  prediction: PredictionSession | null
  latest: ConfirmedSnapshot | null
  clientTick: number
  pendingInput: { action: string; values: readonly number[] } | null
  effects: KernelEffect[]
  outcomes: KernelOutcome[]
  actions: Map<string, ActionRecord>
  listeners: Set<(state: PlayerViewState) => void>
  confirmationListeners: Set<ConfirmationObserver>
  needsResync: boolean
  /** A previsão está sendo criada fora do passo (compilar o kernel leva mais que um tick). */
  connecting: boolean
}

export async function createLocalRoom(
  config: LocalRoomConfig,
  observer?: KernelSupervision,
): Promise<LocalRoomController> {
  const supervision = captureKernelSupervision(observer)
  const rules = validateRules(config.rules)
  if (!rules.ok)
    throw new LocalRoomError('INVALID_INPUT', 'As regras não passaram na conferência do kernel.')
  if (!(config.kernel?.bytes instanceof Uint8Array) || typeof config.kernel.hash !== 'string')
    throw new LocalRoomError('INVALID_INPUT', 'Falta o kernel do Multiplayer.')
  if ((await sha256(config.kernel.bytes)) !== config.kernel.hash)
    throw new LocalRoomError('INVALID_INPUT', 'O kernel não confere com o hash informado.')
  const rulesHash = await sha256(canonicalRulesBytes(rules.value))
  const minimumPlayers = config.minimumPlayers ?? 2
  if (![2, 3, 4].includes(minimumPlayers))
    throw new LocalRoomError('INVALID_INPUT', 'O mínimo de jogadores é 2, 3 ou 4.')
  const seed = config.seed ?? randomSeed()
  const simulationId = config.simulationId ?? crypto.randomUUID()
  const baseProfile = config.network ?? NETWORK_PRESETS.ideal
  const networkSeed = config.networkSeed ?? 0x5a17

  let status: LocalRoomStatus = 'lobby'
  let generation = 1
  let failure: string | null = null
  let network: VirtualNetwork = createVirtualNetwork({ seed: networkSeed, profile: baseProfile })
  const roster = new Set<PlayerSlot>()
  const pendingJoins = new Set<PlayerSlot>()
  const pendingLeaves = new Set<PlayerSlot>()
  const seats = new Map<PlayerSlot, Seat>()
  let sim: SimulationSession | null = null
  let state: PublicState | null = null
  let cursor = 0
  let lastServerSeq = new Map<PlayerSlot, number>()
  /** Ações que chegaram à autoridade além do teto de um frame: entram nos próximos, em ordem. */
  let backlog: UplinkCommand[] = []
  /** Perfis de rede escolhidos por vaga; sobrevivem ao recomeço da rodada. */
  const profiles = new Map<PlayerSlot, NetworkProfile>()
  let lastTimeout: string | null = null
  /**
   * Época de cada vaga. O estado público só lista as vagas ocupadas, então a sala (o anfitrião
   * confiável) guarda a das vazias: começa em 1 e sobe a cada saída aceita, como no kernel.
   */
  let epochs = new Map<PlayerSlot, number>(PLAYER_SLOTS.map((slot) => [slot, 1]))
  let staleInputs = 0
  let refused = 0
  let journal: KernelFrame[] = []
  let truncated = false
  let chain: Promise<unknown> = Promise.resolve()

  /** Uma operação por vez: o kernel não aceita chamada reentrante. */
  function serialized<T>(task: () => Promise<T>): Promise<T> {
    const run = chain.then(task, task)
    chain = run.catch(() => undefined)
    return run
  }

  function alive() {
    if (status === 'disposed')
      throw new LocalRoomError('DISPOSED', 'A sala de teste foi encerrada.')
  }

  function liveInstances(): number {
    let count = sim && !sim.disposed ? 1 : 0
    for (const seat of seats.values()) if (seat.prediction) count++
    return count
  }

  function disposeInstances() {
    for (const seat of seats.values()) {
      seat.prediction?.dispose()
      seat.prediction = null
    }
    sim?.dispose()
    sim = null
  }

  function fail(error: unknown) {
    if (status === 'disposed') return
    failure =
      error instanceof SimulationError || error instanceof PredictionError
        ? error.code
        : error instanceof Error
          ? error.message
          : String(error)
    status = 'failed'
    for (const seat of seats.values()) closeConfirmations(seat, 'failed')
    disposeInstances()
    notifyAll()
  }

  function newSeat(slot: PlayerSlot, seatEpoch: number): Seat {
    return {
      slot,
      seatEpoch,
      retired: false,
      prediction: null,
      latest: null,
      clientTick: 0,
      pendingInput: null,
      effects: [],
      outcomes: [],
      actions: new Map(),
      listeners: new Set(),
      confirmationListeners: new Set(),
      needsResync: false,
      connecting: false,
    }
  }

  function viewState(seat: Seat): PlayerViewState {
    let render: PredictionRender | null = null
    if (seat.prediction && !seat.needsResync)
      render = JSON.parse(decoder.decode(seat.prediction.sampleRender(1)))
    return structuredClone({
      slot: seat.slot,
      seatEpoch: seat.seatEpoch,
      tick: seat.clientTick,
      connected: seat.prediction !== null,
      needsResync: seat.needsResync,
      confirmed: seat.latest
        ? { publicState: seat.latest.publicState, privateState: seat.latest.privateState }
        : null,
      render,
      effects: seat.effects,
      outcomes: seat.outcomes,
      actions: [...seat.actions.values()].map((record) => record.status).slice(-VIEW_ACTION_LIMIT),
      network: network.profile(seat.slot),
    })
  }

  function notify(seat: Seat) {
    if (!seat.listeners.size) return
    const snapshot = viewState(seat)
    for (const listener of [...seat.listeners]) {
      // Um assinante que sai durante a notificação não recebe mais nada.
      if (seat.listeners.has(listener)) listener(snapshot)
    }
  }

  function notifyAll() {
    for (const seat of seats.values()) notify(seat)
  }

  function closeConfirmation(observer: ConfirmationObserver, reason: ConfirmationCloseReason) {
    try {
      observer.onClose(reason)
    } catch {
      console.warn('[multiplayer-simulator] o encerramento de uma assinatura parou')
    }
  }

  function closeConfirmations(seat: Seat, reason: ConfirmationCloseReason) {
    const observers = [...seat.confirmationListeners]
    seat.confirmationListeners.clear()
    for (const observer of observers) closeConfirmation(observer, reason)
  }

  function notifyConfirmation(seat: Seat, snapshot: ConfirmedSnapshot) {
    for (const observer of [...seat.confirmationListeners]) {
      if (
        status === 'disposed' ||
        status === 'failed' ||
        seat.retired ||
        seats.get(seat.slot) !== seat
      )
        return
      if (!seat.confirmationListeners.has(observer)) continue
      try {
        observer.listener(structuredClone(snapshot))
      } catch {
        if (seat.confirmationListeners.delete(observer)) closeConfirmation(observer, 'observer')
      }
    }
  }

  function recipient(result: SimulationStepResult, seat: Seat): ConfirmedSnapshot {
    return createRecipientSnapshot(result, {
      simulationId,
      processGeneration: PROCESS_GENERATION,
      kernelHash: config.kernel.hash,
      rulesHash,
      playerSlot: seat.slot,
      seatEpoch: seat.seatEpoch,
    })
  }

  async function connect(seat: Seat, first: ConfirmedSnapshot, gen: number) {
    const prediction = await createPredictionSession(
      {
        rules: config.rules,
        kernelBytes: config.kernel.bytes,
        kernelHash: config.kernel.hash,
        simulationId,
        playerSlot: seat.slot,
        seatEpoch: seat.seatEpoch,
        initial: first,
      },
      supervision,
    )
    if (gen !== generation || seats.get(seat.slot) !== seat) {
      prediction.dispose()
      return
    }
    prediction.drainConfirmedEffects()
    seat.prediction = prediction
    seat.latest = first
    seat.clientTick = first.publicState.tick
    notifyConfirmation(seat, first)
  }

  /**
   * Cria a previsão de uma vaga fora do passo: compilar o kernel leva mais que o prazo de um tick,
   * e quem entra no meio da partida não pode atrasar os outros. Até ficar pronta, a vaga não
   * manda controle nem recebe estado; depois, recebe o próximo estado confirmado normalmente.
   */
  function connectLater(seat: Seat, first: ConfirmedSnapshot, gen: number) {
    seat.connecting = true
    connect(seat, first, gen)
      .catch((error) => {
        if (gen === generation && seats.get(seat.slot) === seat) fail(error)
      })
      .finally(() => {
        seat.connecting = false
        if (gen === generation && seats.get(seat.slot) === seat) notify(seat)
      })
  }

  /** O controle ou a ação existe nas regras, é de entrada e tem os valores no formato delas. */
  function validAction(action: string, values: readonly number[]): boolean {
    const definition = rules.ok
      ? rules.value.actions.find((item) => item.id === action && item.trigger === 'input')
      : undefined
    return definition !== undefined && decodeActionValues(definition.arguments, values).ok
  }

  function commandQueued(message: UplinkCommand): boolean {
    const { slot, seatEpoch, command } = message
    return (
      network.hasCommand(slot, seatEpoch, command.operationId) ||
      backlog.some(
        (item) =>
          item.slot === slot &&
          item.seatEpoch === seatEpoch &&
          item.command.operationId === command.operationId,
      )
    )
  }

  function epochOf(slot: PlayerSlot): number {
    return (
      state?.seatEpochs.find((item) => item.playerSlot === slot)?.epoch ?? epochs.get(slot) ?? 1
    )
  }

  /** O que cada jogador manda neste tick: o controle do tick e as ações sem resposta. */
  function clientsSend(tick: number) {
    for (const seat of seats.values()) {
      if (!seat.prediction) continue
      seat.clientTick = tick
      const wanted = seat.pendingInput
      seat.pendingInput = null
      if (wanted) {
        const input: KernelInput = {
          playerSlot: seat.slot,
          seatEpoch: seat.seatEpoch,
          seq: tick,
          tick,
          action: wanted.action,
          values: [...wanted.values],
        }
        try {
          network.sendInput(seat.slot, input)
        } catch (error) {
          if (!(error instanceof LocalRoomError)) throw error
          refused++
        }
        predict(seat, tick, input)
      } else {
        predict(seat, tick, null)
      }
      for (const record of seat.actions.values()) {
        if (record.status.state !== 'pending') continue
        if (network.now - record.lastSentAt < ACTION_RETRY_MS) continue
        if (commandQueued(record.message)) continue
        record.status.attempts++
        record.lastSentAt = network.now
        network.sendCommand(record.message)
      }
    }
  }

  /** Avança a previsão do jogador até o tick, com o controle dele quando houver. */
  function predict(seat: Seat, tick: number, input: KernelInput | null) {
    const prediction = seat.prediction
    if (!prediction || seat.needsResync) return
    try {
      // Depois de esperar um estado novo, a previsão pode ter ficado para trás.
      if (prediction.nextInputTick < tick) prediction.advanceTo(tick - 1)
      if (input && prediction.nextInputTick === tick) prediction.queueInput(input)
      else if (prediction.nextInputTick <= tick) prediction.advanceTo(tick)
    } catch (error) {
      if (error instanceof PredictionError && error.code === 'PREDICTION_RESYNC_REQUIRED') {
        // O histórico de 2 s encheu: o jogador espera o próximo estado confirmado.
        seat.needsResync = true
        return
      }
      // A previsão é do jogador, não da sala: se ela quebrar, só esta vaga recomeça a prever a
      // partir do próximo estado confirmado. A autoridade e os outros jogadores seguem.
      console.error('[multiplayer-simulator] a previsão do jogador parou', error)
      seat.prediction?.dispose()
      seat.prediction = null
      seat.needsResync = true
      closeConfirmations(seat, 'failed')
    }
  }

  /** O frame canônico do tick: ordem do kernel, nunca a ordem de chegada da rede. */
  function buildFrame(tick: number): KernelFrame {
    const current = state!
    const players = new Set(current.players)
    const inputs = new Map<PlayerSlot, KernelInput>()
    const commands: KernelCommand[] = []
    for (const message of network.takeUplink()) {
      if (message.kind === 'input') {
        const { input } = message
        const valid =
          players.has(input.playerSlot) &&
          input.seatEpoch === epochOf(input.playerSlot) &&
          input.tick <= tick &&
          tick - input.tick <= INPUT_WINDOW_TICKS &&
          input.seq > (lastServerSeq.get(input.playerSlot) ?? -1)
        const chosen = inputs.get(input.playerSlot)
        if (!valid || (chosen && chosen.seq >= input.seq)) {
          staleInputs++
          continue
        }
        if (chosen) staleInputs++
        inputs.set(input.playerSlot, input)
        continue
      }
      backlog.push(message)
    }
    // Teto do frame: o que passar fica para os próximos ticks, na ordem de chegada.
    for (const message of backlog.splice(0, FRAME_COMMAND_LIMIT)) {
      if (!players.has(message.slot) || message.seatEpoch !== epochOf(message.slot)) continue
      cursor++
      commands.push({
        playerSlot: message.slot,
        seatEpoch: message.seatEpoch,
        cursor,
        operationId: message.command.operationId,
        expectedRevision: message.command.expectedRevision,
        action: message.command.action,
        entityId: message.command.entityId,
        values: [...message.command.values],
        authorizedRewindTick:
          current.mode === 'competitive-action'
            ? Math.max(
                current.phaseStartedTick,
                tick - REWIND_WINDOW_TICKS,
                Math.min(message.viewTick, tick),
              )
            : null,
      })
    }
    for (const input of inputs.values()) lastServerSeq.set(input.playerSlot, input.seq)
    const events: KernelEvent[] = []
    const after = new Set(players)
    for (const slot of [...pendingLeaves].sort()) {
      if (!after.has(slot)) continue
      events.push({ kind: 'player-left', playerSlot: slot, seatEpoch: epochOf(slot) })
      after.delete(slot)
    }
    for (const slot of [...pendingJoins].sort()) {
      if (after.has(slot) || events.length >= 8) continue
      events.push({ kind: 'player-joined', playerSlot: slot, seatEpoch: epochOf(slot) })
      after.add(slot)
    }
    const deadline = current.turnDeadlineTick
    if (
      deadline !== null &&
      tick >= deadline &&
      current.currentPlayer !== null &&
      current.roundReady &&
      !current.finished &&
      after.has(current.currentPlayer) &&
      lastTimeout !== `${deadline}:${current.revision}`
    ) {
      // O relógio da vez é da sala (o kernel não lê relógio): fim de vez é um evento explícito.
      lastTimeout = `${deadline}:${current.revision}`
      events.push({
        kind: 'turn-timeout',
        playerSlot: current.currentPlayer,
        seatEpoch: epochOf(current.currentPlayer),
        expectedRevision: current.revision,
        deadlineTick: deadline,
      })
    }
    const host =
      current.hostSlot !== null && after.has(current.hostSlot)
        ? current.hostSlot
        : ([...after].sort()[0] ?? current.hostSlot ?? 1)
    return {
      version: 1,
      tick,
      hostSlot: host,
      inputs: [...inputs.values()].sort((a, b) => a.playerSlot - b.playerSlot),
      commands,
      events,
    }
  }

  function remember(frame: KernelFrame) {
    if (!config.recordJournal) return
    journal.push(frame)
    if (journal.length > JOURNAL_LIMIT) {
      journal.splice(0, journal.length - JOURNAL_LIMIT)
      truncated = true
    }
  }

  /** Aplica o resultado dos eventos: quem saiu sai, quem entrou ganha visão; pendente espera. */
  function settleEvents(result: SimulationStepResult, gen: number) {
    for (const outcome of result.eventOutcomes) {
      if (outcome.kind === 'player-left' && outcome.accepted) {
        epochs.set(outcome.playerSlot, outcome.seatEpoch + 1)
        pendingLeaves.delete(outcome.playerSlot)
        roster.delete(outcome.playerSlot)
        const seat = seats.get(outcome.playerSlot)
        if (seat) {
          seat.prediction?.dispose()
          seat.prediction = null
          network.dropSlot(seat.slot)
          seat.retired = true
          closeConfirmations(seat, 'left')
          notify(seat)
          seat.listeners.clear()
          seats.delete(seat.slot)
        }
        lastServerSeq.delete(outcome.playerSlot)
        backlog = backlog.filter((message) => message.slot !== outcome.playerSlot)
      }
      if (outcome.kind === 'player-joined') {
        if (outcome.accepted) {
          pendingJoins.delete(outcome.playerSlot)
          roster.add(outcome.playerSlot)
          const seat = newSeat(outcome.playerSlot, outcome.seatEpoch)
          seats.set(seat.slot, seat)
          connectLater(seat, recipient(result, seat), gen)
        } else if (outcome.code !== 'ADMISSION_PENDING') {
          // Recusa definitiva (não é a janela de admissão): o pedido sai da fila.
          pendingJoins.delete(outcome.playerSlot)
          refused++
        }
      }
      if (outcome.kind === 'player-left' && !outcome.accepted)
        pendingLeaves.delete(outcome.playerSlot)
    }
  }

  /** Entrega o que chegou a cada jogador: estado confirmado, efeitos e resultados. */
  function clientsReceive() {
    for (const seat of seats.values()) {
      if (!seat.prediction) {
        // Previsão quebrada: recomeça a partir do estado confirmado mais novo que chegou.
        const arrived = network.takeDownlink(seat.slot).at(-1)
        if (arrived && !seat.connecting) connectLater(seat, arrived, generation)
        continue
      }
      for (const snapshot of network.takeDownlink(seat.slot)) {
        const before = seat.latest?.publicState.tick ?? -1
        seat.prediction.acceptConfirmed(snapshot)
        if (snapshot.publicState.tick <= before) continue // duplicata ou atraso: já visto
        seat.latest = snapshot
        seat.needsResync = false
        pushBounded(seat.effects, seat.prediction.drainConfirmedEffects(), VIEW_EFFECT_LIMIT)
        pushBounded(seat.outcomes, snapshot.outcomes, VIEW_OUTCOME_LIMIT)
        for (const outcome of snapshot.outcomes) {
          const record = outcome.operationId ? seat.actions.get(outcome.operationId) : undefined
          if (record?.status.state !== 'pending') continue // o primeiro resultado vale
          record.status.state = outcome.accepted ? 'accepted' : 'refused'
          record.status.code = outcome.code
        }
        notifyConfirmation(seat, snapshot)
      }
      if (seat.actions.size > VIEW_ACTION_LIMIT) {
        for (const [id, record] of seat.actions) {
          if (seat.actions.size <= VIEW_ACTION_LIMIT) break
          if (record.status.state !== 'pending') seat.actions.delete(id)
        }
      }
    }
  }

  async function tickOnce(gen: number) {
    const tick = state!.tick + 1
    network.advanceTick()
    clientsSend(tick)
    const frame = buildFrame(tick)
    const result = sim!.stepFrame(frame)
    remember(frame)
    state = readState(result.publicState)
    settleEvents(result, gen)
    if (gen !== generation) return
    for (const seat of seats.values()) {
      if (seat.connecting || !result.privateStates.has(seat.slot)) continue
      if (!seat.prediction && !seat.needsResync) continue
      if (!network.sendSnapshot(seat.slot, recipient(result, seat))) {
        seat.needsResync = true
        closeConfirmations(seat, 'runtime-budget')
      }
    }
    clientsReceive()
  }

  function pendingActions(): number {
    let count = 0
    for (const seat of seats.values())
      for (const record of seat.actions.values()) if (record.status.state === 'pending') count++
    return count
  }

  function seatFor(slot: PlayerSlot, gen: number, binding: Seat): Seat {
    alive()
    const seat = seats.get(slot)
    if (gen !== generation || seat !== binding || seat.retired)
      throw new LocalRoomError('STALE_VIEW', 'Esta visão é de uma participação anterior.')
    return seat
  }

  function leaveSlot(slot: PlayerSlot, participation?: { generation: number; seat: Seat }) {
    alive()
    return serialized(async () => {
      alive()
      if (participation) seatFor(slot, participation.generation, participation.seat)
      if (pendingJoins.delete(slot)) return
      if (!roster.has(slot))
        throw new LocalRoomError('NOT_JOINED', 'Este jogador não está na sala.')
      if (status === 'lobby' || status === 'failed') roster.delete(slot)
      else pendingLeaves.add(slot)
    })
  }

  function makeView(slot: PlayerSlot, gen: number): PlayerView {
    // A capability belongs to this occupation, not just to a reusable slot number.
    const binding = seats.get(slot)!
    const subscribe = (listener: (state: PlayerViewState) => void) => {
      const seat = seatFor(slot, gen, binding)
      seat.listeners.add(listener)
      return () => {
        seat.listeners.delete(listener)
      }
    }
    return {
      slot,
      current: () => viewState(seatFor(slot, gen, binding)),
      subscribe,
      subscribeState: subscribe,
      subscribeConfirmations(listener, onClose) {
        const seat = seatFor(slot, gen, binding)
        if (!seat.prediction || seat.needsResync || seat.connecting)
          throw new LocalRoomError(
            'WRONG_STATUS',
            'Aguarde a confirmação atual da partida antes de abrir esta execução.',
          )
        if (
          typeof listener !== 'function' ||
          typeof onClose !== 'function' ||
          seat.confirmationListeners.size >= CONFIRMATION_SUBSCRIBER_LIMIT ||
          status === 'failed'
        )
          throw new LocalRoomError(
            'INVALID_INPUT',
            'Não foi possível acompanhar as confirmações desta execução.',
          )
        const observer = { listener, onClose }
        seat.confirmationListeners.add(observer)
        if (seat.latest) {
          try {
            listener(structuredClone(seat.latest))
          } catch {
            if (seat.confirmationListeners.delete(observer)) closeConfirmation(observer, 'observer')
          }
        }
        return () => {
          seat.confirmationListeners.delete(observer)
        }
      },
      sendInput(input) {
        const seat = seatFor(slot, gen, binding)
        // Pausada, a sala só não avança: o movimento fica como o último pedido para o próximo tick
        // (o mesmo "último vale" de sempre). Um controle a caminho quando a pausa entra não é erro.
        if ((status !== 'running' && status !== 'paused') || !seat.prediction)
          throw new LocalRoomError('WRONG_STATUS', 'A partida ainda não começou para este jogador.')
        const values = [...(input.values ?? [])]
        if (
          !parsePlayerInput({ seq: 1, tick: 1, action: input.action, values }).ok ||
          !validAction(input.action, values)
        )
          throw new LocalRoomError('INVALID_INPUT', 'Controle fora do formato das regras.')
        if (network.queuedInputs(slot) >= limits.maxQueuedInputsPerPlayer)
          throw new LocalRoomError(
            'INPUT_QUEUE_FULL',
            `O jogador ${slot} já tem ${limits.maxQueuedInputsPerPlayer} controles a caminho.`,
          )
        // Um controle de movimento por tick: o último pedido no tick vale.
        seat.pendingInput = { action: input.action, values }
      },
      sendAction(request: LocalActionRequest) {
        const seat = seatFor(slot, gen, binding)
        // Pausada, a ação entra na mesma fila de sempre e espera o próximo tick. Fila, e não só a
        // última: cada ação é um comando confirmável que conta (marcar, passar), e descartar uma
        // perderia o aperto da criança. O limite é o da sala (`maxPendingCommandsPerRoom`).
        if ((status !== 'running' && status !== 'paused') || !seat.prediction)
          throw new LocalRoomError('WRONG_STATUS', 'A partida ainda não começou para este jogador.')
        const operationId = request.operationId ?? crypto.randomUUID()
        const known = seat.actions.get(operationId)
        const command = {
          operationId,
          expectedRevision:
            request.expectedRevision ??
            known?.message.command.expectedRevision ??
            seat.latest?.publicState.revision ??
            0,
          action: request.action,
          entityId: request.entityId ?? null,
          values: [...(request.values ?? [])],
        }
        if (
          !parseRuleCommand(command).ok ||
          !KERNEL_UUID.test(command.operationId) ||
          !validAction(command.action, command.values)
        )
          throw new LocalRoomError('INVALID_INPUT', 'Ação fora do formato das regras.')
        if (known) {
          const original = known.message.command
          if (
            command.action !== original.action ||
            command.entityId !== original.entityId ||
            command.values.length !== original.values.length ||
            command.values.some((value, index) => value !== original.values[index])
          )
            throw new LocalRoomError('INVALID_INPUT', 'Um reenvio precisa manter a mesma ação.')
        }
        if (!known && pendingActions() >= limits.maxPendingCommandsPerRoom)
          throw new LocalRoomError(
            'COMMAND_QUEUE_FULL',
            `A sala já tem ${limits.maxPendingCommandsPerRoom} ações esperando resposta.`,
          )
        // The action payload is immutable. An explicitly refreshed revision is
        // an observation/precondition, not a different business operation.
        const message: UplinkCommand = {
          kind: 'command',
          slot,
          seatEpoch: seat.seatEpoch,
          command,
          viewTick: seat.latest?.publicState.tick ?? 0,
        }
        const record: ActionRecord = known ?? {
          status: {
            operationId: command.operationId,
            action: command.action,
            state: 'pending',
            code: null,
            attempts: 0,
          },
          message,
          lastSentAt: network.now,
        }
        record.message = message
        seat.actions.set(command.operationId, record)
        // Only one logical request may wait in the transport/backlog. Simulated
        // wire duplicates still reach the kernel, which keeps its own finite dedupe.
        if (!commandQueued(message)) {
          record.status.attempts++
          record.lastSentAt = network.now
          network.sendCommand(message)
        }
        return command.operationId
      },
      leave: () => leaveSlot(slot, { generation: gen, seat: binding }),
    }
  }

  function stats(): LocalRoomStats {
    const bySlot = <T>(value: (slot: PlayerSlot) => T) =>
      Object.fromEntries(PLAYER_SLOTS.map((slot) => [slot, value(slot)])) as Record<PlayerSlot, T>
    const counters = network.counters
    return {
      status,
      generation,
      tick: state?.tick ?? 0,
      finished: state?.finished ?? false,
      winner: state?.winner ?? null,
      players: state ? [...state.players] : [...roster].sort(),
      pendingJoins: [...pendingJoins].sort(),
      liveKernelInstances: liveInstances(),
      failure,
      queues: {
        inputs: bySlot((slot) => network.queuedInputs(slot)),
        commands: network.queuedCommands() + backlog.length,
        pendingActions: pendingActions(),
        downlinkMessages: bySlot((slot) => network.downlink(slot).messages),
        downlinkBytes: bySlot((slot) => network.downlink(slot).bytes),
      },
      network: { ...counters, staleInputs, refused },
      journal: { frames: journal.length, truncated },
    }
  }

  function clearRound() {
    disposeInstances()
    for (const seat of seats.values()) {
      seat.listeners.clear()
      closeConfirmations(seat, status === 'disposed' ? 'disposed' : 'replaced')
    }
    seats.clear()
    network = createVirtualNetwork({ seed: networkSeed, profile: baseProfile })
    for (const [slot, profile] of profiles) network.setProfile(profile, slot)
    backlog = []
    state = null
    cursor = 0
    lastServerSeq = new Map()
    lastTimeout = null
    epochs = new Map(PLAYER_SLOTS.map((slot) => [slot, 1]))
    staleInputs = 0
    refused = 0
    journal = []
    truncated = false
    pendingLeaves.clear()
  }

  const controller: LocalRoomController = {
    get status() {
      return status
    },
    join(value) {
      const slot = slotOf(value)
      alive()
      return serialized(async () => {
        alive()
        if (roster.has(slot) || pendingJoins.has(slot))
          throw new LocalRoomError('ALREADY_JOINED', `O jogador ${slot} já está na sala.`)
        if (roster.size + pendingJoins.size >= limits.playersPerRoom)
          throw new LocalRoomError('ROOM_FULL', 'A sala já tem quatro jogadores.')
        if (status === 'lobby') roster.add(slot)
        else if (status === 'running' || status === 'paused') pendingJoins.add(slot)
        else throw new LocalRoomError('WRONG_STATUS', 'A sala não aceita jogadores agora.')
      })
    },
    leave(value) {
      return leaveSlot(slotOf(value))
    },
    start() {
      alive()
      const gen = generation
      return serialized(async () => {
        alive()
        if (gen !== generation) return
        if (status !== 'lobby') throw new LocalRoomError('WRONG_STATUS', 'A partida já começou.')
        if (roster.size < minimumPlayers)
          throw new LocalRoomError(
            'NOT_ENOUGH_PLAYERS',
            `Faltam jogadores: o mínimo é ${minimumPlayers}.`,
          )
        const players = [...roster].sort()
        try {
          sim = await createSimulation(
            {
              rules: config.rules,
              kernelHash: config.kernel.hash,
              kernelBytes: config.kernel.bytes,
              seed,
              simulationId,
              players,
              hostSlot: players[0]!,
            },
            supervision,
          )
          if (gen !== generation) {
            sim.dispose()
            sim = null
            return
          }
          state = sim.state
          // Tick de abertura (vazio): dá a cada jogador o primeiro estado confirmado.
          const frame: KernelFrame = {
            version: 1,
            tick: state.tick + 1,
            hostSlot: players[0]!,
            inputs: [],
            commands: [],
            events: [],
          }
          const result = sim.stepFrame(frame)
          remember(frame)
          state = readState(result.publicState)
          for (const slot of players) {
            const seat = newSeat(slot, epochOf(slot))
            seats.set(slot, seat)
            await connect(seat, recipient(result, seat), gen)
            if (gen !== generation) return
          }
          status = 'running'
          notifyAll()
        } catch (error) {
          if (gen === generation) fail(error)
          else disposeInstances()
          throw error
        }
      })
    },
    injectNetwork(profile, slot) {
      alive()
      const target = slot === undefined ? undefined : slotOf(slot)
      network.setProfile(profile, target)
      for (const each of target === undefined ? PLAYER_SLOTS : [target])
        profiles.set(each, network.profile(each))
    },
    step(ticks = 1) {
      alive()
      if (!Number.isInteger(ticks) || ticks < 1 || ticks > limits.authoritativeHz)
        throw new LocalRoomError('INVALID_INPUT', 'Avance de 1 a 30 ticks por vez.')
      // A geração é a do pedido: um passo pedido antes de um reset não avança a rodada nova.
      const gen = generation
      return serialized(async () => {
        alive()
        if (gen !== generation) return
        if (status === 'paused') throw new LocalRoomError('PAUSED', 'A sala está pausada.')
        if (status === 'failed')
          throw new LocalRoomError('FAILED', `A sala parou: ${failure ?? 'erro'}.`)
        if (status !== 'running') throw new LocalRoomError('WRONG_STATUS', 'A partida não começou.')
        try {
          for (let index = 0; index < ticks; index++) {
            if (controller.status === 'paused') break
            await tickOnce(gen)
            if (gen !== generation) return
          }
        } catch (error) {
          if (gen === generation) fail(error)
          throw error
        }
        notifyAll()
      })
    },
    pause() {
      alive()
      if (status !== 'running')
        throw new LocalRoomError('WRONG_STATUS', 'Só dá para pausar uma partida em andamento.')
      status = 'paused'
    },
    resume() {
      alive()
      if (status !== 'paused') throw new LocalRoomError('WRONG_STATUS', 'A sala não está pausada.')
      status = 'running'
    },
    reset() {
      alive()
      // A geração sobe na hora: o que ainda estiver a caminho é da rodada anterior.
      generation++
      for (const seat of seats.values()) seat.retired = true
      for (const seat of seats.values()) closeConfirmations(seat, 'replaced')
      return serialized(async () => {
        alive()
        for (const slot of [...seats.keys()]) roster.add(slot)
        for (const slot of pendingJoins) roster.add(slot)
        pendingJoins.clear()
        clearRound()
        failure = null
        status = 'lobby'
      })
    },
    dispose() {
      if (status === 'disposed') return chain.then(() => undefined)
      generation++
      status = 'disposed'
      for (const seat of seats.values()) seat.retired = true
      for (const seat of seats.values()) closeConfirmations(seat, 'disposed')
      return serialized(async () => {
        clearRound()
        roster.clear()
        pendingJoins.clear()
      })
    },
    view(value) {
      const slot = slotOf(value)
      alive()
      // A visão existe da partida em diante; no lobby, a sala só tem a lista de jogadores.
      if (!seats.has(slot)) throw new LocalRoomError('NOT_JOINED', 'Este jogador não está jogando.')
      if (seats.get(slot)!.retired)
        throw new LocalRoomError('STALE_VIEW', 'Esta participação está sendo encerrada.')
      return makeView(slot, generation)
    },
    stats,
    journal() {
      return structuredClone(journal)
    },
  }
  return controller
}
