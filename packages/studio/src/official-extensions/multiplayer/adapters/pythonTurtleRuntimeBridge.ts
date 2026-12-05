/**
 * Ponte de apresentação do Turtle (MP-39).
 *
 * Desenha a partida compartilhada na camada de quem hospeda do renderizador Turtle, só por lotes
 * validados (`turtle/presentationProtocol.ts`): no navegador pela porta da sessão
 * (`pythonTurtlePresentation`), no Bun direto no renderizador. O programa da criança continua
 * rodando por baixo, com as tartarugas e o desenho dele, locais; nada dele vai para a partida.
 *
 * O que a ponte garante:
 * - cada tartaruga compartilhada é uma entidade do kernel, com dono e geração; a pose vem do estado
 *   confirmado (ou da previsão do adaptador), nunca de um `forward`/`goto` local;
 * - o desenho da sessão é o conjunto de pontos confirmados (entidades), ligados por linha e ordem.
 *   As operações são idempotentes por id: reaplicar o mesmo estado, reiniciar a execução ou abrir
 *   uma tela nova redesenha o mesmo conjunto, uma vez só. O orçamento é o `maxInstances` do ponto;
 *   cheio, a tela avisa e o kernel recusa o ponto seguinte;
 * - câmera, escolha e interface são desta tela e nunca viram comando;
 * - só sai o que mudou: cada objeto tem uma chave (`sprite:id`, `stroke:id`, `hud`, `view`,
 *   `notice`) e a última versão entregue; um estado igual não manda nada. Um lote por vez: o que
 *   muda enquanto um lote viaja se junta por chave e sai no próximo, então a fila tem no máximo um
 *   item por objeto. Se mesmo assim passar do limite, ou se um lote falhar, a ponte recomeça numa
 *   camada nova com o estado inteiro na próxima mudança;
 * - depois do descarte nada mais é enviado, pintado ou avisado.
 */
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import type { TurtlePresentationBatch } from '../../../runtime/python/turtle/presentationProtocol'
import {
  TURTLE_PRESENTATION_LIMITS,
  TURTLE_PRESENTATION_VERSION,
  type TurtlePresentationOperation,
} from '../../../runtime/python/turtle/presentationProtocol'
import {
  type AdapterPresentationDescriptor,
  type AuthorizedEntityView,
  type ConfirmedEffect,
  type LocalEntityHandle,
  type ParticipantState,
  PresentationError,
  type PythonTurtleBridge,
  type RuntimeLifecycleEvent,
  type Unsubscribe,
  validatePresentation,
} from '../adapter-runtime-contract'
import type { SimulatorControls } from '../simulator/rulesControls'
import { turtleHeading, turtleKernelHeading } from './pythonTurtlePose'

/** O lado do renderizador que a ponte usa: a porta da sessão ou o renderizador direto. */
export interface PythonTurtlePresentationTarget {
  apply(batch: TurtlePresentationBatch): unknown
  subscribeKeys(listener: (key: string, down: boolean) => void): () => void
}

/** Aparência aprovada de uma definição (indexada pela chave `kind`, a ordem de `rules.entities`). */
export type PythonTurtleAppearance =
  | {
      readonly role: 'turtle'
      readonly size: number
      /** A field palette index, or null for the participant's palette color. */
      readonly colorField: string | null
    }
  | {
      readonly role: 'point'
      readonly colorField: string
      /** A linha do ponto: pontos da mesma linha se ligam. */
      readonly lineField: string
      /** A ordem do ponto na partida (empates pelo id da entidade). */
      readonly orderField: string
    }
  | {
      readonly role: 'marker'
      readonly shape: 'circle' | 'square'
      readonly size: number
      readonly color: string
      /** Campo verdadeiro que troca a cor (ex.: alvo visitado). */
      readonly doneField?: string
      readonly doneColor?: string
      readonly label?: string
    }

