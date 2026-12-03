/**
 * A sala local da MP-32 com o kernel qualificado e quatro janelas do Jogo 3D Avançado, cada uma com
 * a sua ponte (MP-37).
 *
 * Duas entradas explícitas, como na MP-36: `openGame3dAdvancedRoom` abre probes diretos da ponte
 * (os testes aplicam as vistas em passos nomeados); `openGame3dAdvancedAdapterRoom` liga o
 * adaptador fino e deixa a base comum controlar entrada, conciliação, previsão e efeitos. As duas
 * usam o mesmo kernel e o mesmo runtime reais.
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
import { createGame3dAdvancedAdapter } from '../../game3dAdvanced'
import { GAME_3D_ADVANCED_PRESENTATION } from '../../game3dAdvancedPresentation'
import {
  createGame3dAdvancedRuntimeBridge,
  type Game3dAdvancedRuntimeHost,
} from '../../game3dAdvancedRuntimeBridge'
import { GAME_3D_ADVANCED_APPEARANCE, GAME_3D_ADVANCED_REACTIONS } from './appearance'
import type { KitWindow } from './kitWindow'

export const SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

export interface Game3dAdvancedSeat {
  readonly slot: PlayerSlot
  readonly window: KitWindow
  readonly bridge: Game3dAdvancedRuntimeHost
  readonly adapter: Adapter | null
  readonly view: PlayerView
}

export interface Game3dAdvancedRoom {
  readonly room: LocalRoomController
  readonly rules: unknown
  readonly seats: ReadonlyMap<PlayerSlot, Game3dAdvancedSeat>
  seat(slot: PlayerSlot): Game3dAdvancedSeat
  /** Avança `count` ticks da sala e dois quadros do motor (60 Hz) por tick (30 Hz) em cada tela. */
  step(count?: number): Promise<void>
  /** O estado confirmado desta vaga (público e privado), como o adaptador o receberia. */
  state(slot: PlayerSlot): ParticipantState
  entity(slot: PlayerSlot, entityId: number): EntityStateView | null
  /** A vista autorizada de UMA entidade para esta vaga (o que a ponte pode mostrar). */
  view(slot: PlayerSlot, entityId: number): AuthorizedEntityView | null
  effects(slot: PlayerSlot): readonly KernelEffect[]
  move(slot: PlayerSlot, values: readonly number[]): void
  action(slot: PlayerSlot, action: string, values?: readonly number[], entityId?: number): string
  actionState(slot: PlayerSlot, operationId: string): string | null
  reset(): Promise<void>
  close(): Promise<void>
}

export interface Game3dAdvancedRoomOptions {
  rules: unknown
  kernel: { bytes: Uint8Array; hash: string }
  network?: NetworkProfile
  /** Uma janela por vaga, com o runtime real (no Bun, `createKitWindow`; no navegador, um iframe). */
  windows: (slot: PlayerSlot) => KitWindow | Promise<KitWindow>
  camera?: 'follow-own' | 'project'
}

/** Probes diretos da ponte, separados da integração com o adaptador. */
export function openGame3dAdvancedRoom(
  options: Game3dAdvancedRoomOptions,
): Promise<Game3dAdvancedRoom> {
  return openSession(options)
}

/** O adaptador real dirige toda entrada e toda réplica; nenhuma conciliação fora dele. */
export function openGame3dAdvancedAdapterRoom(
  options: Game3dAdvancedRoomOptions,
): Promise<Game3dAdvancedRoom> {
  return openSession(options, createGame3dAdvancedAdapter)
}

async function openSession(
  options: Game3dAdvancedRoomOptions,
  createAdapter?: (bridge: Game3dAdvancedRuntimeHost) => Adapter,
): Promise<Game3dAdvancedRoom> {
  const room = await createLocalRoom({
    rules: options.rules,
    kernel: options.kernel,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    simulationId: 'a0000000-0000-4000-8000-000000000037',
    network: options.network ?? NETWORK_PRESETS.ideal,
    networkSeed: 0x37,
  })
  const controls = simulatorControls(options.rules)
  const definitions = new Map(
    ((options.rules as { entities?: readonly { id?: unknown }[] }).entities ?? []).flatMap(
      (entity, index) => (typeof entity.id === 'string' ? [[entity.id, index] as const] : []),
    ),
  )
  const seats = new Map<PlayerSlot, Game3dAdvancedSeat>()
  const adapters = new Map<PlayerSlot, Adapter>()
  const windows = new Set<KitWindow>()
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
    if (errors.length) throw new AggregateError(errors, 'Falha ao descartar a arena 3D.')
  }
  try {
    for (const slot of SLOTS) await room.join(slot)
    await room.start()
    for (const slot of SLOTS) {
      const window = await options.windows(slot)
      windows.add(window)
      // A ponte nasce antes do jogo e acha a cena pelo aviso do próprio runtime.
      const bridge = createGame3dAdvancedRuntimeBridge({
        api: window.api,
        events: window.events,
        rules: options.rules,
        appearance: GAME_3D_ADVANCED_APPEARANCE,
        reactions: GAME_3D_ADVANCED_REACTIONS,
        descriptor: GAME_3D_ADVANCED_PRESENTATION,
        controls,
        hud: window.hud,
        ...(options.camera ? { camera: options.camera } : {}),
      })
      let adapter: Adapter | null = null
      if (createAdapter) {
        adapter = createAdapter(bridge)
        adapters.set(slot, adapter)
      }
      seats.set(slot, {
        slot,
        window,
        bridge,
        adapter,
        get view() {
          return room.view(slot)
        },
      })
      if (adapter) await adapter.attach({ playerSlot: slot, rules: options.rules })
      await window.run()
    }
    // O aviso da cena nova sai numa microtarefa do runtime.
    await new Promise((done) => setTimeout(done, 0))
  } catch (error) {
    try {
      await disposeOwned()
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], 'Falha ao preparar e descartar a arena 3D.')
    }
    throw error
  }
  let pending: Promise<void> = Promise.resolve()
  let closing = false
  let disposal: Promise<void> | undefined
  function enqueue(work: () => Promise<void>) {
    if (closing) return Promise.reject(new Error('A arena 3D está encerrando.'))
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

  const match: Game3dAdvancedRoom = {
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
