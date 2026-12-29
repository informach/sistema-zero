/**
 * A sala ONLINE do laboratório (Etapa 6.4, só a equipe): a mesma aba "Quatro jogadores", agora
 * com a sala de verdade pela borda. Quem abre cria a sala do projeto salvo na conta e recebe o
 * código; as outras pessoas da equipe entram com o código. Cada pessoa joga na própria tela, com a
 * execução online (a mesma interface da sala local), e o jogo é o que o servidor conferiu.
 *
 * Revoga ao trocar de projeto ou de fontes, ao entrar noutra sala, ao perder o direito (o servidor
 * acaba a sessão) e ao sair. A volta da sala ao lobby (Recomeçar) revoga só a tela da rodada que
 * acabou: a pessoa continua na sala. Nada vai para o documento do projeto.
 */

import type { RoomReaction, RoomReactionEvent } from '@sistemazero/core/multiplayer/reactions'
import type { BridgeCloseReason } from '@sistemazero/multiplayer-client/bridge'
import type {
  HostAdmission,
  HostCloseReason,
  HostSession,
} from '@sistemazero/multiplayer-client/host'
import type { RoomInfoMessage } from '@sistemazero/multiplayer-client/room-protocol'
import {
  type OnlineAdmissionRequest,
  type OnlineInvitation,
  type OnlineParticipant,
  OnlineRoomRefusal,
  type StudioMultiplayerOnline,
} from '../../../studio/multiplayer-online'

export { OnlineRoomRefusal }

export type OnlineLabPhase = 'idle' | 'opening' | 'lobby' | 'playing' | 'closed' | 'failed'

export interface OnlineLabRoom {
  readonly roomId: string
  readonly generation: number
  readonly code: string
}

export interface OnlineLabState {
  readonly phase: OnlineLabPhase
  /**
   * Abrindo a sala do Mundo 3D enquanto o servidor prepara o mapa do mundo (no studio-runtime): a
   * mesma criação é repetida no prazo que o servidor pediu.
   */
  readonly preparing: boolean
  readonly room: OnlineLabRoom | null
  readonly info: RoomInfoMessage | null
  readonly isHost: boolean
  readonly reconnecting: boolean
  readonly problem: { readonly code: string; readonly detail?: string } | null
  /** O convite que quem hospeda gerou nesta sala (some ao sair). */
  readonly invitation: OnlineInvitation | null
  /** Os pedidos para entrar que esperam quem hospeda. */
  readonly requests: readonly OnlineAdmissionRequest[]
  /** Quem está na sala agora (só quem hospeda vê), para "Na sala" e "Tirar da sala". */
  readonly participants: readonly OnlineParticipant[]
}

export interface OnlineRoomArtifact {
  readonly project: unknown
  readonly rules: unknown
  readonly declarationRules: unknown
  /** Os dados do motor fora das regras: no Mundo 3D, o mapa publicado que a tela confere. */
  readonly engineData?: unknown
}

/** A tela do jogo da sala, montada com a execução online. */
export interface OnlineLabPresentation {
  close(reason: BridgeCloseReason): Promise<void>
  /** O fim da execução da tela, pedido por aqui ou não (a ponte com a tela parou, o motor caiu). */
  readonly closed: Promise<BridgeCloseReason>
}