export interface PythonTurtleBridgeOptions {
  readonly target: PythonTurtlePresentationTarget
  /** Os ids das definições, na ordem de `rules.entities` (a chave `kind`). */
  readonly definitions: readonly string[]
  readonly appearance: readonly PythonTurtleAppearance[]
  readonly palette: readonly string[]
  readonly descriptor: AdapterPresentationDescriptor
  readonly controls: SimulatorControls
  /** Quantos pontos a partida guarda (o `maxInstances` do ponto). */
  readonly drawingBudget: number
  /** Tecla → ação sem argumentos (só as que as regras têm). */
  readonly buttons?: Readonly<Record<string, string>>
  /** Trusted authoring host: controls start disabled until a live own handle is bound. */
  readonly authoringControls?: boolean
  /** The simulator HUD is separate from a child's authored game UI. */
  readonly systemHud?: boolean
  /** Falha ao entregar um lote (a camada fica como estava; a ponte avisa e segue). */
  onError?(error: unknown): void
}

/** O lado do anfitrião: a prévia/harness para, reinicia, limpa ou descarta a execução. */
export interface PythonTurtleRuntimeHost extends PythonTurtleBridge {
  validateState(state: ParticipantState): void
  /** Owner-only authoring leases. An old release never affects a replacement lease. */
  acquirePlayerControls(handle: LocalEntityHandle): Unsubscribe
  followPlayer(handle: LocalEntityHandle): Unsubscribe
  /** Pausa da prévia: solta as teclas e avisa `stop`. */
  stop(): void
  resume(): void
  /**
   * Nova execução do programa no MESMO alvo (camada nova): os handles morrem e o adaptador recria
   * tudo; o placar da partida continua. Só vale enquanto o alvo vive (o renderizador direto, no
   * Bun). No navegador, uma nova execução é uma sessão nova com outra porta: precisa de outra ponte.
   */
  restart(): void
  /** Remove as réplicas, o placar e a vaga e invalida os handles (troca de sala ou de adaptador). */
  clear(): void
  /** Descarte final. Idempotente. */
  dispose(): void
  /** Espera os lotes já pedidos chegarem ao renderizador. */
  flush(): Promise<void>
  /** O que a ponte mostra (para os testes e os ciclos). */
  counts(): { layer: number; replicas: number; turtles: number; points: number; lines: number }
  /** O estado pessoal desta tela (nunca enviado). */
  personal(): { camera: 'quadro' | 'seguir'; selected: number | null }
}

interface Replica {
  readonly handle: LocalEntityHandle
  readonly entityId: number
  readonly kind: number
  view: AuthorizedEntityView
  heading: number
  /** Ponto: a linha em que está (para redesenhar só as linhas que mudaram). */
  line?: number
  /** Ponto: o que a linha mostra dele (posição, cor e ordem); igual não redesenha a linha. */
  shown?: string
}

const MOVE_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, 1],
  s: [0, -1],
}
const DEFAULT_BUTTONS: Readonly<Record<string, string>> = {
  ' ': 'marcar',
  n: 'nova-linha',
  k: 'trocar-cor',
  l: 'limpar',
  Enter: 'passar',
}
const CAMERA_KEY = 'c'
const SELECT_KEY = 'x'
export const TURTLE_RESERVED_CONTROL_KEYS: readonly string[] = Object.freeze([
  ...Object.keys(MOVE_KEYS),
  CAMERA_KEY,
  SELECT_KEY,
])
const OWN_RING = '#facc15'
const SELECTED_RING = '#38bdf8'
const FULL_NOTICE = 'O desenho da partida chegou ao limite: limpem o quadro para continuar.'

/** Camadas crescem por página: uma ponte nova ou reiniciada nunca reaproveita a de outra. */
let layers = 0
/** Um item por objeto na tela, com folga para as remoções; passou disso, recomeça a camada. */
const OUTBOX_LIMIT =
  2 * (TURTLE_PRESENTATION_LIMITS.sprites + TURTLE_PRESENTATION_LIMITS.strokes) + 8
const COLOR = /^#[0-9a-f]{6}$/i

const numberOf = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback
/** Coordenada dentro do que o protocolo aceita (um lote inválido seria recusado inteiro). */
const clampCoordinate = (value: number) =>
  Number.isFinite(value)
    ? Math.max(
        -TURTLE_PRESENTATION_LIMITS.coordinate,
        Math.min(TURTLE_PRESENTATION_LIMITS.coordinate, value),
      ) + 0
    : 0

