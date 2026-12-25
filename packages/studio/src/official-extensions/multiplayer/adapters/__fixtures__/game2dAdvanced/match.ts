/**
 * Condutor dos testes diretos do Jogo 2D Avançado (MP-35): a sala local da MP-32 com o kernel
 * qualificado, uma janela do motor por vaga, a ponte e o adaptador de cada janela.
 *
 * Não é o harness comum da MP-33 (sem `verifyAdapter`, evidência, livro de checagens nem runner):
 * só conduz os ticks e grava, por fora do adaptador, o que ele pediu à ponte. A ligação deste
 * motor ao runner comum fica para a integração.
 */
import type { PlayerSlot, PredictionRender } from '@sistemazero/core/multiplayer'
import type { GameKitEntity } from '../../../../game-2d-advanced/runtimeContract'
import {
  type Adapter,
  type AuthorizedEntityView,
  encodeParticipantState,
  encodePredictionRender,
  type Game2dAdvancedRuntimeBridge,
  type LocalEntityHandle,
  type ParticipantState,
} from '../../../adapter-runtime-contract'
import { createLocalRoom } from '../../../simulator/controller'
import {
  type LocalRoomController,
  LocalRoomError,
  NETWORK_PRESETS,
  type NetworkProfile,
  type PlayerView,
} from '../../../simulator/types'
import { createGame2dAdvancedAdapter } from '../../game2dAdvanced'
import { GAME_2D_ADVANCED_PRESENTATION } from '../../game2dAdvancedPhysics'
import {
  createGame2dAdvancedRuntimeBridge,
  type Game2dAdvancedCampaignView,
  type Game2dAdvancedReplicaAppearance,
  type Game2dAdvancedRuntimeHost,
  game2dAdvancedControls,
} from '../../game2dAdvancedRuntimeBridge'
import { createGameKitWindow, type GameKitWindow } from './gameKitWindow'

export const SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

/** Aparência aprovada de cada definição (tamanhos da campanha, cores da identidade Kids). */
export const ADVANCED_APPEARANCE: Readonly<Record<string, Game2dAdvancedReplicaAppearance>> = {
  hero: { w: 12, h: 15, color: '#38bdf8', ownColor: '#facc15' },
  platform: { w: 28, h: 6, color: '#c7925b' },
  coin: { w: 10, h: 10, color: '#fbbf24', hiddenWhen: 'field.taken' },
  spikes: { w: 16, h: 16, color: '#f43f5e' },
  ground: { w: 480, h: 16, color: '#475569' },
  wall: { w: 16, h: 96, color: '#64748b' },
}

export function appearanceList(rules: unknown): Game2dAdvancedReplicaAppearance[] {
  const entities = (rules as { entities?: readonly { id?: unknown }[] }).entities ?? []
  return entities.map(
    (entity) => ADVANCED_APPEARANCE[String(entity.id)] ?? { w: 8, h: 8, color: '#94a3b8' },
  )
}

/** O que a vaga pediu à ponte, gravado na passagem. */
export interface SeatRecord {
  /** Réplica ligada a cada entidade: handle, geração do kernel ao nascer e o personagem real. */
  readonly bound: Map<
    number,
    { handle: LocalEntityHandle; generation: number; character: GameKitEntity }
  >
  readonly views: Map<number, AuthorizedEntityView>
  readonly presented: string[]
  readonly presentedKinds: string[]
  subscriptions: number
  /** Erros que o adaptador lançou (handle antigo, estado fora do formato...). */
  readonly errors: string[]
}

export interface AdvancedSeat {
  readonly slot: PlayerSlot
  readonly window: GameKitWindow
  readonly host: Game2dAdvancedRuntimeHost
  readonly bridge: Game2dAdvancedRuntimeBridge
  readonly record: SeatRecord
  adapter: Adapter | null
  view: PlayerView | null
  state: ParticipantState | null
  render: PredictionRender | null
  /** Efeitos confirmados que chegaram a esta janela (para conferir que nenhum faltou). */
  readonly seen: Set<string>
}

