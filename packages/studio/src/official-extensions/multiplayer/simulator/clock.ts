import { TICK_MS } from './transport'

/**
 * O ritmo da sala local no navegador: 30 ticks por segundo, com passo fixo. O relógio de parede
 * só decide QUANTOS ticks pedir; o kernel continua sem relógio. Se a aba atrasar, o relógio
 * recupera no máximo `MAX_CATCH_UP_TICKS` de uma vez e descarta o resto, para não compensar
 * atraso sem limite. Um passo nunca começa antes do anterior terminar.
 */

export const MAX_CATCH_UP_TICKS = 5

export interface RoomClock {
  readonly running: boolean
  start(): void
  stop(): void
}

export interface RoomClockOptions {
  step(ticks: number): Promise<void>
  onError?(error: unknown): void
  now?(): number
  schedule?(callback: () => void): unknown
  cancel?(handle: unknown): void
}

export function createRoomClock(options: RoomClockOptions): RoomClock {
  const now = options.now ?? (() => performance.now())
  const schedule =
    options.schedule ??
    ((callback: () => void) =>
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(callback)
        : setTimeout(callback, TICK_MS))
  const cancel =
    options.cancel ??
    ((handle: unknown) => {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(handle as number)
      clearTimeout(handle as ReturnType<typeof setTimeout>)
    })
  let running = false
  let busy = false
  let handle: unknown = null
  let last = 0
  let carry = 0
  /** Cada `start()` abre uma volta nova: um passo de uma volta anterior não reagenda nada. */
  let lap = 0

  async function runStep(ticks: number, current: number) {
    try {
      await options.step(ticks)
    } catch (error) {
      if (current !== lap) return
      running = false
      cancel(handle)
      options.onError?.(error)
    } finally {
      // The actual pending step owns this fence across stop/start cycles.
      busy = false
    }
  }

  function frame(current: number) {
    if (!running || current !== lap) return
    handle = schedule(() => frame(current))
    if (busy) return
    const time = now()
    carry += time - last
    last = time
    let ticks = Math.floor(carry / TICK_MS)
    if (!ticks) return
    carry -= ticks * TICK_MS
    if (ticks > MAX_CATCH_UP_TICKS) {
      ticks = MAX_CATCH_UP_TICKS
      carry = 0
    }
    busy = true
    void runStep(ticks, current)
  }

  return {
    get running() {
      return running
    },
    start() {
      if (running) return
      running = true
      lap++
      last = now()
      carry = 0
      handle = schedule(() => frame(lap))
    },
    stop() {
      if (!running) return
      running = false
      lap++
      cancel(handle)
      handle = null
    },
  }
}
