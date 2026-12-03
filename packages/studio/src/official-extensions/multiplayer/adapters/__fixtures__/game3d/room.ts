/**
 * A sala local da MP-32 com o kernel qualificado e quatro janelas do Jogo 3D, cada uma com a sua
 * ponte (MP-36).
 *
 * Esta fixture NÃO liga entidade a réplica: não há reconciliação, fila de entrada nem dedupe de
 * efeitos (isso é do adaptador, que espera a base comum dos adaptadores). Ela só abre a sala,
 * avança os ticks e lê o estado de cada vaga; cada teste chama a ponte em passos explícitos com as
 * vistas autorizadas que ela devolve.
 */
import type {
  EntityStateView,
  KernelEffect,
  PlayerSlot,
  PublicState,
} from '@sistemazero/core/multiplayer'
import {
  type AuthorizedEntityView,
  authorizedView,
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

export async function openGame3dRoom(options: {
  rules: unknown
  kernel: { bytes: Uint8Array; hash: string }
  network?: NetworkProfile
  /**
   * Uma janela por vaga, com o runtime real: no Bun, `createGame3dWindow`; no navegador, um iframe
   * (abre de forma assíncrona, o runtime é um módulo).
   */
  windows: (slot: PlayerSlot) => Game3dWindow | Promise<Game3dWindow>
  camera?: 'follow-own' | 'project'
}): Promise<Game3dRoom> {
  const room = await createLocalRoom({
    rules: options.rules,
    kernel: options.kernel,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    simulationId: 'a0000000-0000-4000-8000-000000000036',
    network: options.network ?? NETWORK_PRESETS.ideal,
    networkSeed: 0x36,
  })
  for (const slot of SLOTS) await room.join(slot)
  await room.start()
  const controls = simulatorControls(options.rules)
  const definitions = new Map(
    ((options.rules as { entities?: readonly { id?: unknown }[] }).entities ?? []).flatMap(
      (entity, index) => (typeof entity.id === 'string' ? [[entity.id, index] as const] : []),
    ),
  )
  const seats = new Map<PlayerSlot, Game3dSeat>()
  for (const slot of SLOTS) {
    const window = await options.windows(slot)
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
    window.run()
    seats.set(slot, { slot, window, bridge, view: room.view(slot) })
  }
  // O aviso da cena nova sai numa microtarefa do runtime.
  await new Promise((done) => setTimeout(done, 0))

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
    async step(count = 1) {
      for (let index = 0; index < count; index++) {
        await room.step()
        for (const seat of seats.values()) {
          seat.window.frame()
          seat.window.frame()
        }
      }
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
    async reset() {
      await room.reset()
      for (const seat of seats.values()) seat.bridge.clear()
      await room.start()
    },
    async close() {
      await room.dispose()
      for (const seat of seats.values()) {
        seat.bridge.dispose()
        // Como a página fechando: o runtime de cada janela libera cenas, caches e listeners.
        seat.window.api.disposeAll()
      }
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