function operationKey(operation: TurtlePresentationOperation) {
  switch (operation.op) {
    case 'sprite':
    case 'sprite-remove':
      return `sprite:${operation.id}`
    case 'stroke':
    case 'stroke-remove':
      return `stroke:${operation.id}`
    default:
      return operation.op
  }
}

export function createPythonTurtleRuntimeBridge(
  options: PythonTurtleBridgeOptions,
): PythonTurtleRuntimeHost {
  const { target, descriptor, controls, palette } = options
  if (descriptor.engineId !== 'python-turtle' || descriptor.dimension !== '2d')
    throw new PresentationError('ENGINE_MISMATCH', 'A ponte do Turtle só apresenta regras 2D.')
  if (!palette.length || !palette.every((color) => COLOR.test(color)))
    throw new PresentationError('PRESENTATION_INVALID', 'A paleta precisa de cores #rrggbb.')
  if (
    !Number.isSafeInteger(options.drawingBudget) ||
    options.drawingBudget < 0 ||
    options.drawingBudget > TURTLE_PRESENTATION_LIMITS.strokePoints
  )
    throw new PresentationError(
      'PRESENTATION_INVALID',
      `O orçamento do desenho vai de 1 a ${TURTLE_PRESENTATION_LIMITS.strokePoints} pontos.`,
    )
  const buttons = options.buttons ?? DEFAULT_BUTTONS
  const pointKinds = new Set(
    options.appearance.flatMap((appearance, kind) => (appearance.role === 'point' ? [kind] : [])),
  )
  if (pointKinds.size && options.drawingBudget < 1)
    throw new PresentationError(
      'PRESENTATION_INVALID',
      'O desenho precisa de um orçamento de pontos.',
    )
  const turtleKinds = new Set(
    options.appearance.flatMap((appearance, kind) => (appearance.role === 'turtle' ? [kind] : [])),
  )
  let generation = 1
  let layer = ++layers
  let nextLocalId = 1
  let nextStrokeId = 1
  let disposed = false
  let stopped = false
  let ownSlot: number | null = null
  const replicas = new Map<number, Replica>()
  const byEntity = new Map<number, number>()
  const lines = new Map<number, Set<number>>()
  const strokeIds = new Map<number, number>()
  const dirtyLines = new Set<number>()
  /** O que ainda vai sair, uma operação por chave (a mais nova vence). */
  const outbox = new Map<string, TurtlePresentationOperation>()
  /** A última versão de cada chave entregue ao alvo (ou a caminho). */
  const known = new Map<string, string>()
  const inputListeners = new Set<(input: PlayerInput) => void>()
  const lifecycleListeners = new Set<(event: RuntimeLifecycleEvent) => void>()
  const held = new Set<string>()
  let seq = 0
  let lastMove = '0,0'
  let camera: 'quadro' | 'seguir' = 'quadro'
  let selected: number | null = null
  const authoringControls = options.authoringControls === true
  let controlLease: { replica: Replica } | null = null
  let cameraLease: { replica: Replica } | null = null
  const hud = {
    score: null as number | null,
    targets: null as number | null,
    turn: null as string | null,
    result: null as string | null,
  }
  let scheduled = false
  /** O lote a caminho do alvo (um por vez). */
  let inFlight: Promise<void> | null = null
  /** Um lote falhou ou a fila passou do limite: a próxima mudança manda o estado inteiro. */
  let resyncNeeded = false

  const alive = () => {
    if (disposed) throw new PresentationError('DETACHED', 'A ponte do Turtle já foi descartada.')
  }

  function report(error: unknown) {
    try {
      options.onError?.(error)
    } catch (failure) {
      console.error('[multiplayer-adapter] observador de erro do Turtle falhou', failure)
    }
  }

  function emitLifecycle(event: RuntimeLifecycleEvent) {
    for (const listener of [...lifecycleListeners]) {
      try {
        listener(event)
      } catch (error) {
        console.error('[multiplayer-adapter] observador de lifecycle falhou', error)
      }
    }
  }

  function emitInput(action: string, values: readonly number[]) {
    seq++
    const input: PlayerInput = { seq, tick: 0, action, values }
    for (const listener of [...inputListeners]) {
      try {
        listener(input)
      } catch (error) {
        console.error('[multiplayer-adapter] observador de entrada falhou', error)
      }
    }
  }

  function currentMovement() {
    const movement = controls.movement
    if (!movement) return null
    let x = 0
    let y = 0
    if (!stopped && (!authoringControls || controlLease !== null))
      for (const key of held) {
        const delta = MOVE_KEYS[key]
        if (delta) {
          x += delta[0]
          y += delta[1]
        }
      }
    x = Math.max(-1, Math.min(1, x))
    y = Math.max(-1, Math.min(1, y))
    return {
      movement,
      x,
      y,
      values: Array.from({ length: movement.arity }, (_, i) => (i === 0 ? x : i === 1 ? y : 0)),
    }
  }

  function emitMovement() {
    const current = currentMovement()
    if (!current) return
    const signature = `${current.x},${current.y}`
    if (signature === lastMove) return
    lastMove = signature
    emitInput(current.movement.action, current.values)
  }

  const keyOf = (key: string) => (key.length === 1 ? key.toLowerCase() : key)

  function onKey(raw: string, down: boolean) {
    if (disposed) return
    const key = raw === ' ' ? ' ' : keyOf(raw)
    if (!down) {
      if (held.delete(key)) emitMovement()
      return
    }
    if (stopped) return
    if (MOVE_KEYS[key]) {
      if (authoringControls && controlLease === null) return
      held.add(key)
      emitMovement()
      return
    }
    // Estado pessoal: só esta tela muda.
    if (key === CAMERA_KEY) {
      camera = camera === 'quadro' ? 'seguir' : 'quadro'
      refreshHud()
      schedule()
      return
    }
    if (key === SELECT_KEY) {
      cycleSelection()
      return
    }
    const action = buttons[key] ?? buttons[raw]
    if (
      action &&
      controls.buttons.includes(action) &&
      (!authoringControls || controlLease !== null)
    )
      emitInput(action, [])
  }

  function releaseAll() {
    held.clear()
    emitMovement()
  }

  const stopKeys = target.subscribeKeys(onKey)

  function canvasPoint(view: AuthorizedEntityView) {
    const scale = descriptor.unitsPerKernelUnit
    const vertical = descriptor.verticalAxis === 'y-up' ? -1 : 1
    // `+ 0` tira o zero negativo (y = 0 invertido), que a comparação estrita distingue.
    return {
      x: clampCoordinate(view.position[0] * scale),
      y: clampCoordinate(vertical * view.position[1] * scale),
    }
  }

  /** Põe na fila só o que muda o que a tela já tem (ou vai ter). */
  function enqueue(operation: TurtlePresentationOperation) {
    const key = operationKey(operation)
    if (operation.op === 'sprite-remove' || operation.op === 'stroke-remove') {
      known.delete(key)
      outbox.set(key, operation)
    } else {
      const signature = JSON.stringify(operation)
      if (known.get(key) === signature) return
      known.set(key, signature)
      outbox.set(key, operation)
    }
    // Remoções de entidades que nascem e somem enquanto um lote viaja: recomeça a camada.
    if (outbox.size > OUTBOX_LIMIT) {
      outbox.clear()
      resyncNeeded = true
    }
  }

  function enqueueSprite(replica: Replica) {
    const sprite = spriteOf(replica)
    if (sprite) enqueue(sprite)
  }

  function appearanceOf(kind: number) {
    const appearance = options.appearance[kind]
    if (!appearance)
      throw new PresentationError('PRESENTATION_INVALID', 'Definição sem aparência aprovada.')
    return appearance
  }

  function colorOf(view: AuthorizedEntityView, fieldKey: string | null) {
    const index =
      fieldKey === null
        ? (view.ownerSlot ?? 1) - 1
        : Math.trunc(numberOf(view.presentation[fieldKey], 0))
    return palette[((index % palette.length) + palette.length) % palette.length]!
  }

  function spriteOf(replica: Replica): TurtlePresentationOperation | null {
    const appearance = appearanceOf(replica.kind)
    const { view } = replica
    const { x, y } = canvasPoint(view)
    if (appearance.role === 'turtle') {
      const owned = view.presentation.owned === true
      return {
        op: 'sprite',
        id: replica.handle.localId,
        shape: 'turtle',
        x,
        y,
        heading: replica.heading,
        size: appearance.size,
        color: colorOf(view, appearance.colorField),
        visible: true,
        ring: owned ? OWN_RING : selected === replica.entityId ? SELECTED_RING : null,
        label: view.ownerSlot === null ? null : `Jogador ${view.ownerSlot}`,
      }
    }
    if (appearance.role === 'marker') {
      const done = appearance.doneField ? view.presentation[appearance.doneField] === true : false
      return {
        op: 'sprite',
        id: replica.handle.localId,
        shape: appearance.shape,
        x,
        y,
        heading: 0,
        size: appearance.size,
        color: done && appearance.doneColor ? appearance.doneColor : appearance.color,
        visible: true,
        ring: selected === replica.entityId ? SELECTED_RING : null,
        label: appearance.label ?? null,
      }
    }
    return null
  }

  function lineOf(view: AuthorizedEntityView, kind: number) {
    const appearance = appearanceOf(kind)
    if (appearance.role !== 'point') return undefined
    return Math.trunc(numberOf(view.presentation[appearance.lineField], 0))
  }

  function strokeIdOf(line: number) {
    let id = strokeIds.get(line)
    if (id === undefined) {
      id = nextStrokeId++
      strokeIds.set(line, id)
    }
    return id
  }

  function placePoint(replica: Replica) {
    const line = lineOf(replica.view, replica.kind)!
    const appearance = appearanceOf(replica.kind)
    const { x, y } = canvasPoint(replica.view)
    const shown =
      appearance.role === 'point'
        ? `${x},${y},${colorOf(replica.view, appearance.colorField)},${numberOf(replica.view.presentation[appearance.orderField], 0)}`
        : ''
    if (replica.line === line && replica.shown === shown) return
    replica.shown = shown
    if (replica.line !== undefined && replica.line !== line) {
      lines.get(replica.line)?.delete(replica.handle.localId)
      dirtyLines.add(replica.line)
    }
    replica.line = line
    let members = lines.get(line)
    if (!members) {
      members = new Set()
      lines.set(line, members)
    }
    members.add(replica.handle.localId)
    dirtyLines.add(line)
  }

  function enqueueStrokes() {
    for (const line of dirtyLines) {
      const members = [...(lines.get(line) ?? [])]
        .map((localId) => replicas.get(localId))
        .filter((replica): replica is Replica => !!replica)
      if (!members.length) {
        lines.delete(line)
        const id = strokeIds.get(line)
        if (id !== undefined) enqueue({ op: 'stroke-remove', id })
        strokeIds.delete(line)
        continue
      }
      const appearance = appearanceOf(members[0]!.kind)
      if (appearance.role !== 'point') continue
      const order = (replica: Replica) =>
        numberOf(replica.view.presentation[appearance.orderField], 0)
      members.sort((a, b) => order(a) - order(b) || a.entityId - b.entityId)
      enqueue({
        op: 'stroke',
        id: strokeIdOf(line),
        color: colorOf(members[0]!.view, appearance.colorField),
        width: 4,
        points: members.map((replica) => {
          const { x, y } = canvasPoint(replica.view)
          return [x, y] as const
        }),
      })
    }
    dirtyLines.clear()
  }

  function pointCount() {
    let count = 0
    for (const replica of replicas.values()) if (pointKinds.has(replica.kind)) count++
    return count
  }

  function ownTurtle() {
    for (const replica of replicas.values())
      if (turtleKinds.has(replica.kind) && replica.view.presentation.owned === true) return replica
    return null
  }

  function releaseNativeControl() {
    controlLease = null
    releaseAll()
  }

  function releaseNative(replica?: Replica) {
    if (controlLease && (!replica || controlLease.replica === replica)) releaseNativeControl()
    if (cameraLease && (!replica || cameraLease.replica === replica)) {
      cameraLease = null
      schedule()
    }
  }

  function nativeOwn(handle: LocalEntityHandle) {
    const replica = resolve(handle)
    if (
      !authoringControls ||
      !turtleKinds.has(replica.kind) ||
      replica.view.ownerSlot === null ||
      replica.view.presentation.owned !== true
    )
      throw new PresentationError('UNKNOWN_HANDLE', 'Escolha o seu personagem atual da partida.')
    return replica
  }

  function refreshHud() {
    if (options.systemHud === false) {
      enqueue({ op: 'hud', lines: [] })
      return
    }
    const own = ownTurtle()
    const clue = own?.view.presentation['private.segredo']
    const tally = [
      hud.score === null ? null : `Pontos da família: ${hud.score}`,
      hud.targets === null ? null : `Alvos: ${hud.targets}`,
    ].filter((part): part is string => part !== null)
    const lines = [
      hud.result ?? hud.turn,
      tally.length ? tally.join(' · ') : null,
      typeof clue === 'number' ? `Sua pista: ${clue + 1}` : null,
      `Câmera: ${cameraLease ? 'seguir' : camera}`,
    ].filter((line): line is string => line !== null)
    enqueue({
      op: 'hud',
      lines: lines
        .slice(0, TURTLE_PRESENTATION_LIMITS.hudLines)
        .map((line) => line.slice(0, TURTLE_PRESENTATION_LIMITS.hudChars)),
    })
  }

  function enqueueView() {
    const own = cameraLease?.replica ?? ownTurtle()
    const follows = cameraLease !== null || camera === 'seguir'
    const center = follows && own ? canvasPoint(own.view) : { x: 0, y: 0 }
    enqueue({ op: 'view', zoom: follows && own ? 2 : 1, x: center.x, y: center.y })
  }

  function enqueueNotice() {
    enqueue({
      op: 'notice',
      text: options.drawingBudget > 0 && pointCount() >= options.drawingBudget ? FULL_NOTICE : null,
    })
  }

  /** Camada nova com tudo o que a ponte mostra agora (depois de uma falha ou da fila cheia). */
  function resync() {
    resyncNeeded = false
    layer = ++layers
    known.clear()
    outbox.clear()
    for (const [line, members] of lines) if (members.size) dirtyLines.add(line)
    for (const replica of replicas.values()) if (replica.line === undefined) enqueueSprite(replica)
  }

  /** Manda o próximo lote, se nenhum estiver a caminho. */
  function pump() {
    if (disposed || inFlight || !outbox.size) return
    const operations: TurtlePresentationOperation[] = []
    for (const [key, operation] of outbox) {
      if (operations.length >= TURTLE_PRESENTATION_LIMITS.operations) break
      operations.push(operation)
      outbox.delete(key)
    }
    const batch: TurtlePresentationBatch = {
      version: TURTLE_PRESENTATION_VERSION,
      layer,
      operations,
    }
    const delivery = (async () => {
      try {
        await target.apply(batch)
      } catch (error) {
        if (disposed) return
        report(error)
        // A tela pode ter ficado com qualquer parte: o próximo envio leva tudo numa camada nova.
        outbox.clear()
        resyncNeeded = true
      }
    })()
    inFlight = delivery.finally(() => {
      inFlight = null
      pump()
    })
  }

  function schedule() {
    if (scheduled || disposed) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      if (disposed) return
      if (resyncNeeded) resync()
      enqueueStrokes()
      refreshHud()
      enqueueView()
      enqueueNotice()
      // A fila pode ter passado do limite agora mesmo: o estado inteiro sai numa camada nova.
      if (resyncNeeded) {
        resync()
        enqueueStrokes()
        refreshHud()
        enqueueView()
        enqueueNotice()
      }
      pump()
    })
  }

  function cycleSelection() {
    const ids = [...replicas.values()]
      .filter((replica) => !pointKinds.has(replica.kind))
      .map((replica) => replica.entityId)
      .sort((a, b) => a - b)
    if (!ids.length) selected = null
    else {
      const index = selected === null ? -1 : ids.indexOf(selected)
      selected = index + 1 < ids.length ? ids[index + 1]! : null
    }
    for (const replica of replicas.values()) if (replica.line === undefined) enqueueSprite(replica)
    schedule()
  }

  function resolve(handle: LocalEntityHandle): Replica {
    alive()
    if (handle.engineId !== 'python-turtle')
      throw new PresentationError('ENGINE_MISMATCH', 'Handle de outro motor.')
    if (handle.generation !== generation)
      throw new PresentationError('STALE_HANDLE', 'Handle de uma execução anterior do Turtle.')
    const replica = replicas.get(handle.localId)
    if (!replica || replica.handle !== handle)
      throw new PresentationError('UNKNOWN_HANDLE', 'Réplica inexistente.')
    return replica
  }

  /**
   * Esquece as réplicas e começa uma camada nova (o renderizador descarta a anterior). Numa sala
   * nova (`clear`) o placar e a vaga também recomeçam; numa nova execução (`restart`) continuam.
   */
  function renew(room: 'same' | 'new') {
    releaseNative()
    releaseAll()
    replicas.clear()
    byEntity.clear()
    lines.clear()
    strokeIds.clear()
    dirtyLines.clear()
    outbox.clear()
    known.clear()
    resyncNeeded = false
    selected = null
    if (room === 'new') {
      ownSlot = null
      hud.score = hud.targets = null
      hud.turn = hud.result = null
    }
    generation++
    layer = ++layers
  }

  function place(replica: Replica, view: AuthorizedEntityView) {
    replica.heading = authoringControls
      ? turtleKernelHeading(view.rotation)
      : turtleHeading(replica.view.position, replica.heading, view)
    if (view.ownerSlot !== replica.view.ownerSlot) releaseNative(replica)
    replica.view = view
    if (view.presentation.owned !== true || view.ownerSlot === null) releaseNative(replica)
    if (view.presentation.owned === true && turtleKinds.has(replica.kind)) ownSlot = view.ownerSlot
    if (pointKinds.has(replica.kind)) placePoint(replica)
    else enqueueSprite(replica)
    schedule()
  }

  const host: PythonTurtleRuntimeHost = {
    engineId: 'python-turtle',
    acquirePlayerControls(handle) {
      const replica = nativeOwn(handle)
      // Always create a fresh lease, including for the same actor: stale cleanup is harmless.
      releaseNativeControl()
      const lease = { replica }
      controlLease = lease
      return () => {
        if (controlLease !== lease) return
        releaseNativeControl()
      }
    },
    followPlayer(handle) {
      const replica = nativeOwn(handle)
      const lease = { replica }
      cameraLease = lease
      schedule()
      return () => {
        if (cameraLease !== lease) return
        cameraLease = null
        schedule()
      }
    },
    findBoundEntity(entityId) {
      alive()
      const localId = byEntity.get(entityId)
      return localId === undefined ? null : (replicas.get(localId)?.handle ?? null)
    },
    createReplica(view) {
      alive()
      const presentation = validatePresentation(view.presentation)
      if (byEntity.has(view.entityId))
        throw new PresentationError(
          'ENTITY_ALREADY_BOUND',
          `A entidade ${view.entityId} já tem réplica.`,
        )
      const kind = typeof presentation.kind === 'number' ? presentation.kind : -1
      appearanceOf(kind)
      const handle: LocalEntityHandle = Object.freeze({
        engineId: 'python-turtle',
        localId: nextLocalId++,
        generation,
      })
      const replica: Replica = { handle, entityId: view.entityId, kind, view, heading: 90 }
      replicas.set(handle.localId, replica)
      byEntity.set(view.entityId, handle.localId)
      place(replica, view)
      return handle
    },
    applyReplica(handle, view) {
      const replica = resolve(handle)
      validatePresentation(view.presentation)
      if (view.entityId !== replica.entityId)
        throw new PresentationError('UNKNOWN_HANDLE', 'Handle ligado a outra entidade.')
      place(replica, view)
    },
    removeReplica(handle) {
      const replica = resolve(handle)
      releaseNative(replica)
      replicas.delete(handle.localId)
      byEntity.delete(replica.entityId)
      if (selected === replica.entityId) selected = null
      if (replica.line !== undefined) {
        lines.get(replica.line)?.delete(handle.localId)
        dirtyLines.add(replica.line)
      } else enqueue({ op: 'sprite-remove', id: handle.localId })
      schedule()
    },
    presentEffect(effect: ConfirmedEffect) {
      alive()
      switch (effect.kind) {
        case 'score':
          hud.score = typeof effect.value === 'number' ? effect.value : 0
          break
        case 'objective':
          hud.targets = typeof effect.value === 'number' ? effect.value : 0
          break
        case 'turn':
          if (
            effect.value &&
            typeof effect.value === 'object' &&
            effect.value.kind === 'player-ref'
          )
            hud.turn =
              effect.value.slot === ownSlot
                ? 'Sua vez de desenhar'
                : `Vez do Jogador ${effect.value.slot}`
          break
        case 'result':
          hud.result =
            effect.value && typeof effect.value === 'object' && effect.value.kind === 'player-ref'
              ? `Fim: o Jogador ${effect.value.slot} chegou primeiro`
              : 'Fim da partida'
          break
        default:
          // Nascer, sumir e dono chegam pelas réplicas.
          return
      }
      schedule()
    },
    validateState(state) {
      alive()
      let points = 0
      const owners = new Set<number>()
      for (const entity of state.publicState.entities) {
        const kind = options.definitions.indexOf(entity.definitionId)
        if (kind < 0) continue
        if (pointKinds.has(kind)) {
          points++
          continue
        }
        if (turtleKinds.has(kind)) {
          if (entity.ownerSlot === null || owners.has(entity.ownerSlot))
            throw new PresentationError(
              'STATE_INVALID',
              'Cada pessoa tem uma tartaruga só, e ela tem dono.',
            )
          owners.add(entity.ownerSlot)
        }
      }
      if (points > options.drawingBudget)
        throw new PresentationError(
          'STATE_INVALID',
          'O desenho da partida passou do orçamento combinado nas regras.',
        )
    },
    subscribeInput(listener) {
      alive()
      inputListeners.add(listener)
      const current = currentMovement()
      if (current?.values.some((value) => value !== 0)) {
        try {
          listener({ seq: ++seq, tick: 0, action: current.movement.action, values: current.values })
        } catch (error) {
          inputListeners.delete(listener)
          throw error
        }
      }
      return () => {
        inputListeners.delete(listener)
      }
    },
    subscribeLifecycle(listener): Unsubscribe {
      alive()
      lifecycleListeners.add(listener)
      return () => {
        lifecycleListeners.delete(listener)
      }
    },
    stop() {
      if (disposed || stopped) return
      stopped = true
      releaseAll()
      emitLifecycle('stop')
    },
    resume() {
      if (disposed) return
      stopped = false
    },
    restart() {
      alive()
      renew('same')
      schedule()
      emitLifecycle('restart')
    },
    clear() {
      alive()
      renew('new')
      schedule()
    },
    dispose() {
      if (disposed) return
      // Revogar antes dos observadores: eles podem descartar de novo ou tentar usar a ponte.
      disposed = true
      releaseNative()
      releaseAll()
      emitLifecycle('dispose')
      stopKeys()
      replicas.clear()
      byEntity.clear()
      lines.clear()
      strokeIds.clear()
      dirtyLines.clear()
      outbox.clear()
      known.clear()
      inputListeners.clear()
      lifecycleListeners.clear()
      held.clear()
    },
    async flush() {
      await new Promise<void>((done) => queueMicrotask(done))
      while (inFlight) await inFlight
    },
    counts() {
      let turtles = 0
      for (const replica of replicas.values()) if (turtleKinds.has(replica.kind)) turtles++
      return {
        layer,
        replicas: replicas.size,
        turtles,
        points: pointCount(),
        lines: [...lines.values()].filter((members) => members.size).length,
      }
    },
    personal: () => ({ camera: cameraLease ? 'seguir' : camera, selected }),
  }
  return host
}
