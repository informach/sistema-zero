/**
 * A sala local da MP-32 com o kernel qualificado e quatro janelas do Jogo 3D, cada uma com a sua
 * ponte (MP-36).
 *
 * Duas entradas explícitas: `openGame3dRoom` abre probes diretos da ponte, cujos testes aplicam as
 * vistas em passos nomeados; `openGame3dAdapterRoom` liga o adaptador oficial e deixa a base comum
 * controlar entrada, conciliação, previsão e efeitos. As duas usam o mesmo kernel e runtime reais.
 */
import type {
  EntityStateView,
  KernelEffect,
  PlayerSlot,
  PublicState,
} from '@sistemazero/core/multiplayer'
import {
  type Adapter,
  type AuthorizedEntityView,
  authorizedView,
  encodeParticipantState,
  encodePredictionRender,
  type ParticipantState,
} from '../../../adapter-runtime-contract'
import { createLocalRoom } from '../../../simulator/controller'
import { simulatorControls } from '../../../simulator/rulesControls'
import {
  type LocalRoomController,
  NETWORK_PRESETS,
  type NetworkProfile,
  type PlayerView,
} from '../../../simulator/types'
import { createGame3dAdapter } from '../../game3d'
import { GAME_3D_PRESENTATION } from '../../game3dPresentation'
import { createGame3dRuntimeBridge, type Game3dRuntimeHost } from '../../game3dRuntimeBridge'
import { GAME_3D_APPEARANCE } from './appearance'
import type { Game3dWindow } from './game3dWindow'

export const SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

/** Os modelos .glb aprovados do projeto de teste (a moeda tem um GLB próprio). */
export const GAME_3D_MODEL_NAMES: readonly string[] = ['moeda']

export interface Game3dSeat {
  readonly slot: PlayerSlot
  readonly window: Game3dWindow
  readonly bridge: Game3dRuntimeHost
  readonly view: PlayerView
}

export interface Game3dRoom {
  readonly room: LocalRoomController
  readonly rules: unknown
  readonly seats: ReadonlyMap<PlayerSlot, Game3dSeat>
  seat(slot: PlayerSlot): Game3dSeat
  /** Avança `count` ticks da sala e dois quadros do motor (60 Hz) por tick (30 Hz) em cada tela. */
  step(count?: number): Promise<void>
  /** O estado confirmado desta vaga (público e privado), como o adaptador o receberia. */
  state(slot: PlayerSlot): ParticipantState
  /** A entidade no estado confirmado desta vaga. */
  entity(slot: PlayerSlot, entityId: number): EntityStateView | null
  /** A vista autorizada de UMA entidade para esta vaga (o que a ponte pode mostrar). */
  view(slot: PlayerSlot, entityId: number): AuthorizedEntityView | null
  /** Os efeitos confirmados que chegaram a esta vaga. */
  effects(slot: PlayerSlot): readonly KernelEffect[]
  /** O movimento desta vaga no tick seguinte (controle descartável, como o teclado). */
  move(slot: PlayerSlot, values: readonly number[]): void
  /** Uma ação confirmável (botão ou coleta). Devolve o `operationId`. */
  action(slot: PlayerSlot, action: string, values?: readonly number[], entityId?: number): string
  /** Como ficou uma ação confirmável nesta vaga. */
  actionState(slot: PlayerSlot, operationId: string): string | null
  /** Recomeço da sala: as pontes limpam e a rodada nova começa. */
  reset(): Promise<void>
  close(): Promise<void>
}

export interface Game3dRoomOptions {
  rules: unknown
  kernel: { bytes: Uint8Array; hash: string }
  network?: NetworkProfile
  /**
   * Uma janela por vaga, com o runtime real: no Bun, `createGame3dWindow`; no navegador, um iframe
   * (abre de forma assíncrona, o runtime é um módulo).
   */
  windows: (slot: PlayerSlot) => Game3dWindow | Promise<Game3dWindow>
  camera?: 'follow-own' | 'project'
}

/** Explicit bridge-only probes, kept distinct from adapter integration. */
export function openGame3dRoom(options: Game3dRoomOptions): Promise<Game3dRoom> {
  return openSession(options)
}

/** The real adapter drives every input and every replica; no page-side reconciliation. */
export function openGame3dAdapterRoom(options: Game3dRoomOptions): Promise<Game3dRoom> {
  return openSession(options, createGame3dAdapter)
}

