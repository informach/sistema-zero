/**
 * A sala local da MP-32 com o kernel qualificado e quatro telas Turtle (MP-39), cada uma com o
 * renderizador real, a ponte tipada e o adaptador fino. A base comum (`createReplicaAdapter`)
 * controla entrada, conciliação, previsão, gerações e efeitos; aqui só se move a sala e se entregam
 * os estados, como a sessão do navegador faria.
 */
import type {
  EntityStateView,
  KernelEffect,
  PlayerSlot,
  PublicState,
} from '@sistemazero/core/multiplayer'
import {
  type Adapter,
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
import { createPythonTurtleAdapter } from '../../pythonTurtle'
import { PYTHON_TURTLE_PRESENTATION } from '../../pythonTurtlePresentation'
import {
  createPythonTurtleRuntimeBridge,
  type PythonTurtleRuntimeHost,
} from '../../pythonTurtleRuntimeBridge'
import { TURTLE_APPEARANCE, TURTLE_DEFINITIONS } from './appearance'
import { TURTLE_DRAWING_BUDGET, TURTLE_PALETTE } from './layout'
import { createTurtleScreen, type TurtleScreen } from './screen'

export const SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

export interface TurtleSeat {
  readonly slot: PlayerSlot
  readonly screen: TurtleScreen
  readonly bridge: PythonTurtleRuntimeHost
  readonly adapter: Adapter
  readonly view: PlayerView
  readonly errors: unknown[]
}

export interface TurtleRoom {
  readonly room: LocalRoomController
  readonly rules: unknown
  seat(slot: PlayerSlot): TurtleSeat
  /** Avança `count` ticks e entrega o estado confirmado a cada tela, esperando os lotes. */
  step(count?: number): Promise<void>
  state(slot: PlayerSlot): ParticipantState
  entities(slot: PlayerSlot, definitionId?: string): readonly EntityStateView[]
  effects(slot: PlayerSlot): readonly KernelEffect[]
  action(slot: PlayerSlot, action: string, values?: readonly number[]): string
  actionState(slot: PlayerSlot, operationId: string): string | null
  /**
   * Nova execução do programa na tela (parar e rodar de novo): renderizador novo, ponte e
   * adaptador novos, e o estado confirmado atual reconstrói a partida.
   */
  rerun(slot: PlayerSlot, screen?: () => Promise<TurtleScreen>): Promise<TurtleSeat>
  /** A tela sai da partida (o adaptador solta tudo) e volta depois, com o estado atual. */
  leaveScreen(slot: PlayerSlot): void
  rejoinScreen(slot: PlayerSlot): Promise<void>
  reset(): Promise<void>
  close(): Promise<void>
}

export interface TurtleRoomOptions {
  rules: unknown
  kernel: { bytes: Uint8Array; hash: string }
  network?: NetworkProfile
  simulationId?: string
  /** Entrega os quadros de animação pendentes (a pintura da camada da partida). */
  frames(): void
  /** Outra tela para uma vaga (por exemplo, a do programa Python real). */
  screens?: (slot: PlayerSlot) => Promise<TurtleScreen> | null
}

export async function openTurtleRoom(options: TurtleRoomOptions): Promise<TurtleRoom> {
  const room = await createLocalRoom({
    rules: options.rules,
    kernel: options.kernel,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    simulationId: options.simulationId ?? 'a0000000-0000-4000-8000-000000000039',
    network: options.network ?? NETWORK_PRESETS.ideal,
    networkSeed: 0x39,
  })
  const controls = simulatorControls(options.rules)
  const seats = new Map<PlayerSlot, TurtleSeat>()
  const away = new Set<PlayerSlot>()

  async function seatFor(
    slot: PlayerSlot,
    make: () => Promise<TurtleScreen> = () => options.screens?.(slot) ?? createTurtleScreen(),
  ): Promise<TurtleSeat> {
    const screen = await make()
    const errors: unknown[] = []
    const bridge = createPythonTurtleRuntimeBridge({
      target: screen.target,
      definitions: TURTLE_DEFINITIONS,
      appearance: TURTLE_APPEARANCE,
      palette: TURTLE_PALETTE,
      descriptor: PYTHON_TURTLE_PRESENTATION,
      controls,
      drawingBudget: TURTLE_DRAWING_BUDGET,
      onError: (error) => errors.push(error),
    })
    const adapter = createPythonTurtleAdapter(bridge)
    await adapter.attach({ playerSlot: slot, rules: options.rules })
    return {
      slot,
      screen,
      bridge,
      adapter,
      errors,
      get view() {
        return room.view(slot)
      },
    }
  }

  function release(seat: TurtleSeat) {
    const errors: unknown[] = []
    for (const work of [
      () => seat.adapter.detach(),
      () => seat.bridge.dispose(),
      () => seat.screen.dispose(),
    ])
      try {
        work()
      } catch (error) {
        errors.push(error)
      }
    if (errors.length) throw new AggregateError(errors, 'Falha ao descartar uma tela Turtle.')
  }

  async function deliver(seat: TurtleSeat) {
    const current = seat.view.current()
    if (current.confirmed) {
      seat.adapter.applyConfirmed(encodeParticipantState(current.confirmed), current.effects)
      if (current.render) seat.adapter.applyPredicted(encodePredictionRender(current.render))
    }
    await seat.bridge.flush()
  }

  try {
    for (const slot of SLOTS) await room.join(slot)
    await room.start()
    for (const slot of SLOTS) seats.set(slot, await seatFor(slot))
  } catch (error) {
    for (const seat of seats.values()) release(seat)
    await room.dispose()
    throw error
  }

  let pending: Promise<void> = Promise.resolve()
  let closing = false
  let disposal: Promise<void> | undefined
  function enqueue<T>(work: () => Promise<T>): Promise<T> {
    if (closing) return Promise.reject(new Error('A sala Turtle está encerrando.'))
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

  return {
    room,
    rules: options.rules,
    seat: (slot) => seats.get(slot)!,
    step(count = 1) {
      return enqueue(async () => {
        for (let index = 0; index < count; index++) {
          for (const [slot, seat] of seats) {
            if (away.has(slot)) continue
            for (const input of seat.adapter.collectInput(room.stats().tick + 1)) {
              const request = { action: input.action, values: input.values }
              if (input.action === controls.movement?.action) room.view(slot).sendInput(request)
              else room.view(slot).sendAction(request)
            }
          }
          await room.step()
          for (const [slot, seat] of seats) if (!away.has(slot)) await deliver(seat)
          options.frames()
        }
      })
    },
    state,
    entities(slot, definitionId) {
      const entities = state(slot).publicState.entities
      return definitionId
        ? entities.filter((entity) => entity.definitionId === definitionId)
        : entities
    },
    effects: (slot) => room.view(slot).current().effects,
    action(slot, action, values = []) {
      return room.view(slot).sendAction({ action, values })
    },
    actionState(slot, operationId) {
      return (
        room
          .view(slot)
          .current()
          .actions.find((item) => item.operationId === operationId)?.state ?? null
      )
    },
    rerun(slot, screen) {
      return enqueue(async () => {
        release(seats.get(slot)!)
        const seat = await seatFor(slot, screen)
        seats.set(slot, seat)
        await deliver(seat)
        options.frames()
        return seat
      })
    },
    leaveScreen(slot) {
      const seat = seats.get(slot)!
      seat.adapter.detach()
      seat.bridge.clear()
      away.add(slot)
    },
    rejoinScreen(slot) {
      return enqueue(async () => {
        const seat = seats.get(slot)!
        away.delete(slot)
        await seat.adapter.attach({ playerSlot: slot, rules: options.rules })
        await deliver(seat)
        options.frames()
      })
    },
    reset() {
      return enqueue(async () => {
        for (const seat of seats.values()) seat.adapter.detach()
        await room.reset()
        for (const seat of seats.values()) seat.bridge.clear()
        for (const [slot, seat] of seats)
          await seat.adapter.attach({ playerSlot: slot, rules: options.rules })
        await room.start()
      })
    },
    close() {
      if (disposal) return disposal
      closing = true
      disposal = pending.then(async () => {
        const errors: unknown[] = []
        try {
          await room.dispose()
        } catch (error) {
          errors.push(error)
        }
        for (const seat of seats.values())
          try {
            release(seat)
          } catch (error) {
            errors.push(error)
          }
        if (errors.length) throw new AggregateError(errors, 'Falha ao descartar a sala Turtle.')
      })
      return disposal
    },
  }
}

/** O hash do estado público (o mesmo para as quatro vagas quando a sala está em dia). */
export async function publicHash(state: PublicState): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(state))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}
