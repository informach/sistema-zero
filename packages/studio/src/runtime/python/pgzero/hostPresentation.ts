/**
 * A camada de quem hospeda no renderizador Pygame Zero (MP-40). Fica fora da tela do jogo da
 * criança: é pintada numa superfície própria por cima dela, então o `screen.surface.get_at`, a
 * captura (capa e miniatura) e os quadros contados do programa nunca a veem. O Python não sabe
 * dela; o conteúdo vem só dos lotes validados do anfitrião.
 *
 * Um lote é aplicado inteiro ou nada: se o resultado passar do orçamento, a camada fica como
 * estava e o erro volta ao anfitrião. Depois do descarte nada é aplicado nem avisado.
 *
 * A animação é só desta tela: a pose mostrada desliza até a nova em pouco tempo (`glide`) ou pula
 * (`snap`, teleporte); o que vale para a partida é sempre a pose que o anfitrião mandou.
 *
 * A mesma camada serve ao pygame-ce e ao Raylib (MP-41 a MP-43), que desenham o personagem
 * vinculado nos pixels do jogo. No Raylib quem desenha a camada passa o espaço do jogo
 * (`PgzeroHostSpace`): a Camera2D do último quadro pintado (2D) ou a projeção da câmera 3D dele.
 */
import { PygameNativeAppearanceError, readPygameNativeAppearance } from '../pygame/nativeAppearance'
import { RaylibNativeAppearanceError, readRaylibNativeAppearance } from '../raylib/nativeAppearance'
import {
  PGZERO_NATIVE_MODEL_LIMITS,
  PgzeroNativeAppearanceError,
  readPgzeroNativeAppearance,
} from './nativeAppearance'
import {
  isPgzeroPresentationKey,
  PGZERO_PRESENTATION_LIMITS as LIMITS,
  type PgzeroPresentationBatch,
  PgzeroPresentationError,
  type PgzeroPresentationInput,
  type PgzeroPresentationOperation,
} from './presentationProtocol'

export type PgzeroHostActor = Omit<Extract<PgzeroPresentationOperation, { op: 'actor' }>, 'op'>
type View = { zoom: 1 | 2; x: number; y: number }
type Pose = { x: number; y: number; z: number; angle: number }

/**
 * O espaço do jogo em que a camada desenha (Raylib). `matrix`: a Camera2D do jogo, [a, b, c, d, e,
 * f] de `CanvasRenderingContext2D.transform`, em pixels do jogo. `project`: a câmera 3D do jogo;
 * leva um ponto do mundo (unidades, y para cima) para pixels do jogo a partir do canto, com quantos
 * pixels mede uma unidade ali, ou `null` se o ponto está atrás da câmera.
 */
export type PgzeroHostSpace =
  | { readonly matrix: readonly [number, number, number, number, number, number] }
  | {
      readonly project: (
        x: number,
        y: number,
        z: number,
      ) => { readonly x: number; readonly y: number; readonly scale: number } | null
    }

export interface PgzeroHostPresentationCounts {
  readonly layer: number
  readonly actors: number
  /** Atores ainda deslizando até a pose nova. */
  readonly gliding: number
  /** Quem ouve a entrada da partida (a ponte da execução atual). */
  readonly listeners: number
  /** Atores da camada atual que mostram o Actor vinculado da criança. */
  readonly adopted: number
}

/** O que a camada mostra agora (só para quem hospeda: o Python nunca recebe isto). */
export interface PgzeroHostPresentationContents {
  readonly layer: number
  readonly actors: readonly Readonly<PgzeroHostActor>[]
  readonly hud: readonly string[]
  readonly notice: string | null
  readonly view: Readonly<View>
}

/** Uma imagem que o jogo da criança já carregou, para a aparência de um ator. */
export interface PgzeroHostImage {
  readonly source: CanvasImageSource
  readonly width: number
  readonly height: number
}

export type PgzeroHostInputListener = (input: PgzeroPresentationInput) => void

/**
 * O recibo local da adoção de um Actor real da criança por um ator da camada. Não é permissão de
 * sala: quem adota já conferiu a entidade, a geração e a vaga no estado confirmado.
 */