function recordingBridge(
  host: Game2dAdvancedRuntimeHost,
  window: GameKitWindow,
  record: SeatRecord,
  state: () => ParticipantState | null,
): Game2dAdvancedRuntimeBridge {
  host.subscribeLifecycle((event) => {
    if (event === 'restart') record.bound.clear()
  })
  const generationOf = (entityId: number) =>
    state()?.publicState.entities.find((entity) => entity.entityId === entityId)?.generation ?? -1
  const counted = <T extends (...args: never[]) => () => void>(subscribe: T) =>
    ((...args: Parameters<T>) => {
      const stop = subscribe(...args)
      record.subscriptions++
      let open = true
      return () => {
        if (open) record.subscriptions--
        open = false
        stop()
      }
    }) as T
  return {
    engineId: 'game-2d-advanced',
    findBoundEntity: (entityId) => host.findBoundEntity(entityId),
    createReplica(view) {
      const handle = host.createReplica(view)
      record.bound.set(view.entityId, {
        handle,
        generation: generationOf(view.entityId),
        character: window.lastCreated()!,
      })
      record.views.set(view.entityId, view)
      return handle
    },
    applyReplica(handle, view) {
      host.applyReplica(handle, view)
      record.views.set(view.entityId, view)
    },
    removeReplica(handle) {
      host.removeReplica(handle)
      for (const [entityId, item] of record.bound)
        if (item.handle === handle) record.bound.delete(entityId)
    },
    presentEffect(effect) {
      record.presented.push(effect.effectId)
      record.presentedKinds.push(effect.kind)
      host.presentEffect(effect)
    },
    subscribeInput: counted(host.subscribeInput),
    subscribeLifecycle: counted(host.subscribeLifecycle),
  }
}

export interface AdvancedMatch {
  readonly room: LocalRoomController
  readonly rules: unknown
  readonly seats: ReadonlyMap<PlayerSlot, AdvancedSeat>
  seat(slot: PlayerSlot): AdvancedSeat
  /** Avança `count` ticks: entrada de cada adaptador, passo da sala e apresentação. */
  advance(count?: number): Promise<void>
  present(seat: AdvancedSeat): void
  attach(
    slot: PlayerSlot,
    factory?: (bridge: Game2dAdvancedRuntimeBridge) => Adapter,
  ): Promise<void>
  detach(seat: AdvancedSeat): void
  /** Recomeço da sala: adaptadores saem, as pontes limpam e a rodada nova começa. */
  resetRoom(): Promise<void>
  /** Fim: sala, adaptadores e pontes. */
  close(): Promise<void>
}