async function openSession(
  options: Game3dRoomOptions,
  createAdapter?: (bridge: Game3dRuntimeHost) => Adapter,
): Promise<Game3dRoom> {
  const room = await createLocalRoom({
    rules: options.rules,
    kernel: options.kernel,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    simulationId: 'a0000000-0000-4000-8000-000000000036',
    network: options.network ?? NETWORK_PRESETS.ideal,
    networkSeed: 0x36,
  })
  const controls = simulatorControls(options.rules)
  const definitions = new Map(
    ((options.rules as { entities?: readonly { id?: unknown }[] }).entities ?? []).flatMap(
      (entity, index) => (typeof entity.id === 'string' ? [[entity.id, index] as const] : []),
    ),
  )
  const seats = new Map<PlayerSlot, Game3dSeat>()
  const adapters = new Map<PlayerSlot, Adapter>()
  const windows = new Set<Game3dWindow>()
  async function disposeOwned() {
    const errors: unknown[] = []
    try {
      await room.dispose()
    } catch (error) {
      errors.push(error)
    }
    for (const adapter of adapters.values())
      try {
        adapter.detach()
      } catch (error) {
        errors.push(error)
      }
    for (const seat of seats.values())
      try {
        seat.bridge.dispose()
      } catch (error) {
        errors.push(error)
      }
    for (const window of windows)
      try {
        window.api.disposeAll()
      } catch (error) {
        errors.push(error)
      }
    if (errors.length) throw new AggregateError(errors, 'Falha ao descartar a partida 3D.')
  }
  try {
    for (const slot of SLOTS) await room.join(slot)
    await room.start()
    for (const slot of SLOTS) {
      const window = await options.windows(slot)
      windows.add(window)
      // A ponte nasce antes do jogo e acha a cena pelo aviso do próprio runtime.
      const bridge = createGame3dRuntimeBridge({
        api: window.api,
        events: window.events,
        rules: options.rules,
        appearance: GAME_3D_APPEARANCE,
        descriptor: GAME_3D_PRESENTATION,
        controls,
        approvedAsset: (kind, name) => kind === 'model3d' && GAME_3D_MODEL_NAMES.includes(name),
        hud: window.hud,
        ...(options.camera ? { camera: options.camera } : {}),
      })
      seats.set(slot, {
        slot,
        window,
        bridge,
        get view() {
          return room.view(slot)
        },
      })
      if (createAdapter) {
        const adapter = createAdapter(bridge)
        adapters.set(slot, adapter)
        await adapter.attach({ playerSlot: slot, rules: options.rules })
      }
      window.run()
    }
    // O aviso da cena nova sai numa microtarefa do runtime.
    await new Promise((done) => setTimeout(done, 0))
  } catch (error) {
    try {
      await disposeOwned()
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], 'Falha ao preparar e descartar a partida 3D.')
    }
    throw error
  }
  let pending: Promise<void> = Promise.resolve()
  let closing = false
  let disposal: Promise<void> | undefined
  function enqueue(work: () => Promise<void>) {
    if (closing) return Promise.reject(new Error('A partida 3D está encerrando.'))
    const operation = pending.then(work)
    pending = operation.then(
      () => undefined,
      () => undefined,
    )
    return operation
  }

  const state = (slot: PlayerSlot): ParticipantState => {
    const confirmed = room.view(slot).current().confirmed
    if (!confirmed) throw new Error(`A vaga ${slot} ainda não tem estado confirmado.`)
    return confirmed
  }

  const match: Game3dRoom = {
    room,
    rules: options.rules,
    seats,
    seat: (slot) => seats.get(slot)!,
    step(count = 1) {
      return enqueue(async () => {
        for (let index = 0; index < count; index++) {
          for (const [slot, adapter] of adapters) {
            for (const input of adapter.collectInput(room.stats().tick + 1)) {
              const request = { action: input.action, values: input.values }
              if (input.action === controls.movement?.action) room.view(slot).sendInput(request)
              else room.view(slot).sendAction(request)
            }
          }
          await room.step()
          for (const seat of seats.values()) {
            const adapter = adapters.get(seat.slot)
            const current = seat.view.current()
            if (adapter && current.confirmed) {
              adapter.applyConfirmed(encodeParticipantState(current.confirmed), current.effects)
              if (current.render) adapter.applyPredicted(encodePredictionRender(current.render))
            }
            seat.window.frame()
            seat.window.frame()
          }
        }
      })
    },
    state,
    entity(slot, entityId) {
      return state(slot).publicState.entities.find((item) => item.entityId === entityId) ?? null
    },
    view(slot, entityId) {
      const current = state(slot)
      const entity = current.publicState.entities.find((item) => item.entityId === entityId)
      return entity ? authorizedView(entity, current, definitions) : null
    },
    effects(slot) {
      return room.view(slot).current().effects
    },
    move(slot, values) {
      if (!controls.movement) throw new Error('As regras não têm ação de movimento.')
      room.view(slot).sendInput({ action: controls.movement.action, values })
    },
    action(slot, action, values = [], entityId) {
      return room
        .view(slot)
        .sendAction({ action, values, ...(entityId === undefined ? {} : { entityId }) })
    },
    actionState(slot, operationId) {
      return (
        room
          .view(slot)
          .current()
          .actions.find((item) => item.operationId === operationId)?.state ?? null
      )
    },
    reset() {
      return enqueue(async () => {
        for (const adapter of adapters.values()) adapter.detach()
        await room.reset()
        for (const seat of seats.values()) seat.bridge.clear()
        for (const [slot, adapter] of adapters)
          await adapter.attach({ playerSlot: slot, rules: options.rules })
        await room.start()
      })
    },
    close() {
      if (disposal) return disposal
      closing = true
      disposal = pending.then(disposeOwned).catch((error) => {
        disposal = undefined
        throw error
      })
      return disposal
    },
  }
  return match
}

/** O hash do estado público (o mesmo para as quatro vagas quando a sala está em dia). */
export async function publicHash(state: PublicState): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(state))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}