export interface PgzeroNativeBinding {
  /** O mesmo Actor com outra imagem (`actor.image = ...`). */
  replace(raw: string): void
  /** A referência foi solta: o ator volta à aparência da definição. */
  release(): void
  /** A execução acabou: a imagem confirmada fica, sem aceitar troca. */
  preserve(): void
  /** A entidade ou a geração acabou: a adoção sai e não volta. */
  retire(): void
}

export interface PgzeroHostPresentation {
  /** Aplica um lote já validado. Uma camada menor que a atual é de uma ponte antiga: `stale`. */
  apply(batch: PgzeroPresentationBatch): 'applied' | 'stale'
  /** Alguma camada foi aberta e ainda não foi descartada. */
  live(): boolean
  counts(): PgzeroHostPresentationCounts
  inspect(): PgzeroHostPresentationContents
  /**
   * Desenha a camada inteira numa superfície do tamanho do jogo (`width` × `height` pixels do
   * jogo, já escalada). `cssScale` é quantos pixels da página mostram um pixel do jogo: o texto
   * cresce quando a tela encolhe, para não ficar menor que o legível. Devolve `true` se algum
   * ator ainda desliza (vale pintar de novo).
   */
  draw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    now: number,
    cssScale?: number,
    space?: PgzeroHostSpace,
  ): boolean
  /**
   * Raylib: com a vista "seguir" (a escolha desta tela ou a concessão do dono), o ponto do próprio
   * ator, para a câmera do jogo acompanhá-lo (no 2D, pixels a partir do centro e `z` 0; no 3D, o
   * ponto do mundo). `null` sem seguir ou sem o próprio ator.
   */
  follow(now: number): { readonly x: number; readonly y: number; readonly z: number } | null
  /** O placar e o aviso, em texto (para leitores de tela). */
  text(): string
  /**
   * Uma tecla da janela; só sai para o anfitrião com uma camada viva e sem repetição. `code` é a
   * tecla física: a soltura sai com o mesmo nome da pressão, mesmo que o Shift mude o `key`.
   */
  key(code: string, key: string, down: boolean, repeat: boolean): void
  /**
   * O toque/ponteiro na tela do jogo, em pixels do jogo a partir do centro. A pressão sai na hora,
   * o arrasto no máximo 30 vezes por segundo (o último ponto vence) e a soltura sempre sai.
   */
  pointer(x: number, y: number, down: boolean): void
  /** Solta as teclas e o ponteiro presos (perda de foco, aba escondida, parada). */
  release(): void
  subscribeInput(listener: PgzeroHostInputListener): () => void
  /**
   * O ator `id` da camada `layer` passa a mostrar a imagem do Actor vinculado da criança (o modelo
   * de `pgzero/nativeAppearance.ts`). A camada tem de ser a atual e o ator tem de estar nela; um
   * Actor e um ator da camada pertencem a uma adoção só.
   */
  adopt(layer: number, id: number, raw: string): PgzeroNativeBinding
  /**
   * pygame-ce: o ator `id` da camada `layer` passa a ser o Sprite vinculado da criança (o modelo
   * de `pygame/nativeAppearance.ts`). O jogo desenha o Sprite nos pixels da tela, na pose
   * confirmada; a camada deixa de pintar o corpo desse ator e mantém o anel e o nome da vaga. As
   * mesmas regras de `adopt`: camada atual, ator presente, um Sprite por ator.
   */
  adoptSprite(layer: number, id: number, raw: string): PgzeroNativeBinding
  /**
   * Raylib (MP-42/MP-43): o ator `id` da camada `layer` passa a ser o struct vinculado da criança
   * (o modelo de `raylib/nativeAppearance.ts`). Como no pygame-ce, o jogo desenha o personagem na
   * pose confirmada e a camada deixa de pintar o corpo dele (fica o anel e o nome).
   */
  adoptRaylib(layer: number, id: number, raw: string): PgzeroNativeBinding
  dispose(): void
}