export interface OnlineLabDeps {
  readonly online: StudioMultiplayerOnline
  /** A sessão do host do navegador (`createHostSession` com a entrada pela borda). */
  openSession(input: {
    readonly admit: (signal: AbortSignal) => Promise<HostAdmission>
    readonly signal: AbortSignal
  }): Promise<HostSession>
  readonly currentProject: () => { readonly id: string } | null
  readonly subscribeProject: (listener: () => void) => () => void
  /** A chave das fontes do projeto aberto (`projectSourceKey`). */
  readonly projectKey: (project: { readonly id: string }) => string
  /**
   * Monta a tela do jogo da sala com a execução online; devolve como revogar a apresentação e o
   * fim dela (`closed`), que também chega quando a tela sai da partida sozinha.
   */
  present(input: {
    readonly roomId: string
    readonly session: HostSession
    readonly artifact: OnlineRoomArtifact
    readonly signal: AbortSignal
  }): Promise<OnlineLabPresentation>
  /** Tira a tela (a execução já foi revogada). */
  readonly unmount: () => void
  readonly onChange: (state: OnlineLabState) => void
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** O código da sala: o id e a geração (a reserva confere a geração). */
export const roomCode = {
  format(room: { roomId: string; generation: number }): string {
    return `${room.roomId}.${room.generation}`
  },
  parse(text: string): { roomId: string; generation: number } | null {
    const match = /^([0-9a-f-]{36})\.([1-9][0-9]{0,9})$/.exec(text.trim().toLowerCase())
    if (!match?.[1] || !match[2] || !UUID.test(match[1])) return null
    return { roomId: match[1], generation: Number(match[2]) }
  },
}

/** O motivo do Mundo 3D recusado (a foto do mundo no servidor): a tela tem a frase de cada um. */
const WORLD_HINTS = new Set(['world-pending', 'world', 'page', 'world-budget', 'pro-host'])
/** Quanto, no total, a abertura espera o servidor preparar o mapa do mundo. */
export const ONLINE_PREPARING_LIMIT_MS = 3 * 60_000

const codeOf = (error: unknown): string =>
  error &&
  typeof error === 'object' &&
  'hint' in error &&
  typeof error.hint === 'string' &&
  WORLD_HINTS.has(error.hint)
    ? error.hint
    : error instanceof OnlineRoomRefusal
      ? error.code
      : error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
        ? error.code
        : 'failed'

export interface OnlineLabSession {
  readonly state: OnlineLabState
  open(): Promise<void>
  join(code: string): Promise<void>
  ready(): void
  start(): void
  pause(): void
  resume(): void
  restart(): void
  /** Quem hospeda gera o convite (outro cancela o anterior). */
  invite(): Promise<void>
  /** Quem hospeda relê os pedidos para entrar. */
  refreshRequests(): Promise<void>
  /** Quem hospeda aprova ou recusa um pedido. */
  decide(requestId: string, approve: boolean): Promise<void>
  /** Quem hospeda tira uma pessoa da sala. */
  remove(profileId: string): Promise<void>
  /** Quem hospeda encerra a sala para todos (o lugar de anfitriã fica livre na hora). */
  end(): Promise<void>
  leave(): Promise<void>
  /** MP-45: manda uma das reações prontas pela sala atual (sem sala, nada sai). */
  react(reaction: RoomReaction): boolean
  /** As reações que a sala repassa (de qualquer sala em que a pessoa entrar depois). */
  subscribeReactions(listener: (event: RoomReactionEvent) => void): () => void
}

/** O prazo pedido pelo servidor para repetir a criação (o mapa do Mundo 3D em preparo). */
const retryAfterOf = (error: unknown): number | null =>
  error &&
  typeof error === 'object' &&
  'retryAfterMs' in error &&
  typeof error.retryAfterMs === 'number' &&
  Number.isFinite(error.retryAfterMs) &&
  error.retryAfterMs > 0
    ? error.retryAfterMs
    : null

const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve()
    }, ms)
    const stop = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    if (signal.aborted) return stop()
    signal.addEventListener('abort', stop, { once: true })
  })

