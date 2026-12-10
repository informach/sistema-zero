/**
 * Canvas de prova para o Pygame Zero no Bun (MP-40): o happy-dom não desenha, então cada contexto
 * 2D registra as chamadas, e o quadro de animação é entregue à mão com um relógio que anda um
 * quadro do jogo (1/60 s) por entrega. Os pixels de verdade são conferidos no navegador
 * (e2e-runtime/python-pgzero-multiplayer.spec.ts).
 */

export interface PgzeroDrawCall {
  readonly name: string
  readonly args: readonly unknown[]
  readonly fillStyle: unknown
}

export interface PgzeroRecordingCanvas {
  /** As últimas chamadas que um canvas recebeu (no máximo `KEEP`). */
  calls(canvas: Element | null | undefined): readonly PgzeroDrawCall[]
  /** Entrega os quadros de animação pendentes (o jogo da criança e a camada da partida). */
  frames(): number
  pendingFrames(): number
  restore(): void
}

/** Só o fim do registro: os ciclos medem a memória, e o registro não pode ser o vazamento. */
const KEEP = 400

export function installPgzeroCanvas(): PgzeroRecordingCanvas {
  const originalContext = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext')
  const originalOffscreen = Object.getOwnPropertyDescriptor(globalThis, 'OffscreenCanvas')
  const originalRaf = globalThis.requestAnimationFrame
  const originalCancel = globalThis.cancelAnimationFrame
  const logs = new WeakMap<object, PgzeroDrawCall[]>()
  const callbacks = new Map<number, FrameRequestCallback>()
  let serial = 0
  let clock = 0

  function context(owner: object) {
    const state: Record<string | symbol, unknown> = { fillStyle: '#000000' }
    const log = logs.get(owner) ?? []
    logs.set(owner, log)
    return new Proxy(state, {
      get(target, property) {
        if (property in target) return target[property]
        if (property === 'measureText')
          return (text: string) => ({
            width: String(text).length * 7,
            fontBoundingBoxAscent: 8,
            fontBoundingBoxDescent: 2,
          })
        if (property === 'getImageData')
          return (_x: number, _y: number, w: number, h: number) => {
            log.push({ name: 'getImageData', args: [], fillStyle: target.fillStyle })
            return { data: new Uint8ClampedArray(w * h * 4).fill(9) }
          }
        return (...args: unknown[]) => {
          log.push({ name: String(property), args, fillStyle: target.fillStyle })
          if (log.length > KEEP) log.splice(0, log.length - KEEP)
        }
      },
      set(target, property, value) {
        target[property] = value
        return true
      },
    })
  }

  class FakeOffscreenCanvas {
    constructor(
      public width: number,
      public height: number,
    ) {}
    getContext() {
      return context(this)
    }
  }

  globalThis.requestAnimationFrame = (fn) => {
    callbacks.set(++serial, fn)
    return serial
  }
  globalThis.cancelAnimationFrame = (id) => {
    callbacks.delete(id)
  }
  Object.defineProperty(globalThis, 'OffscreenCanvas', {
    configurable: true,
    value: FakeOffscreenCanvas,
  })
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value(this: HTMLCanvasElement) {
      return context(this)
    },
  })

  return {
    calls: (canvas) => (canvas ? (logs.get(canvas) ?? []) : []),
    frames() {
      let delivered = 0
      // Cada rodada entrega os pedidos de agora; um pedido feito durante a entrega fica para a
      // próxima rodada, com o relógio um quadro à frente (no máximo algumas rodadas).
      for (let round = 0; round < 8 && callbacks.size; round++) {
        clock += 1000 / 60
        for (const [id, fn] of [...callbacks]) {
          callbacks.delete(id)
          fn(clock)
          delivered++
        }
      }
      return delivered
    },
    pendingFrames: () => callbacks.size,
    restore() {
      if (originalContext)
        Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', originalContext)
      if (originalOffscreen) Object.defineProperty(globalThis, 'OffscreenCanvas', originalOffscreen)
      else Reflect.deleteProperty(globalThis, 'OffscreenCanvas')
      globalThis.requestAnimationFrame = originalRaf
      globalThis.cancelAnimationFrame = originalCancel
    },
  }
}