export interface PgzeroHostPresentationOptions {
  /** A camada mudou: pinte de novo. */
  onChange(): void
  /** A imagem já carregada pelo jogo da criança naquele caminho, se houver. */
  image?(path: string): PgzeroHostImage | null
  /** A imagem já carregada pelo jogo da criança com esse id do registro, se houver. */
  imageById?(id: number): PgzeroHostImage | null
  now?(): number
  setTimer?(run: () => void, ms: number): unknown
  clearTimer?(timer: unknown): void
}

const HELD_KEYS = 16
/** Quanto a pose mostrada leva para chegar à nova (só animação local). */
export const PGZERO_GLIDE_MS = 100
/** O arrasto sai no máximo 30 vezes por segundo. */
export const PGZERO_POINTER_INTERVAL_MS = 1000 / 30

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** O giro mais curto de `from` a `to`, em graus (−180 a 180). */
const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180
/** O traço do contorno de cada padrão: com a imagem, o padrão segue visível sem depender da cor. */
const OUTLINE_DASH: Readonly<Record<string, readonly number[]>> = {
  solid: [],
  stripes: [6, 3],
  dots: [2, 3],
  checks: [4, 4],
}

export function createPgzeroHostPresentation(
  options: PgzeroHostPresentationOptions,
): PgzeroHostPresentation {
  const now = options.now ?? (() => performance.now())
  const setTimer = options.setTimer ?? ((run, ms) => setTimeout(run, ms))
  const clearTimer =
    options.clearTimer ?? ((timer) => clearTimeout(timer as ReturnType<typeof setTimeout>))
  let layer = 0
  let disposed = false
  let actors = new Map<number, PgzeroHostActor>()
  /** De onde a pose mostrada partiu e quando (só os que deslizam). */
  let glides = new Map<number, { from: Pose; start: number }>()
  let hud: readonly string[] = []
  let notice: string | null = null
  let view: View = { zoom: 1, x: 0, y: 0 }
  const listeners = new Set<PgzeroHostInputListener>()
  /** Tecla física → o nome com que a pressão saiu. */
  const held = new Map<string, string>()
  let pointerDown = false
  let pointerAt = Number.NEGATIVE_INFINITY
  let pendingPointer: { x: number; y: number } | null = null
  let pointerTimer: unknown
  interface Adoption {
    readonly layer: number
    readonly id: number
    readonly actorId: number
    /** A imagem do Actor (Pygame Zero); `null`: o corpo já está nos pixels do jogo (pygame-ce). */
    imageId: number | null
    state: 'live' | 'preserved' | 'ended'
  }
  /** Ator da camada → adoção; o Actor da criança aparece numa só. */
  const adoptions = new Map<number, Adoption>()
  const adoptedActors = new Map<number, Adoption>()
  function adoptionOf(id: number) {
    const adoption = adoptions.get(id)
    return adoption && adoption.layer === layer && actors.has(id) ? adoption : undefined
  }
  function adoptWith(at: number, id: number, raw: string, kind: 'actor' | 'sprite' | 'raylib') {
    const fail = (): never => {
      throw kind === 'actor'
        ? new PgzeroNativeAppearanceError()
        : kind === 'sprite'
          ? new PygameNativeAppearanceError()
          : new RaylibNativeAppearanceError()
    }
    const read = (source: string) => {
      if (kind === 'actor') return readPgzeroNativeAppearance(source)
      if (kind === 'raylib')
        return { actorId: readRaylibNativeAppearance(source).objectId, imageId: null }
      return { actorId: readPygameNativeAppearance(source).spriteId, imageId: null }
    }
    if (disposed || at !== layer || !layer || !actors.has(id) || adoptions.get(id)?.layer === layer)
      fail()
    // Adoções de uma camada antiga não valem mais (a ponte recomeçou): quem adotou já as retirou.
    for (const [key, previous] of adoptions)
      if (previous.layer !== layer) {
        adoptions.delete(key)
        if (adoptedActors.get(previous.actorId) === previous) adoptedActors.delete(previous.actorId)
      }
    if (adoptions.size >= PGZERO_NATIVE_MODEL_LIMITS.models) fail()
    const model = read(raw)
    if (adoptedActors.has(model.actorId)) fail()
    const adoption: Adoption = {
      layer: at,
      id,
      actorId: model.actorId,
      imageId: model.imageId,
      state: 'live',
    }
    adoptions.set(id, adoption)
    adoptedActors.set(model.actorId, adoption)
    options.onChange()
    return Object.freeze({
      replace(next: string) {
        if (adoption.state !== 'live' || disposed || adoption.layer !== layer) fail()
        const replacement = read(next)
        if (replacement.actorId !== adoption.actorId) fail()
        adoption.imageId = replacement.imageId
        options.onChange()
      },
      release: () => endAdoption(adoption),
      retire: () => endAdoption(adoption),
      preserve() {
        if (adoption.state === 'live') adoption.state = 'preserved'
      },
    })
  }

  function endAdoption(adoption: Adoption) {
    if (adoption.state === 'ended') return
    adoption.state = 'ended'
    if (adoptions.get(adoption.id) === adoption) adoptions.delete(adoption.id)
    if (adoptedActors.get(adoption.actorId) === adoption) adoptedActors.delete(adoption.actorId)
    if (!disposed) options.onChange()
  }

  function emit(input: PgzeroPresentationInput) {
    for (const listener of [...listeners]) {
      try {
        listener(input)
      } catch (error) {
        console.error('[pgzero] observador de entrada da partida falhou', error)
      }
    }
  }

  function releaseHeld() {
    const pressed = [...held.values()]
    held.clear()
    for (const key of pressed) emit({ kind: 'key', key, down: false })
    if (pointerDown) {
      pointerDown = false
      cancelPointerTimer()
      emit({ kind: 'pointer', x: 0, y: 0, down: false })
    }
  }

  function cancelPointerTimer() {
    if (pointerTimer !== undefined) clearTimer(pointerTimer)
    pointerTimer = undefined
    pendingPointer = null
  }

  function poseOf(id: number, actor: PgzeroHostActor, at: number): Pose {
    const glide = glides.get(id)
    const z = actor.z ?? 0
    if (!glide) return { x: actor.x, y: actor.y, z, angle: actor.angle }
    const t = Math.min(1, (at - glide.start) / PGZERO_GLIDE_MS)
    if (t >= 1) {
      glides.delete(id)
      return { x: actor.x, y: actor.y, z, angle: actor.angle }
    }
    return {
      x: lerp(glide.from.x, actor.x, t),
      y: lerp(glide.from.y, actor.y, t),
      z: lerp(glide.from.z, z, t),
      angle: glide.from.angle + turn(glide.from.angle, actor.angle) * t,
    }
  }

  function patternPath(ctx: CanvasRenderingContext2D, actor: PgzeroHostActor) {
    const w = actor.w
    const h = actor.h
    ctx.beginPath()
    if (actor.pattern === 'stripes') {
      for (let x = -w - h; x < w + h; x += 8) {
        ctx.moveTo(x, -h / 2)
        ctx.lineTo(x + h, h / 2)
      }
    } else if (actor.pattern === 'dots') {
      for (let x = -w / 2 + 4; x < w / 2; x += 8)
        for (let y = -h / 2 + 4; y < h / 2; y += 8) {
          ctx.moveTo(x + 1.5, y)
          ctx.arc(x, y, 1.5, 0, Math.PI * 2)
        }
    } else if (actor.pattern === 'checks') {
      for (let x = -w / 2; x < w / 2; x += 8)
        for (let y = -h / 2; y < h / 2; y += 8)
          if ((Math.round((x + w / 2) / 8) + Math.round((y + h / 2) / 8)) % 2 === 0)
            ctx.rect(x, y, 4, 4)
    }
  }

  function bodyPath(ctx: CanvasRenderingContext2D, actor: PgzeroHostActor) {
    ctx.beginPath()
    if (actor.shape === 'circle') ctx.ellipse(0, 0, actor.w / 2, actor.h / 2, 0, 0, Math.PI * 2)
    else ctx.rect(-actor.w / 2, -actor.h / 2, actor.w, actor.h)
  }

  function drawActor(ctx: CanvasRenderingContext2D, actor: PgzeroHostActor, pose: Pose) {
    ctx.save()
    try {
      ctx.translate(pose.x, pose.y)
      if (actor.ring) {
        ctx.strokeStyle = actor.ring
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.ellipse(0, 0, actor.w / 2 + 5, actor.h / 2 + 5, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      // Na tela do jogo o y desce: o giro anti-horário vira negativo aqui, como no Actor.
      ctx.rotate((-pose.angle * Math.PI) / 180)
      // O Actor vinculado da criança mostra a imagem dele; atrasada, vale a da definição.
      const adopted = adoptionOf(actor.id)
      // O Sprite vinculado do pygame-ce já está nos pixels do jogo, na pose confirmada: a camada
      // não pinta o corpo de novo por cima dele (o anel e o nome continuam).
      const drawnByGame = adopted !== undefined && adopted.imageId === null
      const picture = drawnByGame
        ? null
        : ((adopted?.imageId ? (options.imageById?.(adopted.imageId) ?? null) : null) ??
          (actor.image ? (options.image?.(actor.image) ?? null) : null))
      if (picture) {
        // Só aparência: a imagem cabe no tamanho do collider, seja qual for o tamanho dela. Com
        // a mesma imagem para todos, o contorno na cor e no traço da vaga diz de quem é a nave.
        ctx.drawImage(picture.source, -actor.w / 2, -actor.h / 2, actor.w, actor.h)
        bodyPath(ctx, actor)
        ctx.setLineDash([...(OUTLINE_DASH[actor.pattern] ?? [])])
        ctx.strokeStyle = actor.color
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.setLineDash([])
      } else if (!drawnByGame) {
        bodyPath(ctx, actor)
        ctx.fillStyle = actor.color
        ctx.fill()
        if (actor.pattern !== 'solid') {
          ctx.save()
          bodyPath(ctx, actor)
          ctx.clip()
          patternPath(ctx, actor)
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)'
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)'
          ctx.lineWidth = 2
          if (actor.pattern === 'stripes') ctx.stroke()
          else ctx.fill()
          ctx.restore()
        }
        bodyPath(ctx, actor)
        ctx.strokeStyle = '#0f172a'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    } finally {
      ctx.restore()
    }
  }

  return {
    apply(batch) {
      if (disposed) throw new PgzeroPresentationError('A apresentação da partida foi encerrada.')
      if (batch.layer < layer) return 'stale'
      const fresh = batch.layer > layer
      const at = now()
      const nextActors = new Map(fresh ? [] : actors)
      const nextGlides = new Map(fresh ? [] : glides)
      let nextHud = fresh ? [] : hud
      let nextNotice = fresh ? null : notice
      let nextView: View = fresh ? { zoom: 1, x: 0, y: 0 } : view
      for (const operation of batch.operations) {
        switch (operation.op) {
          case 'actor': {
            const { op: _op, ...actor } = operation
            const before = nextActors.get(actor.id)
            if (before && actor.move === 'glide') {
              // Parte de onde está agora na tela (no meio de um deslize, dali mesmo).
              const from = poseOf(actor.id, before, at)
              if (
                from.x !== actor.x ||
                from.y !== actor.y ||
                from.z !== (actor.z ?? 0) ||
                from.angle !== actor.angle
              )
                nextGlides.set(actor.id, { from, start: at })
            } else nextGlides.delete(actor.id)
            nextActors.set(actor.id, actor)
            break
          }
          case 'actor-remove':
            nextActors.delete(operation.id)
            nextGlides.delete(operation.id)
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
      if (nextActors.size > LIMITS.actors)
        throw new PgzeroPresentationError('A partida passou do limite de atores desta tela.')
      layer = batch.layer
      actors = nextActors
      glides = nextGlides
      hud = nextHud
      notice = nextNotice
      view = nextView
      options.onChange()
      return 'applied'
    },
    live: () => !disposed && layer > 0,
    counts: () => ({
      layer,
      actors: actors.size,
      gliding: glides.size,
      listeners: listeners.size,
      adopted: [...adoptions.keys()].filter((id) => adoptionOf(id)).length,
    }),
    inspect: () => ({
      layer,
      actors: [...actors.values()].map((actor) => ({ ...actor })),
      hud: [...hud],
      notice,
      view: { ...view },
    }),
    draw(ctx, width, height, at, cssScale = 1, space) {
      if (disposed || !layer) return false
      const project = space && 'project' in space ? space.project : null
      // Nunca menor que 12 (nomes) e 14 (placar) pixels da página.
      const scale = Number.isFinite(cssScale) && cssScale > 0 ? cssScale : 1
      const labelSize = Math.max(12, Math.round(12 / scale))
      const hudSize = Math.max(14, Math.round(14 / scale))
      const labelBox = labelSize + 2
      const hudLine = Math.round(hudSize * 1.43)
      ctx.save()
      try {
        if (!project) {
          // A Camera2D do jogo (Raylib 2D) leva o mundo do jogo para a tela, como no desenho dele.
          // Com o espaço do jogo, a vista "seguir" é a câmera do jogo (`follow`), não um zoom só
          // da camada: o personagem que o jogo desenha e o anel dele andam juntos.
          if (space && 'matrix' in space) ctx.transform(...space.matrix)
          ctx.translate(width / 2, height / 2)
          if (!space) {
            if (view.zoom !== 1) ctx.scale(view.zoom, view.zoom)
            ctx.translate(-view.x, -view.y)
          }
        }
        const ordered = [...actors.values()].sort((a, b) => a.id - b.id)
        const poses = new Map<number, Pose>()
        /** No 3D, cada ator na tela: o ponto projetado e o tamanho em pixels ali (sem giro). */
        const shown = new Map<number, PgzeroHostActor>()
        for (const actor of ordered) {
          if (!actor.visible) continue
          const world = poseOf(actor.id, actor, at)
          let pose = world
          let drawn = actor
          if (project) {
            const point = project(world.x, world.y, world.z)
            if (!point || !Number.isFinite(point.scale) || point.scale <= 0) continue
            pose = { x: point.x, y: point.y, z: 0, angle: 0 }
            drawn = {
              ...actor,
              w: Math.max(2, actor.w * point.scale),
              h: Math.max(2, actor.h * point.scale),
            }
          }
          poses.set(actor.id, pose)
          shown.set(actor.id, drawn)
          drawActor(ctx, drawn, pose)
        }
        // Posições próximas não podem esconder a identidade da pessoa atrás de outro nome.
        // A ordem por id mantém a mesma disposição ao reaplicar o mesmo estado.
        ctx.font = `600 ${labelSize}px system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        const labels: { left: number; right: number; top: number; bottom: number }[] = []
        for (const original of ordered) {
          const pose = poses.get(original.id)
          const actor = shown.get(original.id)
          if (!pose || !actor?.label) continue
          const half = ctx.measureText(actor.label).width / 2 + 3
          const left = pose.x - half
          const right = pose.x + half
          let top = pose.y + actor.h / 2 + 6
          for (let row = 0; row < labels.length; row++) {
            const collisions = labels.filter(
              (box) =>
                left < box.right &&
                right > box.left &&
                top < box.bottom &&
                top + labelBox > box.top,
            )
            if (!collisions.length) break
            top = Math.max(...collisions.map((box) => box.bottom)) + 2
          }
          labels.push({ left, right, top, bottom: top + labelBox })
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
          ctx.fillRect(left, top, right - left, labelBox)
          ctx.fillStyle = '#0f172a'
          ctx.fillText(actor.label, pose.x, top)
        }
      } finally {
        ctx.restore()
      }
      ctx.save()
      try {
        ctx.font = `600 ${hudSize}px system-ui, sans-serif`
        ctx.textAlign = 'left'
        ctx.textBaseline = 'top'
        if (hud.length) {
          const boxWidth = Math.min(
            width - 16,
            Math.max(...hud.map((line) => ctx.measureText(line).width)) + 16,
          )
          ctx.fillStyle = 'rgba(15, 23, 42, 0.82)'
          ctx.fillRect(8, 8, boxWidth, hud.length * hudLine + 10)
          ctx.fillStyle = '#ffffff'
          for (const [index, line] of hud.entries())
            ctx.fillText(line, 16, 14 + index * hudLine, width - 32)
        }
        if (notice) {
          const noticeWidth = Math.min(width - 16, ctx.measureText(notice).width + 24)
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
          const boxHeight = hudSize + 18
          ctx.fillRect((width - noticeWidth) / 2, height - 12 - boxHeight, noticeWidth, boxHeight)
          ctx.fillStyle = '#ffffff'
          ctx.textAlign = 'center'
          ctx.fillText(notice, width / 2, height - 3 - boxHeight, width - 32)
        }
      } finally {
        ctx.restore()
      }
      return glides.size > 0
    },
    follow(at) {
      if (disposed || !layer || view.zoom !== 2) return null
      for (const actor of actors.values())
        if (actor.ring !== null && actor.visible) {
          const pose = poseOf(actor.id, actor, at)
          return { x: pose.x, y: pose.y, z: pose.z }
        }
      return null
    },
    text: () =>
      disposed || !layer
        ? ''
        : [...hud, ...(notice && !hud.includes(notice) ? [notice] : [])].join('. '),
    key(code, key, down, repeat) {
      if (disposed || repeat) return
      if (down) {
        // Só o que cabe no protocolo: o resto (ç, é, teclas mortas) fica só com o jogo da criança.
        if (!layer || held.has(code) || held.size >= HELD_KEYS || !isPgzeroPresentationKey(key))
          return
        held.set(code, key)
        emit({ kind: 'key', key, down: true })
        return
      }
      const pressed = held.get(code)
      if (pressed === undefined) return
      held.delete(code)
      emit({ kind: 'key', key: pressed, down: false })
    },
    pointer(rawX, rawY, down) {
      if (disposed) return
      const x = Math.max(-LIMITS.coordinate, Math.min(LIMITS.coordinate, rawX)) + 0
      const y = Math.max(-LIMITS.coordinate, Math.min(LIMITS.coordinate, rawY)) + 0
      if (!down) {
        if (!pointerDown) return
        pointerDown = false
        cancelPointerTimer()
        emit({ kind: 'pointer', x, y, down: false })
        return
      }
      if (!pointerDown) {
        if (!layer) return
        pointerDown = true
        pointerAt = now()
        cancelPointerTimer()
        emit({ kind: 'pointer', x, y, down: true })
        return
      }
      const wait = pointerAt + PGZERO_POINTER_INTERVAL_MS - now()
      if (wait <= 0) {
        pointerAt = now()
        cancelPointerTimer()
        emit({ kind: 'pointer', x, y, down: true })
        return
      }
      pendingPointer = { x, y }
      if (pointerTimer === undefined)
        pointerTimer = setTimer(() => {
          pointerTimer = undefined
          const pending = pendingPointer
          pendingPointer = null
          if (disposed || !pointerDown || !pending) return
          pointerAt = now()
          emit({ kind: 'pointer', x: pending.x, y: pending.y, down: true })
        }, wait)
    },
    release() {
      if (!disposed) releaseHeld()
    },
    adopt(at, id, raw) {
      return adoptWith(at, id, raw, 'actor')
    },
    adoptSprite(at, id, raw) {
      return adoptWith(at, id, raw, 'sprite')
    },
    adoptRaylib(at, id, raw) {
      return adoptWith(at, id, raw, 'raylib')
    },
    subscribeInput(listener) {
      if (disposed) return () => {}
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispose() {
      if (disposed) return
      // A última coisa que sai: as solturas do que estava apertado (nada fica preso do outro lado).
      releaseHeld()
      disposed = true
      cancelPointerTimer()
      listeners.clear()
      held.clear()
      pointerDown = false
      actors = new Map()
      glides = new Map()
      for (const adoption of adoptions.values()) adoption.state = 'ended'
      adoptions.clear()
      adoptedActors.clear()
      hud = []
      notice = null
    },
  }
}