export function createOnlineLabSession(deps: OnlineLabDeps): OnlineLabSession {
  let state: OnlineLabState = {
    phase: 'idle',
    preparing: false,
    room: null,
    info: null,
    isHost: false,
    reconnecting: false,
    problem: null,
    invitation: null,
    requests: [],
    participants: [],
  }
  /** O que vale enquanto a pessoa está numa sala; trocar de sala troca tudo junto. */
  let current: {
    session: HostSession
    room: OnlineLabRoom
    lifetime: AbortController
    projectId: string | null
    projectKey: string | null
    stopProject: () => void
    stopSession: () => void
    artifact: Promise<OnlineRoomArtifact> | null
    presentation: OnlineLabPresentation | null
    presentedSimulation: string | null
    closing: 'idle' | 'pending' | 'ended'
  } | null = null
  let opening: AbortController | null = null
  const reactionListeners = new Set<(event: RoomReactionEvent) => void>()
  /**
   * O pedido de criação que ainda não trouxe sala: repetir o mesmo pedido (a resposta perdida num
   * 504, outro clique) leva a mesma chave e o servidor devolve a sala que já criou. Sala recebida
   * ou outro projeto, pedido novo.
   */
  let pendingCreate: { projectId: string; idempotencyKey: string } | null = null

  function set(next: Partial<OnlineLabState>) {
    state = { ...state, ...next }
    deps.onChange(state)
  }

  async function teardown(phase: 'closed' | 'failed', problem: OnlineLabState['problem']) {
    const active = current
    current = null
    opening?.abort()
    opening = null
    if (active) {
      active.stopProject()
      active.stopSession()
      active.lifetime.abort()
      const presentation = active.presentation
      active.presentation = null
      await presentation?.close('replaced').catch((error) => console.error('[multiplayer]', error))
      await active.session.close().catch((error) => console.error('[multiplayer]', error))
      deps.unmount()
    }
    set({
      phase,
      preparing: false,
      room: null,
      info: null,
      isHost: false,
      reconnecting: false,
      problem,
      invitation: null,
      requests: [],
      participants: [],
    })
  }

  /** A sala está no lobby (antes da rodada ou depois do Recomeçar): nenhuma tela de partida vale. */
  const inLobby = (active: NonNullable<typeof current>) => active.session.info?.status === 'lobby'

  async function present(active: NonNullable<typeof current>, simulationId: string) {
    const previous = active.presentation
    active.presentation = null
    active.presentedSimulation = simulationId
    await previous?.close('replaced').catch((error) => console.error('[multiplayer]', error))
    try {
      active.artifact ??= deps.online.artifact({
        roomId: active.room.roomId,
        signal: active.lifetime.signal,
      })
      const artifact = await active.artifact
      if (current !== active || active.presentedSimulation !== simulationId || inLobby(active))
        return
      const presentation = await deps.present({
        roomId: active.room.roomId,
        session: active.session,
        artifact,
        signal: active.lifetime.signal,
      })
      if (current !== active || active.presentedSimulation !== simulationId || inLobby(active)) {
        await presentation.close('replaced')
        // A sala voltou ao lobby enquanto a tela montava: a tela revogada não fica à vista.
        if (current === active && !active.presentation && inLobby(active)) deps.unmount()
        return
      }
      active.presentation = presentation
      // Uma tela que sai da partida sozinha (a ponte com ela parou de responder, o motor caiu)
      // não fica parada como se jogasse: a sala sai com o motivo, como na sala local. O fim
      // pedido por aqui (outra rodada, sair) solta a apresentação antes; o fim da sessão e a
      // saída pela própria partida têm o caminho deles.
      void presentation.closed.then((reason) => {
        if (
          current !== active ||
          active.presentation !== presentation ||
          active.session.status === 'closed' ||
          reason === 'replaced' ||
          reason === 'left'
        )
          return
        void teardown('failed', { code: 'screen-closed', detail: reason })
      })
      set({ phase: 'playing' })
    } catch (error) {
      if (current !== active) return
      await teardown('failed', {
        code: codeOf(error),
        detail: error instanceof Error ? error.message : String(error),
      })
    }
  }

  function endedDuringRequest(active: NonNullable<typeof current>) {
    return active.closing === 'ended'
  }

  /**
   * A rodada acabou e a sala voltou ao lobby (Recomeçar, ou a rodada que o servidor tirou do ar): a
   * execução da tela é revogada já e a tela sai, sem sair da sala. A rodada seguinte monta a dela.
   */
  async function retire(active: NonNullable<typeof current>) {
    const presentation = active.presentation
    active.presentation = null
    // A rodada nova da sala tem o MESMO `simulationId` (o servidor usa o id da sala em todas as
    // rodadas): sem esquecer a apresentada, a rodada seguinte nunca montaria a tela dela.
    active.presentedSimulation = null
    await presentation?.close('replaced').catch((error) => console.error('[multiplayer]', error))
    // Só tira a tela se nada novo foi montado nela enquanto a antiga fechava.
    if (current === active && !active.presentation && inLobby(active)) deps.unmount()
  }

  function observe(active: NonNullable<typeof current>) {
    const { session } = active
    const info = session.info
    const isHost = info ? info.hostSlot !== null && info.hostSlot === info.you.slot : false
    const lobby = inLobby(active)
    if (lobby && active.presentation) void retire(active)
    set({
      info,
      isHost,
      reconnecting: session.status === 'reconnecting',
      ...(active.presentation ? {} : { phase: 'lobby' as const }),
    })
    // No lobby o último estado ainda é o da rodada que acabou: a tela nova espera a rodada começar.
    const latest = session.latest
    if (!lobby && latest && latest.simulationId !== active.presentedSimulation)
      void present(active, latest.simulationId)
  }

  async function enter(room: { roomId: string; generation: number }) {
    // Outra entrada ainda abrindo perde a vez: a sessão dela, se chegar, fecha sem virar a atual.
    opening?.abort()
    opening = null
    if (current) await teardown('closed', null)
    const lifetime = new AbortController()
    opening = lifetime
    const project = deps.currentProject()
    /**
     * A geração em que a pessoa está na sala. Depois de uma retomada (MP-23/MP-24), a admissão nova
     * de quem tem lugar traz a geração nova da sala; com a velha, encerrar e o código da sala
     * recebem 409 `STALE_GENERATION`.
     */
    let place: OnlineLabRoom = { ...room, code: roomCode.format(room) }
    set({ phase: 'opening', problem: null, room: place })
    let session: HostSession
    try {
      session = await deps.openSession({
        admit: async (signal) => {
          const admission = await deps.online.admit({
            roomId: place.roomId,
            generation: place.generation,
            signal,
          })
          const generation = admission.generation
          if (generation !== undefined && generation > place.generation) {
            const moved = { roomId: place.roomId, generation }
            place = { ...moved, code: roomCode.format(moved) }
            if (current?.lifetime === lifetime) {
              current.room = place
              set({ room: place })
            } else if (opening === lifetime) set({ room: place })
          }
          return admission
        },
        signal: lifetime.signal,
      })
    } catch (error) {
      if (opening === lifetime) opening = null
      if (lifetime.signal.aborted) return
      set({ phase: 'failed', room: null, problem: { code: codeOf(error) } })
      return
    }
    if (opening === lifetime) opening = null
    if (lifetime.signal.aborted) {
      await session.close()
      return
    }
    const active: NonNullable<typeof current> = {
      session,
      room: place,
      lifetime,
      projectId: project?.id ?? null,
      projectKey: project ? deps.projectKey(project) : null,
      stopProject: () => {},
      stopSession: () => {},
      artifact: null,
      presentation: null,
      presentedSimulation: null,
      closing: 'idle',
    }
    current = active
    // Trocar de projeto ou de fontes revoga: a tela é do projeto que estava aberto ao entrar.
    active.stopProject = deps.subscribeProject(() => {
      if (current !== active) return
      const now = deps.currentProject()
      if (!now || now.id !== active.projectId || deps.projectKey(now) !== active.projectKey)
        void teardown('failed', { code: 'changed' })
    })
    const stopState = session.subscribe(() => {
      if (current === active) observe(active)
    })
    const stopReactions = session.subscribeReactions((event) => {
      if (current !== active) return
      for (const listener of [...reactionListeners]) {
        try {
          listener(event)
        } catch (error) {
          console.error('[multiplayer]', error)
        }
      }
    })
    active.stopSession = () => {
      stopState()
      stopReactions()
    }
    void session.closed.then((reason: HostCloseReason) => {
      if (current !== active) return
      // O aviso de encerramento pode chegar antes da resposta HTTP. Só esse aviso
      // aguarda a resposta. Revogações e outras perdas da sessão valem de imediato.
      if (active.closing === 'pending' && reason === 'ended') {
        active.closing = 'ended'
        return
      }
      void teardown(
        reason === 'left' ? 'closed' : 'failed',
        reason === 'left' ? null : { code: reason },
      )
    })
    observe(active)
  }

  async function refreshRequests() {
    const active = current
    if (!active || !state.isHost) return
    try {
      const [requests, participants] = await Promise.all([
        deps.online.pendingRequests({
          roomId: active.room.roomId,
          signal: active.lifetime.signal,
        }),
        deps.online.participants({
          roomId: active.room.roomId,
          signal: active.lifetime.signal,
        }),
      ])
      if (current === active) set({ requests, participants })
    } catch {
      // A lista é só leitura: a próxima leitura tenta de novo, sem virar problema na tela.
    }
  }

  return {
    get state() {
      return state
    },
    async open() {
      const project = deps.currentProject()
      if (!project) return
      const controller = new AbortController()
      opening?.abort()
      opening = controller
      set({ phase: 'opening', problem: null })
      let request = pendingCreate
      if (!request || request.projectId !== project.id) {
        request = { projectId: project.id, idempotencyKey: `sala-${crypto.randomUUID()}` }
        pendingCreate = request
      }
      let room: { roomId: string; generation: number } | null = null
      // Mundo 3D: o servidor pode pedir para repetir a MESMA criação enquanto prepara o mapa do
      // mundo; a espera inteira tem teto e para quando a pessoa sai.
      let waited = 0
      for (;;) {
        try {
          room = await deps.online.createRoom({
            projectId: request.projectId,
            idempotencyKey: request.idempotencyKey,
            signal: controller.signal,
          })
          if (pendingCreate === request) pendingCreate = null
          break
        } catch (error) {
          if (controller.signal.aborted) return
          const retry = retryAfterOf(error)
          if (retry !== null && waited + retry <= ONLINE_PREPARING_LIMIT_MS) {
            waited += retry
            set({ phase: 'opening', preparing: true, problem: null })
            try {
              await pause(retry, controller.signal)
            } catch {
              return
            }
            continue
          }
          set({ phase: 'failed', preparing: false, room: null, problem: { code: codeOf(error) } })
          return
        }
      }
      if (controller.signal.aborted || !room) return
      set({ preparing: false })
      await enter(room)
    },
    async join(code: string) {
      const room = roomCode.parse(code)
      if (!room) {
        set({ phase: 'failed', problem: { code: 'code' } })
        return
      }
      await enter(room)
    },
    ready() {
      current?.session.control('ready')
    },
    start() {
      if (current && state.isHost) current.session.control('start')
    },
    pause() {
      if (current && state.isHost) current.session.control('pause')
    },
    resume() {
      if (current && state.isHost) current.session.control('resume')
    },
    restart() {
      if (current && state.isHost) current.session.control('restart')
    },
    async invite() {
      const active = current
      if (!active || !state.isHost) return
      try {
        const invitation = await deps.online.issueInvitation({
          roomId: active.room.roomId,
          signal: active.lifetime.signal,
        })
        if (current === active) set({ invitation, problem: null })
      } catch (error) {
        if (current === active) set({ problem: { code: codeOf(error) } })
      }
    },
    refreshRequests,
    async decide(requestId: string, approve: boolean) {
      const active = current
      if (!active || !state.isHost) return
      try {
        await deps.online.decideRequest({
          roomId: active.room.roomId,
          requestId,
          approve,
          signal: active.lifetime.signal,
        })
        if (current === active)
          set({ requests: state.requests.filter((request) => request.id !== requestId) })
      } catch (error) {
        if (current === active) set({ problem: { code: codeOf(error) } })
      }
      await refreshRequests()
    },
    async remove(profileId: string) {
      const active = current
      if (!active || !state.isHost) return
      try {
        await deps.online.removeParticipant({
          roomId: active.room.roomId,
          profileId,
          signal: active.lifetime.signal,
        })
        if (current === active)
          set({ participants: state.participants.filter((item) => item.profileId !== profileId) })
      } catch (error) {
        if (current === active) set({ problem: { code: codeOf(error) } })
      }
      await refreshRequests()
    },
    async end() {
      const active = current
      if (!active || !state.isHost || active.closing !== 'idle') return
      // O fim que o servidor manda à sessão depois do encerramento não é falha para quem encerrou.
      active.closing = 'pending'
      try {
        await deps.online.close({
          roomId: active.room.roomId,
          generation: active.room.generation,
          signal: active.lifetime.signal,
        })
      } catch (error) {
        if (current !== active) return
        if (endedDuringRequest(active)) return teardown('failed', { code: 'ended' })
        active.closing = 'idle'
        set({ problem: { code: codeOf(error) } })
        return
      }
      if (current === active) await teardown('closed', { code: 'ended-by-you' })
    },
    async leave() {
      await teardown('closed', null)
    },
    react(reaction) {
      return current ? current.session.react(reaction) : false
    },
    subscribeReactions(listener) {
      reactionListeners.add(listener)
      return () => {
        reactionListeners.delete(listener)
      }
    },
  }
}
