/**
 * A camada de quem hospeda no renderizador Turtle (MP-39). Fica fora da cena da criança: o Python
 * não a vê, o `clear()`, o `reset()`, o `bye()` e o `delete all` da criança não a tocam, e o clique
 * e a pose da missão não a encontram. O conteúdo vem só dos lotes validados do anfitrião.
 *
 * Um lote é aplicado inteiro ou nada: se o resultado passar do orçamento, a camada fica como
 * estava e o erro volta ao anfitrião. Depois do descarte nada é aplicado nem avisado.
 */
import {
  TURTLE_PRESENTATION_LIMITS as LIMITS,
  readTurtlePresentationKey,
  type TurtlePresentationBatch,
  TurtlePresentationError,
  type TurtlePresentationOperation,
  type TurtlePresentationPoint,
} from './presentationProtocol'

export type Sprite = Omit<Extract<TurtlePresentationOperation, { op: 'sprite' }>, 'op'>
export type Stroke = Omit<Extract<TurtlePresentationOperation, { op: 'stroke' }>, 'op'>
export type View = { zoom: 1 | 2; x: number; y: number }

export interface TurtleHostPresentationCounts {
  readonly layer: number
  readonly sprites: number
  readonly strokes: number
  readonly points: number
  /** Quem ouve as teclas da partida (a ponte da execução atual). */
  readonly listeners: number
}

export type TurtleHostKeyListener = (key: string, down: boolean) => void

/** O que a camada mostra agora (só para quem hospeda: o Python nunca recebe isto). */
export interface TurtleHostPresentationContents {
  readonly layer: number
  readonly sprites: readonly Readonly<Sprite>[]
  readonly strokes: readonly Readonly<Stroke>[]
  readonly hud: readonly string[]
  readonly notice: string | null
  readonly view: Readonly<View>
}

export interface TurtleHostPresentation {
  /** Aplica um lote já validado. Uma camada menor que a atual é de uma ponte antiga: `stale`. */
  apply(batch: TurtlePresentationBatch): 'applied' | 'stale'
  /** Alguma camada foi aberta e ainda não foi descartada. */
  live(): boolean
  counts(): TurtleHostPresentationCounts
  /** Owner-only identity check without copying the draw list. */
  ownsSprite(layer: number, spriteId: number): boolean
  inspect(): TurtleHostPresentationContents
  /** Desenha no espaço da cena (origem no centro, y para baixo). */
  draw(ctx: CanvasRenderingContext2D): void
  /** Desenha o placar e o aviso no espaço da tela. */
  drawOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void
  /**
   * Uma tecla do canvas; só sai para o anfitrião com uma camada viva e sem repetição. `code` é a
   * tecla física: a soltura sai com o mesmo nome da pressão, mesmo que o Shift mude o `key`.
   */
  key(code: string, key: string, down: boolean, repeat: boolean): void
  /** Solta as teclas presas (perda de foco). */
  release(): void
  subscribeKeys(listener: TurtleHostKeyListener): () => void
  dispose(): void
}

const HELD_KEYS = 16
const TURTLE_SHAPE: readonly TurtlePresentationPoint[] = [
  [1, 0],
  [-0.8, -0.65],
  [-0.45, 0],
  [-0.8, 0.65],
]

function pointsOf(strokes: ReadonlyMap<number, Stroke>) {
  let total = 0
  for (const stroke of strokes.values()) total += stroke.points.length
  return total
}

