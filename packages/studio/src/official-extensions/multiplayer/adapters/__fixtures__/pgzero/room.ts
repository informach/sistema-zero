/**
 * A sala local da MP-32 com o kernel qualificado e quatro telas Pygame Zero (MP-40), cada uma com o
 * renderizador real, a ponte tipada e o adaptador fino. A base comum (`createReplicaAdapter`)
 * controla entrada, conciliação, previsão, gerações e efeitos; aqui só se move a sala.
 *
 * O estado confirmado chega pela assinatura de cada vaga (`PlayerView.subscribeConfirmations`), com
 * o pacote completo de cada tick: a lista de 50 efeitos da vista do painel é só resumo e não é usada
 * como transporte. A previsão de quem joga entra depois de cada tick, como a sessão faria.
 */
import type {
  ConfirmedSnapshot,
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
import {
  createPythonCanvasRuntimeBridge,
  type PythonCanvasBridgeOptions,
  type PythonCanvasEngineId,
  type PythonCanvasRuntimeHost,
  pythonCanvasShapes,
} from '../../pythonCanvasRuntimeBridge'
import { createPythonPgzeroAdapter } from '../../pythonPgzero'
import { PYTHON_PGZERO_PRESENTATION } from '../../pythonPgzeroPresentation'
import { createPythonPygameAdapter } from '../../pythonPygame'
import { PYTHON_PYGAME_PRESENTATION } from '../../pythonPygamePresentation'
import { createPythonRaylib2dAdapter } from '../../pythonRaylib2d'
import { createPythonRaylib3dAdapter } from '../../pythonRaylib3d'
import {
  PYTHON_RAYLIB2D_PRESENTATION,
  PYTHON_RAYLIB3D_PRESENTATION,
} from '../../pythonRaylibPresentation'
import { PYGAME_APPEARANCE } from '../pygame/appearance'
import {
  PGZERO_APPEARANCE,
  PGZERO_DEFINITIONS,
  PGZERO_PRIVATE_FIELD,
  PGZERO_TEAMS,
} from './appearance'
import { PGZERO_PALETTE } from './layout'
import { createPgzeroScreen, type PgzeroScreen } from './screen'

export const SLOTS: readonly PlayerSlot[] = [1, 2, 3, 4]

export interface PgzeroSeat {
  readonly slot: PlayerSlot
  readonly screen: PgzeroScreen
  readonly bridge: PythonCanvasRuntimeHost
  readonly adapter: Adapter
  readonly view: PlayerView
  /** Erros da ponte e do adaptador (lote recusado, estado inválido). */
  readonly errors: unknown[]
  /** Pacotes completos recebidos pela assinatura e os efeitos que vieram neles. */
  readonly received: { snapshots: number; effects: number }
  /** Por que a assinatura fechou (se fechou). */
  readonly closed: string[]
}

export interface PgzeroRoom {
  readonly room: LocalRoomController
  readonly rules: unknown
  seat(slot: PlayerSlot): PgzeroSeat
  /**
   * Avança `count` ticks; antes de cada um, o jogo de cada tela pinta `childFrames(slot)` quadros
   * (o FPS local da criança, que não pode mudar nada da partida).
   */
  step(count?: number): Promise<void>
  state(slot: PlayerSlot): ParticipantState
  entities(slot: PlayerSlot, definitionId?: string): readonly EntityStateView[]
  effects(slot: PlayerSlot): readonly KernelEffect[]
  /** Nova execução do programa na tela: renderizador, ponte e adaptador novos. */
  rerun(slot: PlayerSlot): Promise<PgzeroSeat>
  /** A tela sai da partida (o adaptador solta tudo) e volta depois, com o estado atual. */
  leaveScreen(slot: PlayerSlot): void
  rejoinScreen(slot: PlayerSlot): Promise<void>
  reset(): Promise<void>
  close(): Promise<void>
}

export interface PgzeroRoomOptions {
  rules: unknown
  kernel: { bytes: Uint8Array; hash: string }
  network?: NetworkProfile
  simulationId?: string
  /** Entrega os quadros de animação pendentes (o jogo da criança e a camada da partida). */
  frames(): void
  /** Quantos quadros o jogo de cada tela pinta por tick do kernel (padrão 2: 60 por segundo). */
  childFrames?(slot: PlayerSlot): number
  /** Outra tela para uma vaga (por exemplo, a do jogo Python real). */
  screens?(slot: PlayerSlot): PgzeroScreen | null
  /**
   * O motor de canvas da partida (padrão: o Pygame Zero). O pygame-ce e o Raylib usam a mesma
   * camada (aqui no renderizador do Pygame Zero, que a hospeda no Bun), com a aparência sem imagem.
   */
  engine?: PythonCanvasEngineId
  /** Outras definições e aparências (o parque 3D do Raylib 3D); padrão: as naves. */
  definitions?: readonly string[]
  appearance?: PythonCanvasBridgeOptions['appearance']
  teams?: PythonCanvasBridgeOptions['teams']
  privateField?: PythonCanvasBridgeOptions['privateField']
}

const DESCRIPTORS = {
  'python-pgzero': PYTHON_PGZERO_PRESENTATION,
  'python-pygame': PYTHON_PYGAME_PRESENTATION,
  'python-raylib-2d': PYTHON_RAYLIB2D_PRESENTATION,
  'python-raylib-3d': PYTHON_RAYLIB3D_PRESENTATION,
} as const
function adapterFor(engine: PythonCanvasEngineId, bridge: PythonCanvasRuntimeHost): Adapter {
  switch (engine) {
    case 'python-pygame':
      return createPythonPygameAdapter(bridge as PythonCanvasRuntimeHost<'python-pygame'>)
    case 'python-raylib-2d':
      return createPythonRaylib2dAdapter(bridge as PythonCanvasRuntimeHost<'python-raylib-2d'>)
    case 'python-raylib-3d':
      return createPythonRaylib3dAdapter(bridge as PythonCanvasRuntimeHost<'python-raylib-3d'>)
    default:
      return createPythonPgzeroAdapter(bridge as PythonCanvasRuntimeHost<'python-pgzero'>)
  }
}

export async function openPgzeroRoom(options: PgzeroRoomOptions): Promise<PgzeroRoom> {
  const room = await createLocalRoom({
    rules: options.rules,
    kernel: options.kernel,
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    simulationId: options.simulationId ?? 'a0000000-0000-4000-8000-000000000040',
    network: options.network ?? NETWORK_PRESETS.ideal,
    networkSeed: 0x40,
  })
  const controls = simulatorControls(options.rules)
  const shapes = pythonCanvasShapes(options.rules)
  const engine = options.engine ?? 'python-pgzero'
  const pixels = engine !== 'python-pgzero'
  const seats = new Map<PlayerSlot, PgzeroSeat>()
  const subscriptions = new Map<PlayerSlot, () => void>()
  const away = new Set<PlayerSlot>()
  const childX = new Map<PlayerSlot, number>()
  // O relógio da entrada anda com os ticks (1/30 s cada): o limite de 30 intenções por segundo e
  // as soltas que esperam a vez caem sempre no mesmo tick, e o replay é determinístico.
  let now = 0
  let timerId = 0
  const timers = new Map<number, { at: number; run(): void }>()
  const clock = {
    now: () => now,
    setTimer(run: () => void, ms: number) {
      timers.set(++timerId, { at: now + ms, run })
      return timerId
    },
    clearTimer(id: unknown) {
      timers.delete(id as number)
    },
  }
  function advance(ms: number) {
    const end = now + ms
    for (;;) {
      const due = [...timers]
        .filter(([, timer]) => timer.at <= end)
        .sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]
      if (!due) break
      timers.delete(due[0])
      now = Math.max(now, due[1].at)
      due[1].run()
    }
    now = end
  }

  async function seatFor(slot: PlayerSlot): Promise<PgzeroSeat> {
    const screen = options.screens?.(slot) ?? createPgzeroScreen(options.frames)
    // O jogo da criança abre a tela dele antes da partida chegar.
    if (screen.scripted) await screen.child(100)
    const errors: unknown[] = []
    const bridge = createPythonCanvasRuntimeBridge(engine, {
      target: screen.target,
      definitions: options.definitions ?? PGZERO_DEFINITIONS,
      appearance: options.appearance ?? (pixels ? PYGAME_APPEARANCE : PGZERO_APPEARANCE),
      shapes,
      palette: PGZERO_PALETTE,
      descriptor: DESCRIPTORS[engine],
      controls,
      teams: options.teams ?? PGZERO_TEAMS,
      privateField: options.privateField ?? PGZERO_PRIVATE_FIELD,
      onError: (error) => errors.push(error),
      clock,
    })
    const adapter = adapterFor(engine, bridge)
    await adapter.attach({ playerSlot: slot, rules: options.rules })
    return {
      slot,
      screen,
      bridge,
      adapter,
      errors,
      received: { snapshots: 0, effects: 0 },
      closed: [],
      get view() {
        return room.view(slot)
      },
    }
  }

  /** Assina as confirmações completas da vaga e as entrega ao adaptador desta tela. */
  function subscribe(seat: PgzeroSeat) {
    subscriptions.get(seat.slot)?.()
    const stop = room.view(seat.slot).subscribeConfirmations(
      (snapshot: ConfirmedSnapshot) => {
        seat.received.snapshots++
        seat.received.effects += snapshot.effects.length
        try {
          seat.adapter.applyConfirmed(encodeParticipantState(snapshot), snapshot.effects)
        } catch (error) {
          seat.errors.push(error)
        }
      },
      (reason) => {
        seat.closed.push(reason)
      },
    )
    subscriptions.set(seat.slot, stop)
  }

  function unsubscribe(slot: PlayerSlot) {
    subscriptions.get(slot)?.()
    subscriptions.delete(slot)
  }

  function release(seat: PgzeroSeat) {
    unsubscribe(seat.slot)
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
    if (errors.length) throw new AggregateError(errors, 'Falha ao descartar uma tela Pygame Zero.')
  }

  async function predicted(seat: PgzeroSeat) {
    const current = seat.view.current()
    if (current.confirmed && current.render)
      seat.adapter.applyPredicted(encodePredictionRender(current.render))
    await seat.bridge.flush()
  }

  try {
    for (const slot of SLOTS) await room.join(slot)
    await room.start()
    for (const slot of SLOTS) seats.set(slot, await seatFor(slot))
    await room.step()
    for (const seat of seats.values()) subscribe(seat)
    for (const seat of seats.values()) await predicted(seat)
  } catch (error) {
    for (const seat of seats.values()) release(seat)
    await room.dispose()
    throw error
  }

  let pending: Promise<void> = Promise.resolve()
  let closing = false
  let disposal: Promise<void> | undefined
  function enqueue<T>(work: () => Promise<T>): Promise<T> {
    if (closing) return Promise.reject(new Error('A sala Pygame Zero está encerrando.'))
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
          // O jogo de cada criança no ritmo dela (o FPS local não muda a partida).
          for (const [slot, seat] of seats) {
            if (away.has(slot) || !seat.screen.scripted) continue
            const frames = options.childFrames?.(slot) ?? 2
            for (let frame = 0; frame < frames; frame++) {
              const x = ((childX.get(slot) ?? 100) + 3) % 600
              childX.set(slot, x)
              await seat.screen.child(x)
            }
          }
          advance(1000 / 30)
          for (const [slot, seat] of seats) {
            if (away.has(slot)) continue
            for (const input of seat.adapter.collectInput(room.stats().tick + 1)) {
              const request = { action: input.action, values: input.values }
              if (input.action === controls.movement?.action) room.view(slot).sendInput(request)
              else room.view(slot).sendAction(request)
            }
          }
          await room.step()
          for (const [slot, seat] of seats) if (!away.has(slot)) await predicted(seat)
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
    rerun(slot) {
      return enqueue(async () => {
        release(seats.get(slot)!)
        const seat = await seatFor(slot)
        seats.set(slot, seat)
        subscribe(seat)
        await predicted(seat)
        options.frames()
        return seat
      })
    },
    leaveScreen(slot) {
      const seat = seats.get(slot)!
      unsubscribe(slot)
      seat.adapter.detach()
      seat.bridge.clear()
      away.add(slot)
    },
    rejoinScreen(slot) {
      return enqueue(async () => {
        const seat = seats.get(slot)!
        away.delete(slot)
        await seat.adapter.attach({ playerSlot: slot, rules: options.rules })
        subscribe(seat)
        await predicted(seat)
        options.frames()
      })
    },
    reset() {
      return enqueue(async () => {
        for (const slot of SLOTS) unsubscribe(slot)
        for (const seat of seats.values()) seat.adapter.detach()
        await room.reset()
        for (const seat of seats.values()) seat.bridge.clear()
        for (const [slot, seat] of seats)
          await seat.adapter.attach({ playerSlot: slot, rules: options.rules })
        await room.start()
        await room.step()
        for (const seat of seats.values()) subscribe(seat)
        for (const seat of seats.values()) await predicted(seat)
      })
    },
    close() {
      if (disposal) return disposal
      closing = true
      disposal = pending.then(async () => {
        const errors: unknown[] = []
        for (const slot of SLOTS) unsubscribe(slot)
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
        if (errors.length)
          throw new AggregateError(errors, 'Falha ao descartar a sala Pygame Zero.')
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