export async function openAdvancedMatch(options: {
  rules: unknown
  kernel: { bytes: Uint8Array; hash: string }
  network?: NetworkProfile
  adapter?: (bridge: Game2dAdvancedRuntimeBridge) => Adapter
  windows?: (slot: PlayerSlot) => GameKitWindow
  /** A aparência aprovada (padrão: a da fixture de plataforma). */
  appearance?: (rules: unknown) => Game2dAdvancedReplicaAppearance[]
  /** A aventura na tela de cada vaga (MP-35): a fase da partida vai para a ponte a cada tick. */
  campaign?: (slot: PlayerSlot) => Game2dAdvancedCampaignView
}): Promise<AdvancedMatch> {
  const factory = options.adapter ?? createGame2dAdvancedAdapter
  const room = await createLocalRoom({
    rules: options.rules,
    kernel: options.kernel,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    simulationId: 'a0000000-0000-4000-8000-000000000035',
    network: options.network ?? NETWORK_PRESETS.ideal,
    networkSeed: 0x35,
  })
  const seats = new Map<PlayerSlot, AdvancedSeat>()
  try {
    for (const slot of SLOTS) await room.join(slot)
    await room.start()
    const controls = game2dAdvancedControls(options.rules)
    for (const slot of SLOTS) {
      const window = (options.windows ?? createGameKitWindow)(slot)
      const host = createGame2dAdvancedRuntimeBridge({
        api: window.api,
        events: window.events,
        appearance: (options.appearance ?? appearanceList)(options.rules),
        descriptor: GAME_2D_ADVANCED_PRESENTATION,
        controls,
        ...(options.campaign ? { campaign: options.campaign(slot) } : {}),
      })
      const record: SeatRecord = {
        bound: new Map(),
        views: new Map(),
        presented: [],
        presentedKinds: [],
        subscriptions: 0,
        errors: [],
      }
      const seat: AdvancedSeat = {
        slot,
        window,
        host,
        bridge: recordingBridge(host, window, record, () => seat.state),
        record,
        adapter: null,
        view: null,
        state: null,
        render: null,
        seen: new Set(),
      }
      seats.set(slot, seat)
      await window.run(host.projectFactory)
    }

    const guard = (seat: AdvancedSeat, run: () => void) => {
      try {
        run()
      } catch (error) {
        seat.record.errors.push(error instanceof Error ? error.message : String(error))
      }
    }

    let advances = Promise.resolve()
    let closing: Promise<void> | null = null
    const match: AdvancedMatch = {
      room,
      rules: options.rules,
      seats,
      seat: (slot) => seats.get(slot)!,
      async attach(slot, override) {
        const seat = seats.get(slot)!
        seat.view = room.view(slot)
        seat.adapter = (override ?? factory)(seat.bridge)
        await seat.adapter.attach({ playerSlot: slot, rules: options.rules })
      },
      detach(seat) {
        if (!seat.adapter) return
        guard(seat, () => seat.adapter!.detach())
        seat.adapter = null
        seat.view = null
      },
      advance(count = 1) {
        if (closing)
          return Promise.reject(new LocalRoomError('DISPOSED', 'A sala está encerrando.'))
        const result = advances.then(async () => {
          for (let index = 0; index < count; index++) {
            const tick = room.stats().tick + 1
            for (const seat of seats.values()) {
              if (!seat.adapter || !seat.view) continue
              guard(seat, () => {
                for (const input of seat.adapter!.collectInput(tick)) {
                  // Andar/pular é controle (descartável); botões são ações confirmáveis.
                  if (input.action === game2dAdvancedControls(options.rules).movement?.action)
                    seat.view!.sendInput({ action: input.action, values: input.values })
                  else seat.view!.sendAction({ action: input.action, values: input.values })
                }
              })
            }
            await room.step()
            for (const seat of seats.values()) match.present(seat)
          }
        })
        // The caller receives the rejection. Cleanup still waits for a failed tick to settle.
        advances = result.catch(() => {})
        return result
      },
      present(seat) {
        if (!seat.adapter || !seat.view) return
        const state = seat.view.current()
        if (!state.confirmed) return
        seat.state = state.confirmed
        seat.render = state.render
        guard(seat, () => seat.host.campaignPhase(state.confirmed!.publicState.phaseId))
        for (const effect of state.effects)
          if (effect.recipient === null || effect.recipient === seat.slot)
            seat.seen.add(effect.effectId)
        guard(seat, () =>
          seat.adapter!.applyConfirmed(encodeParticipantState(state.confirmed!), state.effects),
        )
        if (state.render)
          guard(seat, () => seat.adapter!.applyPredicted(encodePredictionRender(state.render!)))
        // Dois quadros do motor (60 Hz) por tick do kernel (30 Hz).
        seat.window.frame()
        seat.window.frame()
      },
      async resetRoom() {
        await room.reset()
        for (const seat of seats.values()) {
          match.detach(seat)
          seat.host.clear()
          seat.record.bound.clear()
          seat.record.views.clear()
          seat.record.presented.length = 0
          seat.record.presentedKinds.length = 0
          seat.seen.clear()
          seat.state = null
        }
        await room.start()
        for (const slot of SLOTS) await match.attach(slot)
      },
      close() {
        closing ??= advances.then(async () => {
          await room.dispose()
          for (const seat of seats.values()) {
            match.detach(seat)
            seat.host.dispose()
          }
        })
        return closing
      },
    }
    for (const slot of SLOTS) await match.attach(slot)
    return match
  } catch (error) {
    const errors: unknown[] = [error]
    for (const seat of seats.values()) {
      try {
        seat.adapter?.detach()
      } catch (failure) {
        errors.push(failure)
      }
      try {
        seat.host.dispose()
      } catch (failure) {
        errors.push(failure)
      }
    }
    try {
      await room.dispose()
    } catch (failure) {
      errors.push(failure)
    }
    throw errors.length === 1
      ? error
      : new AggregateError(errors, 'Falha ao preparar e limpar a partida.')
  }
}

/** Onde o personagem precisa estar, recalculado pelo descritor (sem usar o código da ponte). */
export function expectedPixel(
  seat: AdvancedSeat,
  entityId: number,
): { x: number; y: number; character: GameKitEntity } | null {
  const entity = seat.state?.publicState.entities.find((item) => item.entityId === entityId)
  const bound = seat.record.bound.get(entityId)
  if (!entity || !bound) return null
  const predicted = seat.render?.entities.find(
    (item) => item.entityId === entityId && item.generation === entity.generation,
  )
  const position = predicted?.position ?? entity.position
  const { unitsPerKernelUnit: scale } = GAME_2D_ADVANCED_PRESENTATION
  const stage = { width: seat.window.api.width(), height: seat.window.api.height() }
  return {
    x: stage.width / 2 + position[0] * scale - bound.character.w / 2,
    y: stage.height / 2 - position[1] * scale - bound.character.h / 2,
    character: bound.character,
  }
}
