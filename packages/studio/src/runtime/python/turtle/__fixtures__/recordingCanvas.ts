/**
 * Canvas de prova para os testes do Turtle no Bun (o happy-dom não desenha): cada contexto 2D
 * registra as chamadas de desenho com a cor e a espessura daquele momento, e as pinturas são
 * separadas pelo `clearRect` do começo de cada quadro. Os pixels de verdade são conferidos no
 * navegador (e2e-runtime/python-turtle-multiplayer.spec.ts).
 */

export interface DrawCall {
  readonly name: string
  readonly args: readonly unknown[]
  readonly strokeStyle: unknown
  readonly fillStyle: unknown
  readonly lineWidth: unknown
}

export interface RecordingCanvas {
  /** As chamadas da última pintura completa (do último `clearRect` em diante). */
  lastPaint(canvas: HTMLCanvasElement | null): readonly DrawCall[]
  paints(canvas: HTMLCanvasElement | null): number
  /** Entrega os quadros de animação pendentes (a pintura da camada da partida). */
  frames(): number
  pendingFrames(): number
  restore(): void
}

export function installRecordingCanvas(): RecordingCanvas {
  const originalContext = HTMLCanvasElement.prototype.getContext
  const originalPath = globalThis.Path2D
  const originalRaf = globalThis.requestAnimationFrame
  const originalCancel = globalThis.cancelAnimationFrame
  // Só a pintura atual de cada canvas e a contagem: os ciclos medem a memória do processo, e
  // guardar todas as pinturas faria do próprio teste o vazamento.
  const logs = new WeakMap<HTMLCanvasElement, { count: number; current: DrawCall[] }>()
  const callbacks = new Map<number, FrameRequestCallback>()
  let serial = 0
  globalThis.requestAnimationFrame = (fn) => {
    callbacks.set(++serial, fn)
    return serial
  }
  globalThis.cancelAnimationFrame = (id) => {
    callbacks.delete(id)
  }
  globalThis.Path2D = class {
    moveTo() {}
    lineTo() {}
    closePath() {}
  } as unknown as typeof Path2D
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value(this: HTMLCanvasElement) {
      const state: Record<string | symbol, unknown> = {
        strokeStyle: '#000000',
        fillStyle: '#000000',
        lineWidth: 1,
      }
      const paints = logs.get(this) ?? { count: 0, current: [] }
      logs.set(this, paints)
      return new Proxy(state, {
        get(target, property) {
          if (property in target) return target[property]
          if (property === 'measureText')
            return (text: string) => ({ width: String(text).length * 7 })
          if (property === 'isPointInPath' || property === 'isPointInStroke') return () => false
          return (...args: unknown[]) => {
            if (property === 'clearRect') {
              paints.count++
              paints.current = []
            }
            paints.current.push({
              name: String(property),
              args,
              strokeStyle: target.strokeStyle,
              fillStyle: target.fillStyle,
              lineWidth: target.lineWidth,
            })
          }
        },
        set(target, property, value) {
          target[property] = value
          return true
        },
      })
    },
  })
  return {
    lastPaint(canvas) {
      if (!canvas) return []
      return logs.get(canvas)?.current ?? []
    },
    paints(canvas) {
      if (!canvas) return 0
      return logs.get(canvas)?.count ?? 0
    },
    frames() {
      let delivered = 0
      while (callbacks.size) {
        const [id, fn] = [...callbacks][0]!
        callbacks.delete(id)
        fn(performance.now())
        delivered++
      }
      return delivered
    },
    pendingFrames: () => callbacks.size,
    restore() {
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
        configurable: true,
        value: originalContext,
      })
      globalThis.Path2D = originalPath
      globalThis.requestAnimationFrame = originalRaf
      globalThis.cancelAnimationFrame = originalCancel
    },
  }
}

/** Quantas linhas (traços com mais de um ponto) e discos (pontos soltos) de uma cor a pintura tem. */
export function sharedMarks(paint: readonly DrawCall[], color: string) {
  let lines = 0
  let dots = 0
  for (const [index, call] of paint.entries()) {
    if (call.name === 'stroke' && call.args.length === 0 && call.strokeStyle === color) lines++
    // Um disco é um `arc` preenchido; o corpo de uma tartaruga da mesma cor não conta.
    if (
      call.name === 'fill' &&
      call.args.length === 0 &&
      call.fillStyle === color &&
      paint[index - 1]?.name === 'arc'
    )
      dots++
  }
  return { lines, dots }
}