export function createTurtleHostPresentation(
  onChange: () => void,
  drawNative?: (ctx: CanvasRenderingContext2D, layer: number, sprite: Sprite) => boolean,
): TurtleHostPresentation {
  let layer = 0
  let disposed = false
  let sprites = new Map<number, Sprite>()
  let strokes = new Map<number, Stroke>()
  let points = 0
  let hud: readonly string[] = []
  let notice: string | null = null
  let view: View = { zoom: 1, x: 0, y: 0 }
  const listeners = new Set<TurtleHostKeyListener>()
  /** Tecla física → o nome com que a pressão saiu. */
  const held = new Map<string, string>()

  function emit(key: string, down: boolean) {
    for (const listener of [...listeners]) {
      try {
        listener(key, down)
      } catch (error) {
        console.error('[turtle] observador de tecla da partida falhou', error)
      }
    }
  }

  function strokePath(ctx: CanvasRenderingContext2D, stroke: Stroke) {
    const [first, ...rest] = stroke.points
    ctx.strokeStyle = stroke.color
    ctx.lineWidth = stroke.width
    if (!rest.length || rest.every(([x, y]) => x === first![0] && y === first![1])) {
      // Um ponto só é um disco, como o turtle.dot().
      ctx.fillStyle = stroke.color
      ctx.beginPath()
      ctx.arc(first![0], first![1], Math.max(stroke.width, 2) / 2, 0, Math.PI * 2)
      ctx.fill()
      return
    }
    ctx.beginPath()
    ctx.moveTo(first![0], first![1])
    for (const [x, y] of rest) ctx.lineTo(x, y)
    ctx.stroke()
  }

  function spritePath(ctx: CanvasRenderingContext2D, sprite: Sprite) {
    ctx.beginPath()
    if (sprite.shape === 'circle') ctx.arc(0, 0, sprite.size, 0, Math.PI * 2)
    else if (sprite.shape === 'square')
      ctx.rect(-sprite.size, -sprite.size, sprite.size * 2, sprite.size * 2)
    else {
      const [first, ...rest] = TURTLE_SHAPE
      ctx.moveTo(first![0] * sprite.size, first![1] * sprite.size)
      for (const [x, y] of rest) ctx.lineTo(x * sprite.size, y * sprite.size)
      ctx.closePath()
    }
  }

  return {
    apply(batch) {
      if (disposed) throw new TurtlePresentationError('A apresentação da partida foi encerrada.')
      if (batch.layer < layer) return 'stale'
      const fresh = batch.layer > layer
      const nextSprites = new Map(fresh ? [] : sprites)
      const nextStrokes = new Map(fresh ? [] : strokes)
      let nextHud = fresh ? [] : hud
      let nextNotice = fresh ? null : notice
      let nextView: View = fresh ? { zoom: 1, x: 0, y: 0 } : view
      for (const operation of batch.operations) {
        switch (operation.op) {
          case 'sprite': {
            const { op: _op, ...sprite } = operation
            nextSprites.set(sprite.id, sprite)
            break
          }
          case 'sprite-remove':
            nextSprites.delete(operation.id)
            break
          case 'stroke': {
            const { op: _op, ...stroke } = operation
            nextStrokes.set(stroke.id, stroke)
            break
          }
          case 'stroke-remove':
            nextStrokes.delete(operation.id)
            break
          case 'hud':
            nextHud = operation.lines
            break
          case 'notice':
            nextNotice = operation.text
            break
          case 'view':
            nextView = { zoom: operation.zoom, x: operation.x, y: operation.y }
            break
        }
      }
      const nextPoints = pointsOf(nextStrokes)
      if (
        nextSprites.size > LIMITS.sprites ||
        nextStrokes.size > LIMITS.strokes ||
        nextPoints > LIMITS.strokePoints
      )
        throw new TurtlePresentationError('O desenho da partida passou do limite desta tela.')
      layer = batch.layer
      sprites = nextSprites
      strokes = nextStrokes
      points = nextPoints
      hud = nextHud
      notice = nextNotice
      view = nextView
      onChange()
      return 'applied'
    },
    live: () => !disposed && layer > 0,
    ownsSprite: (expectedLayer, spriteId) =>
      !disposed && expectedLayer === layer && sprites.has(spriteId),
    counts: () => ({
      layer,
      sprites: sprites.size,
      strokes: strokes.size,
      points,
      listeners: listeners.size,
    }),
    inspect: () => ({
      layer,
      sprites: [...sprites.values()].map((sprite) => ({ ...sprite })),
      strokes: [...strokes.values()].map((stroke) => ({
        ...stroke,
        points: stroke.points.map(([x, y]): TurtlePresentationPoint => [x, y]),
      })),
      hud: [...hud],
      notice,
      view: { ...view },
    }),
    draw(ctx) {
      if (disposed || !layer) return
      ctx.save()
      try {
        if (view.zoom !== 1) ctx.scale(view.zoom, view.zoom)
        ctx.translate(-view.x, -view.y)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        for (const stroke of strokes.values()) strokePath(ctx, stroke)
        for (const sprite of sprites.values()) {
          if (!sprite.visible) continue
          ctx.save()
          ctx.translate(sprite.x, sprite.y)
          if (sprite.ring) {
            ctx.strokeStyle = sprite.ring
            ctx.lineWidth = 3
            ctx.beginPath()
            ctx.arc(0, 0, sprite.size + 5, 0, Math.PI * 2)
            ctx.stroke()
          }
          if (!drawNative?.(ctx, layer, sprite)) {
            // Na tela do Turtle o y desce: o giro anti-horário do mundo vira negativo aqui.
            ctx.rotate((-sprite.heading * Math.PI) / 180)
            spritePath(ctx, sprite)
            ctx.fillStyle = sprite.color
            ctx.fill()
            ctx.strokeStyle = '#1f2937'
            ctx.lineWidth = 1.5
            ctx.stroke()
          }
          ctx.restore()
        }
        // Posições próximas não podem esconder a identidade da pessoa atrás de outro nome.
        // A ordem por id mantém a mesma disposição ao reaplicar o estado confirmado.
        ctx.font = '600 12px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        const labels: { left: number; right: number; top: number; bottom: number }[] = []
        for (const sprite of [...sprites.values()].sort((a, b) => a.id - b.id)) {
          if (!sprite.visible || !sprite.label) continue
          const half = ctx.measureText(sprite.label).width / 2 + 3
          const left = sprite.x - half,
            right = sprite.x + half
          let top = sprite.y + sprite.size + 8
          for (let row = 0; row < labels.length; row++) {
            const collisions = labels.filter(
              (box) =>
                left < box.right && right > box.left && top < box.bottom && top + 14 > box.top,
            )
            if (!collisions.length) break
            top = Math.max(...collisions.map((box) => box.bottom)) + 2
          }
          labels.push({ left, right, top, bottom: top + 14 })
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
          ctx.fillRect(left, top, right - left, 14)
          ctx.fillStyle = '#1f2937'
          ctx.fillText(sprite.label, sprite.x, top)
        }
      } finally {
        ctx.restore()
      }
    },
    drawOverlay(ctx, width, height) {
      if (disposed || !layer) return
      ctx.save()
      try {
        ctx.font = '600 14px system-ui, sans-serif'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'top'
        if (hud.length) {
          const boxWidth = Math.min(
            width - 16,
            Math.max(...hud.map((line) => ctx.measureText(line).width)) + 16,
          )
          ctx.fillStyle = 'rgba(15, 23, 42, 0.82)'
          ctx.fillRect(8, 8, boxWidth, hud.length * 20 + 10)
          ctx.fillStyle = '#ffffff'
          for (const [index, line] of hud.entries()) ctx.fillText(line, 16, 14 + index * 20)
        }
        if (notice) {
          const noticeWidth = Math.min(width - 16, ctx.measureText(notice).width + 24)
          const x = (width - noticeWidth) / 2
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
          ctx.fillRect(x, height - 44, noticeWidth, 32)
          ctx.fillStyle = '#ffffff'
          ctx.textAlign = 'center'
          ctx.fillText(notice, width / 2, height - 36, width - 32)
        }
      } finally {
        ctx.restore()
      }
    },
    key(code, key, down, repeat) {
      if (disposed || repeat) return
      if (down) {
        // The local Python program still receives every key. Only keys admitted by the
        // presentation wire can enter this channel, or the session rejects its own message.
        if (
          !layer ||
          held.has(code) ||
          held.size >= HELD_KEYS ||
          !readTurtlePresentationKey({ key, down })
        )
          return
        held.set(code, key)
        emit(key, true)
        return
      }
      const pressed = held.get(code)
      if (pressed === undefined) return
      held.delete(code)
      emit(pressed, false)
    },
    release() {
      if (disposed) return
      const pressed = [...held.values()]
      held.clear()
      for (const key of pressed) emit(key, false)
    },
    subscribeKeys(listener) {
      if (disposed) return () => {}
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      listeners.clear()
      held.clear()
      sprites = new Map()
      strokes = new Map()
      points = 0
      hud = []
      notice = null
    },
  }
}
