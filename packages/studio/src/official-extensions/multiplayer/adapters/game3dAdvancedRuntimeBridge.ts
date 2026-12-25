/**
 * Ponte de apresentação do Jogo 3D Avançado (MP-37).
 *
 * Dirige um runtime REAL do Jogo 3D Avançado (`window.SZGameKit3D`) só pelas APIs oficiais de quem
 * hospeda o jogo (`game-3d-advanced/runtimeContract.ts`). Não roda física: o kernel decide e a
 * ponte mostra.
 *
 * - CENA: a vigente do runtime (`currentScene`), com as réplicas numa camada de apresentação
 *   (`createPresentationLayer`) fora dos moldes vivos da criança: o código do projeto não alcança
 *   as réplicas (nem "Para cada", vizinhos, zonas, mira, dano ou "Recolher todos") e a física
 *   local não as move. A pose entra só pelo caminho online do motor (`layer.setPose`), na hora em
 *   que o estado chega (nunca corrigida no fim do quadro).
 * - MOLDES E INSTÂNCIAS: uma definição pode mostrar um molde do projeto (`appearance.mold`), que é
 *   encaixado no collider pela caixa declarada das peças (`fitMoldToShape`); sem molde (fora da
 *   receita, orçamento de modelos cheio ou clone que falhou) aparecem as primitivas da forma das
 *   regras, do mesmo tamanho. Recursos são do motor:
 *   remover uma réplica descarta só o que era dela.
 * - HANDLES por réplica: `localId` nunca reusado e `generation` da ponte (troca a cada recomeço,
 *   troca de cena, limpeza e descarte). Um personagem destruído e recriado com o mesmo molde (e o
 *   mesmo `entityId` numa geração nova do kernel) ganha um handle novo; o velho é recusado.
 * - ESTADO de apresentação (FSM): um campo das regras (`appearance.state`) escolhe o estado, que
 *   toca só a animação amarrada pela criança, sem rodar os ganchos de estado do projeto.
 * - EFEITOS confirmados (a deduplicação por `effectId` é do adaptador): placar, objetivo, vez e
 *   fim vão para a camada de texto do anfitrião; `teleport` (respawn) pisca a réplica e treme a
 *   câmera do próprio jogador; `reaction` mostra o texto aprovado da reação; um campo de vida que
 *   DESCE (`appearance.hit`) pisca a réplica atingida.
 * - CICLO DE VIDA pelo runtime (`onLifecycle`): partida nova e troca de cena invalidam os handles
 *   e viram `restart`; a pausa de quem hospeda solta as teclas e vira `stop`; o descarte geral
 *   descarta a ponte.
 * - CÂMERA: a de quem hospeda (`hostFollowCamera`) segue o próprio herói por cima do modo da
 *   criança e é solta quando ele deixa de ser do jogador, sai da cena, na troca de cena, na limpeza
 *   e no descarte.
 */
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import type { Object3D } from 'three'
import type {
  Game3dAdvancedHostApi,
  Game3dAdvancedLifecycleEvent,
  Game3dAdvancedPresentationLayer,
  Game3dAdvancedScene,
} from '../../game-3d-advanced/runtimeContract'
import {
  type AdapterPresentationDescriptor,
  type AuthorizedEntityView,
  type ConfirmedEffect,
  type Game3dAdvancedRuntimeBridge,
  type LocalEntityHandle,
  PresentationError,
  type RuntimeLifecycleEvent,
  type Unsubscribe,
  validatePresentation,
} from '../adapter-runtime-contract'
import { movementValues, type SimulatorControls } from '../simulator/rulesControls'
import {
  ENGINE_TOUCH_MOVE_CODES,
  type EngineTouchEvent,
  type EngineTouchSource,
  engineTouchButtons,
} from './engineTouchInput'
import { fitMoldToShape } from './game3dAdvancedPresentation'
import { type Game3dReplicaShape, game3dReplicaShapes } from './game3dPresentation'

export interface Game3dAdvancedKeyboardLike {
  readonly code?: unknown
  readonly repeat?: unknown
}
/** Teclado, perda de foco e visibilidade; o toque chega pela superfície de quem hospeda. */
export interface Game3dAdvancedEventTarget extends EngineTouchSource {
  addEventListener(type: string, listener: (event: Game3dAdvancedKeyboardLike) => void): void
  removeEventListener(type: string, listener: (event: Game3dAdvancedKeyboardLike) => void): void
}

/** Aparência aprovada de uma definição (vem do projeto, nunca do jogador). */
export interface Game3dAdvancedReplicaAppearance {
  /** Molde do projeto que desenha a definição; sem ele, as primitivas da forma das regras. */
  readonly mold?: string | null
  /** Cor das primitivas e do marcador. */
  readonly color: string
  /** Cor do próprio jogador (primitivas e marcador), para ele se reconhecer. */
  readonly ownColor?: string
  /** Um anel no chão, na cor do dono, sob a réplica. */
  readonly marker?: boolean
  /** Campo de apresentação que, verdadeiro, esconde a réplica (ex.: `field.taken`). */
  readonly hiddenWhen?: string
  /** Campo de escolha das regras que dá o estado de apresentação: `states[valor]`. */
  readonly state?: { readonly field: string; readonly states: readonly string[] }
  /** Campo numérico (a vida): quando DESCE, a réplica pisca (acerto confirmado). */
  readonly hit?: string
  /** A câmera local segue a réplica desta definição que for do jogador desta janela. */
  readonly followCamera?: boolean
}

export interface Game3dAdvancedBridgeOptions {
  /** As APIs oficiais do runtime (`window.SZGameKit3D` da janela deste jogador). */
  readonly api: Game3dAdvancedHostApi
  /** A janela deste jogador: teclado, perda de foco e visibilidade. */
  readonly events: Game3dAdvancedEventTarget
  /** As regras compiladas: as formas das réplicas saem dos colliders delas. */
  readonly rules: unknown
  /** Indexada pela chave `kind` do catálogo de apresentação (ordem de `rules.entities`). */
  readonly appearance: readonly Game3dAdvancedReplicaAppearance[]
  readonly descriptor: AdapterPresentationDescriptor
  readonly controls: SimulatorControls
  /** Texto aprovado de cada reação das regras (`reaction` → `choiceId`). */
  readonly reactions?: readonly string[]
  /** `follow-own` (padrão): a câmera acompanha o próprio herói; `project`: fica com o projeto. */
  readonly camera?: 'follow-own' | 'project'
  /** A camada de texto do Multiplayer do anfitrião (placar, vez, fim); `''` apaga. */
  readonly hud: (text: string) => void
  /** Erro de um assinante da ponte (o adaptador); padrão: relançado fora da pilha da chamada. */
  readonly reportError?: (error: unknown) => void
}

/** O lado do anfitrião. Pausa, recomeço e descarte do jogo são do runtime. */
export interface Game3dAdvancedRuntimeHost extends Game3dAdvancedRuntimeBridge {
  /** Recomeça o jogo pelo próprio runtime (partida nova); as réplicas voltam pelo aviso `restart`. */
  restart(): void
  /** Solta as teclas e para a entrada da partida (o jogo continua desenhando). */
  stop(): void
  /** A entrada volta a valer. */
  resume(): void
  /** Remove todas as réplicas e invalida os handles (troca de sala ou de adaptador). */
  clear(): void
  /** Descarte final: réplicas, câmera, placar, listeners e assinaturas. Idempotente. */
  dispose(): void
}

interface WaitingReplica {
  readonly handle: LocalEntityHandle
  readonly entityId: number
  view: AuthorizedEntityView
}

interface Replica {
  readonly handle: LocalEntityHandle
  readonly entityId: number
  readonly scene: Game3dAdvancedScene
  readonly root: Object3D
  /** Primitivas que levam a cor (as instâncias de molde ficam com as cores da criança). */
  readonly tinted: readonly Object3D[]
  readonly body: Object3D | null
  readonly kind: number
  color: string
  hidden: boolean
  owned: boolean
  state: string
  life: number | null
}

const MOVE_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, 1],
  KeyW: [0, 1],
  ArrowDown: [0, -1],
  KeyS: [0, -1],
}
const JUMP_KEYS: ReadonlySet<string> = new Set(['Space'])
/** Ações sem argumento, na ordem dos botões das regras: Enter, E, F, Q, R. */
export const GAME_3D_ADVANCED_BUTTON_KEYS: readonly string[] = [
  'Enter',
  'KeyE',
  'KeyF',
  'KeyQ',
  'KeyR',
]
/** Distância e altura da câmera que acompanha o próprio herói, em blocos. */
const FOLLOW_DISTANCE = 7
const FOLLOW_HEIGHT = 4
const HIT_FLASH_SECONDS = 0.5
const RESPAWN_FLASH_SECONDS = 0.8

const clamp = (value: number) => Math.max(-1, Math.min(1, value))
/** Sem `-0` na entrada: o kernel e as comparações tratam o zero como um só. */
const plain = (value: number) => (value === 0 ? 0 : value)

export function createGame3dAdvancedRuntimeBridge(
  options: Game3dAdvancedBridgeOptions,
): Game3dAdvancedRuntimeHost {
  const { api, events, descriptor, controls } = options
  if (descriptor.engineId !== 'game-3d-advanced' || descriptor.dimension !== '3d')
    throw new PresentationError(
      'ENGINE_MISMATCH',
      'A ponte do Jogo 3D Avançado só apresenta regras 3D deste motor.',
    )
  const shapes = game3dReplicaShapes(options.rules)
  const followMode = options.camera ?? 'follow-own'
  const report =
    options.reportError ??
    ((error: unknown) => {
      setTimeout(() => {
        throw error
      }, 0)
    })
  let generation = 1
  let nextLocalId = 1
  let disposed = false
  /** A pausa do jogo pelo runtime e a parada pela partida: a entrada para com qualquer uma. */
  let runtimePaused = api.isPaused()
  let matchStopped = false
  let stopped = runtimePaused
  let scene: Game3dAdvancedScene | null = null
  let layer: Game3dAdvancedPresentationLayer | null = null
  let camera: { target: Replica } | null = null
  const replicas = new Map<number, Replica>()
  /**
   * Réplicas pedidas antes da primeira cena do projeto: na prévia Multiplayer, o motor entrega a
   * porta (e a partida confirma o estado inicial) antes de o programa da criança montar o mundo.
   * Elas nascem na primeira cena com os mesmos handles, sem aviso `restart`.
   */
  const waiting = new Map<number, WaitingReplica>()
  /** Já houve uma cena: depois dela, sem cena, a ponte recusa como antes (o recomeço recria). */
  let adopted = false
  const byEntity = new Map<number, number>()
  const inputListeners = new Set<(input: PlayerInput) => void>()
  const lifecycleListeners = new Set<(event: RuntimeLifecycleEvent) => void>()
  const held = new Set<string>()
  /** As setas seguradas no toque, à parte do teclado: soltar uma não solta a outra. */
  const touchHeld = new Set<string>()
  let seq = 0
  let lastDirection = '0,0'

  const alive = () => {
    if (disposed)
      throw new PresentationError('DETACHED', 'A ponte do Jogo 3D Avançado já foi descartada.')
  }

  function notify<T>(listeners: Iterable<(value: T) => void>, value: T) {
    for (const listener of [...listeners]) {
      try {
        listener(value)
      } catch (error) {
        report(error)
      }
    }
  }

  const emitLifecycle = (event: RuntimeLifecycleEvent) => notify(lifecycleListeners, event)

  function emitInput(action: string, values: readonly number[]) {
    seq++
    // O tick é carimbado pelo adaptador em `collectInput`; aqui só a ordem local importa.
    notify(inputListeners, { seq, tick: 0, action, values })
  }

  /** Parado pela pausa de quem hospeda: a ponte não manda entrada nenhuma. */
  const paused = () => stopped || api.isPaused()

  function direction(): { x: number; y: number } {
    if (paused()) return { x: 0, y: 0 }
    let x = 0
    let y = 0
    for (const code of [...held, ...touchHeld]) {
      const step = MOVE_KEYS[code]
      if (!step) continue
      x += step[0]
      y += step[1]
    }
    return { x: clamp(x), y: clamp(y) }
  }

  function movement(jump: boolean): number[] | null {
    const move = controls.movement
    if (!move) return null
    const values = movementValues({ dimension: '3d', movement: move }, direction()).map(plain)
    if (jump && move.arity > move.axes) values[move.axes] = 1
    return values
  }

  /** Andar muda quando a direção muda; pular é um pulso (vale no tick do aperto). */
  function emitMovement(jump: boolean) {
    const values = movement(jump)
    if (!values || !controls.movement) return
    const { x, y } = direction()
    const key = `${x},${y}`
    if (key === lastDirection && !jump) return
    lastDirection = key
    emitInput(controls.movement.action, values)
  }

  const codeOf = (event: Game3dAdvancedKeyboardLike) =>
    typeof event.code === 'string' ? event.code : ''

  const onKeyDown = (event: Game3dAdvancedKeyboardLike) => {
    if (disposed || paused()) return
    const code = codeOf(event)
    if (code in MOVE_KEYS) {
      held.add(code)
      emitMovement(false)
      return
    }
    if (JUMP_KEYS.has(code)) {
      if (event.repeat !== true) emitMovement(true)
      return
    }
    const button = GAME_3D_ADVANCED_BUTTON_KEYS.indexOf(code)
    if (button >= 0 && event.repeat !== true && controls.buttons[button])
      emitInput(controls.buttons[button], [])
  }
  const onKeyUp = (event: Game3dAdvancedKeyboardLike) => {
    if (held.delete(codeOf(event))) emitMovement(false)
  }
  const releaseAll = () => {
    held.clear()
    touchHeld.clear()
    emitMovement(false)
  }

  function releaseCamera() {
    const current = camera
    camera = null
    if (current) api.releaseHostCamera(current.target.scene)
  }

  function follow(replica: Replica) {
    if (camera) return
    camera = { target: replica }
    api.hostFollowCamera(replica.scene, replica.root, {
      distance: FOLLOW_DISTANCE,
      height: FOLLOW_HEIGHT,
    })
  }

  /** Solta todas as réplicas e invalida os handles. */
  function dropAll() {
    if (camera) releaseCamera()
    if (layer?.alive()) for (const replica of replicas.values()) layer.remove(replica.root)
    replicas.clear()
    waiting.clear()
    byEntity.clear()
    generation++
  }

  /** A cena vigente mudou: as réplicas da anterior saem e o adaptador recria pelo `restart`. */
  // Toda partida nova troca o marcador da cena: um aviso atrasado (ou repetido) da cena que a
  // ponte já usa não muda nada e não vira outro recomeço.
  function switchTo(next: Game3dAdvancedScene | null, restarted: boolean) {
    if (next === scene) return
    if (!adopted && next !== null && !restarted) {
      // A primeira cena do projeto: as réplicas que esperavam nascem nela, com os mesmos handles.
      adopted = true
      scene = next
      layer = api.createPresentationLayer(next)
      const pending = [...waiting.values()]
      waiting.clear()
      for (const entry of pending) {
        try {
          if (!layer) throw new PresentationError('DETACHED', 'A cena não aceitou a camada.')
          replicas.set(entry.handle.localId, materialize(next, layer, entry))
        } catch (error) {
          byEntity.delete(entry.entityId)
          report(error)
        }
      }
      return
    }
    const previous = scene
    dropAll()
    layer?.dispose()
    scene = next
    if (next) adopted = true
    layer = next ? api.createPresentationLayer(next) : null
    // A primeira cena (o mundo ficou pronto) não tinha réplica nenhuma: não é um recomeço.
    if (previous !== null || restarted) emitLifecycle('restart')
  }

  function onRuntime(event: Game3dAdvancedLifecycleEvent) {
    if (disposed) return
    switch (event.type) {
      case 'pause':
        runtimePaused = true
        if (stopped) return
        releaseAll()
        stopped = true
        emitLifecycle('stop')
        return
      case 'resume':
        // Só a pausa do runtime sai; uma parada pela partida continua valendo.
        runtimePaused = false
        stopped = matchStopped
        return
      case 'scene':
      case 'restart':
        // A cena é sempre a vigente: um aviso de uma cena que já saiu não a traz de volta.
        switchTo(api.currentScene(), event.type === 'restart')
        return
      case 'dispose':
        host.dispose()
        return
    }
  }

  function currentScene(): { scene: Game3dAdvancedScene; layer: Game3dAdvancedPresentationLayer } {
    if (scene && api.currentScene() !== scene)
      // O runtime avisa a troca numa microtarefa; até lá nada é feito na cena que está saindo.
      throw new PresentationError('STALE_HANDLE', 'A cena do jogo acabou de mudar.')
    if (!scene || !layer?.alive())
      throw new PresentationError('DETACHED', 'O projeto ainda não tem um mundo 3D vivo.')
    return { scene, layer }
  }

  function tint(replica: Replica, color: string) {
    if (replica.color === color) return
    replica.color = color
    for (const part of replica.tinted) layer?.setColor(part, color)
  }

  function numberField(view: AuthorizedEntityView, key: string | undefined): number | null {
    if (!key) return null
    const value = view.presentation[key]
    return typeof value === 'number' && Number.isFinite(value) ? value : null
  }

  function place(
    target: Game3dAdvancedPresentationLayer,
    replica: Replica,
    view: AuthorizedEntityView,
  ) {
    const [x, y, z] = view.position
    const [qx, qy, qz, qw] = view.rotation
    // O caminho online do motor: pose inteira na hora, quaternion validado (inválido é recusado).
    if (!target.setPose(replica.root, x, y, z, qx, qy, qz, qw))
      throw new PresentationError('STATE_INVALID', 'Transformação da entidade fora do formato.')
    const appearance = options.appearance[replica.kind]!
    replica.owned = view.presentation.owned === true
    tint(replica, replica.owned && appearance.ownColor ? appearance.ownColor : appearance.color)
    const hidden = appearance.hiddenWhen ? view.presentation[appearance.hiddenWhen] === true : false
    if (hidden !== replica.hidden) {
      replica.hidden = hidden
      target.setVisible(replica.root, !hidden)
    }
    if (appearance.state && replica.body) {
      const index = numberField(view, appearance.state.field)
      const next = index === null ? undefined : appearance.state.states[index]
      if (next && next !== replica.state) {
        replica.state = next
        target.setState(replica.body, next)
      }
    }
    const life = numberField(view, appearance.hit)
    if (life !== null && replica.life !== null && life < replica.life)
      target.flash(replica.root, HIT_FLASH_SECONDS)
    replica.life = life
    if (camera?.target === replica && !replica.owned) releaseCamera()
    else if (followMode === 'follow-own' && appearance.followCamera && replica.owned)
      follow(replica)
  }

  function build(
    target: Game3dAdvancedPresentationLayer,
    root: Object3D,
    shape: Game3dReplicaShape,
    appearance: Game3dAdvancedReplicaAppearance,
  ): { tinted: Object3D[]; body: Object3D | null } {
    const attach = (part: Object3D | null) => {
      if (!part || !target.add(root, part))
        throw new PresentationError(
          'PRESENTATION_INVALID',
          'A camada de apresentação da cena chegou ao limite de objetos.',
        )
      return part
    }
    const tinted: Object3D[] = []
    let body: Object3D | null = null
    const box = appearance.mold ? target.moldBox(appearance.mold) : null
    // Sem instância (molde fora da receita, orçamento de modelos cheio ou clone que falhou), a
    // réplica usa a forma das regras: o jogador aparece do mesmo tamanho, sem o desenho da criança.
    const mold = appearance.mold && box ? target.createMold(appearance.mold) : null
    if (mold && box) {
      body = attach(mold)
      const fit = fitMoldToShape(box, shape)
      target.setPose(body, fit.offset[0], fit.offset[1], fit.offset[2], 0, 0, 0, 1)
      if (!target.setScaleXYZ(body, ...fit.scale))
        throw new PresentationError('PRESENTATION_INVALID', 'O encaixe do molde é inválido.')
    } else {
      for (const piece of shape.parts) {
        const [width, height, depth] = piece.size
        const part = attach(
          piece.primitive === 'box'
            ? target.createBox({ color: appearance.color })
            : piece.primitive === 'sphere'
              ? target.createSphere({ color: appearance.color })
              : target.createCapsule({ radius: width / 2, height, color: appearance.color }),
        )
        const [qx, qy, qz, qw] = piece.rotation
        target.setPose(part, piece.offset[0], piece.offset[1], piece.offset[2], qx, qy, qz, qw)
        // A cápsula já nasce na medida (esticar deformaria as pontas).
        if (piece.primitive !== 'capsule') target.setScaleXYZ(part, width, height, depth)
        tinted.push(part)
      }
    }
    if (appearance.marker) {
      // O anel do dono, achatado no chão da forma (fora da colisão: é só desenho).
      const ring = attach(target.createCylinder({ color: appearance.color }))
      const side = Math.max(shape.size[0], shape.size[2]) * 1.4
      const floor = shape.center[1] - shape.size[1] / 2
      target.setPose(ring, shape.center[0], floor + 0.02, shape.center[2], 0, 0, 0, 1)
      target.setScaleXYZ(ring, side, 0.04, side)
      tinted.push(ring)
    }
    return { tinted, body }
  }

  function resolve(handle: LocalEntityHandle): Replica {
    alive()
    currentScene()
    if (handle.engineId !== 'game-3d-advanced')
      throw new PresentationError('ENGINE_MISMATCH', 'Handle de outro motor.')
    if (handle.generation !== generation)
      throw new PresentationError('STALE_HANDLE', 'Handle de uma execução anterior do jogo.')
    const replica = replicas.get(handle.localId)
    if (!replica || replica.handle !== handle)
      throw new PresentationError('UNKNOWN_HANDLE', 'Réplica inexistente.')
    return replica
  }

  function sameShape(view: AuthorizedEntityView): boolean {
    return (
      view.position.length === 3 &&
      view.rotation.length === 4 &&
      view.position.every(Number.isFinite) &&
      view.rotation.every(Number.isFinite)
    )
  }

  function replicaOf(entityId: number | null): Replica | undefined {
    const localId = entityId === null ? undefined : byEntity.get(entityId)
    return localId === undefined ? undefined : replicas.get(localId)
  }

  /** A forma e a aparência aprovadas da definição, ou a recusa. */
  function definitionOf(view: AuthorizedEntityView) {
    const catalog = validatePresentation(view.presentation)
    const kind = typeof catalog.kind === 'number' ? catalog.kind : -1
    const appearance = options.appearance[kind]
    const shape = shapes[kind]
    if (!appearance || !shape)
      throw new PresentationError('PRESENTATION_INVALID', 'Definição sem aparência aprovada.')
    return { kind, appearance, shape }
  }

  function checkTransform(view: AuthorizedEntityView) {
    if (!sameShape(view))
      throw new PresentationError('STATE_INVALID', 'Transformação da entidade fora do formato.')
  }

  /** Os objetos de uma réplica na camada da cena, já na pose da vista. */
  function materialize(
    target: Game3dAdvancedScene,
    presentation: Game3dAdvancedPresentationLayer,
    entry: WaitingReplica,
  ): Replica {
    const { kind, appearance, shape } = definitionOf(entry.view)
    const root = presentation.createModel()
    if (!root)
      throw new PresentationError(
        'PRESENTATION_INVALID',
        'A camada de apresentação da cena chegou ao limite de objetos.',
      )
    let built: { tinted: Object3D[]; body: Object3D | null }
    try {
      built = build(presentation, root, shape, appearance)
    } catch (error) {
      presentation.remove(root)
      throw error
    }
    const replica: Replica = {
      handle: entry.handle,
      entityId: entry.entityId,
      scene: target,
      root,
      tinted: built.tinted,
      body: built.body,
      kind,
      color: '',
      hidden: false,
      owned: false,
      state: '',
      life: null,
    }
    try {
      place(presentation, replica, entry.view)
    } catch (error) {
      if (camera?.target === replica) releaseCamera()
      presentation.remove(root)
      throw error
    }
    return replica
  }

  /** A réplica que espera a primeira cena, pelo handle; `null` se o handle não é de uma delas. */
  function waitingOf(handle: LocalEntityHandle): WaitingReplica | null {
    if (adopted || handle.engineId !== 'game-3d-advanced' || handle.generation !== generation)
      return null
    const entry = waiting.get(handle.localId)
    return entry && entry.handle === handle ? entry : null
  }

  events.addEventListener('keydown', onKeyDown)
  events.addEventListener('keyup', onKeyUp)
  events.addEventListener('blur', releaseAll)
  events.addEventListener('visibilitychange', releaseAll)
  /**
   * Toque (MP-36 a MP-38): o mesmo caminho do teclado. O direcional anda, "pular" é o pulso do
   * pulo e cada botão é uma ação sem argumento das regras, na mesma ordem das teclas.
   */
  const onTouch = ({ control, index, pressed }: EngineTouchEvent) => {
    if (disposed || (pressed && paused())) return
    if (control === 'jump') {
      if (pressed) emitMovement(true)
      return
    }
    if (control === 'button') {
      const action = controls.buttons[index]
      if (pressed && index < GAME_3D_ADVANCED_BUTTON_KEYS.length && action) emitInput(action, [])
      return
    }
    const code = ENGINE_TOUCH_MOVE_CODES[control]
    if (pressed) touchHeld.add(code)
    else touchHeld.delete(code)
    emitMovement(false)
  }
  const stopTouch = events.subscribeControls?.(
    {
      movement: controls.movement !== null,
      jump: controls.movement !== null && controls.movement.arity > controls.movement.axes,
      buttons: engineTouchButtons(
        Math.min(controls.buttons.length, GAME_3D_ADVANCED_BUTTON_KEYS.length),
      ),
    },
    onTouch,
  )
  const stopRuntime = api.onLifecycle(onRuntime)
  // Uma cena que já existe é adotada sem aviso: não havia réplica nenhuma.
  scene = api.currentScene()
  layer = scene ? api.createPresentationLayer(scene) : null
  adopted = scene !== null

  const host: Game3dAdvancedRuntimeHost = {
    engineId: 'game-3d-advanced',
    findBoundEntity(entityId) {
      alive()
      const localId = byEntity.get(entityId)
      // Antes da primeira cena, valem as réplicas que esperam por ela.
      if (!adopted) return localId === undefined ? null : (waiting.get(localId)?.handle ?? null)
      if (api.currentScene() !== scene) return null
      return localId === undefined ? null : (replicas.get(localId)?.handle ?? null)
    },
    createReplica(view) {
      alive()
      if (byEntity.has(view.entityId))
        throw new PresentationError(
          'ENTITY_ALREADY_BOUND',
          `A entidade ${view.entityId} já tem réplica.`,
        )
      if (!adopted) {
        // Sem cena ainda: a réplica espera a primeira, já conferida, e nasce nela.
        definitionOf(view)
        checkTransform(view)
        const handle: LocalEntityHandle = Object.freeze({
          engineId: 'game-3d-advanced',
          localId: nextLocalId++,
          generation,
        })
        waiting.set(handle.localId, { handle, entityId: view.entityId, view })
        byEntity.set(view.entityId, handle.localId)
        return handle
      }
      const { scene: target, layer: presentation } = currentScene()
      definitionOf(view)
      checkTransform(view)
      const handle: LocalEntityHandle = Object.freeze({
        engineId: 'game-3d-advanced',
        localId: nextLocalId++,
        generation,
      })
      const replica = materialize(target, presentation, { handle, entityId: view.entityId, view })
      // Só depois de apresentar um estado válido a réplica passa a existir para o adaptador.
      replicas.set(handle.localId, replica)
      byEntity.set(view.entityId, handle.localId)
      return handle
    },
    applyReplica(handle, view) {
      const pending = waitingOf(handle)
      if (pending) {
        definitionOf(view)
        checkTransform(view)
        if (view.entityId !== pending.entityId)
          throw new PresentationError('UNKNOWN_HANDLE', 'Handle ligado a outra entidade.')
        pending.view = view
        return
      }
      const replica = resolve(handle)
      validatePresentation(view.presentation)
      if (view.entityId !== replica.entityId)
        throw new PresentationError('UNKNOWN_HANDLE', 'Handle ligado a outra entidade.')
      if (!sameShape(view))
        throw new PresentationError('STATE_INVALID', 'Transformação da entidade fora do formato.')
      place(currentScene().layer, replica, view)
    },
    removeReplica(handle) {
      const pending = waitingOf(handle)
      if (pending) {
        waiting.delete(handle.localId)
        byEntity.delete(pending.entityId)
        return
      }
      const replica = resolve(handle)
      replicas.delete(handle.localId)
      byEntity.delete(replica.entityId)
      if (camera?.target === replica) releaseCamera()
      layer?.remove(replica.root)
    },
    presentEffect(effect: ConfirmedEffect) {
      alive()
      // Antes da primeira cena, o placar já vale (é a camada de texto de quem hospeda).
      const target = scene !== null ? currentScene().layer : null
      let text: string | null = null
      switch (effect.kind) {
        case 'score':
          text = `Pontos: ${typeof effect.value === 'number' ? effect.value : 0}`
          break
        case 'objective':
          text = `Objetivo: ${typeof effect.value === 'number' ? effect.value : 0}`
          break
        case 'turn':
          if (
            effect.value &&
            typeof effect.value === 'object' &&
            effect.value.kind === 'player-ref'
          )
            text = `Vez do Jogador ${effect.value.slot}`
          break
        case 'result':
          text = 'Fim da partida'
          break
        case 'reaction': {
          const choice =
            effect.value && typeof effect.value === 'object' && effect.value.kind === 'choice'
              ? effect.value.id
              : null
          text = choice === null ? null : (options.reactions?.[choice] ?? null)
          break
        }
        case 'teleport': {
          // Respawn: a réplica pisca onde reapareceu; o próprio jogador sente um tremor.
          const replica = replicaOf(effect.entityId)
          if (!replica || !target) return
          target.flash(replica.root, RESPAWN_FLASH_SECONDS)
          if (replica.owned) api.cameraShake(0.3, 0.3)
          return
        }
        default:
          // Nascer, sumir e dono chegam pelas réplicas.
          return
      }
      if (text !== null) options.hud(text)
    },
    subscribeInput(listener) {
      alive()
      inputListeners.add(listener)
      // Um adaptador novo (recomeço da sala) recebe a direção que já está segurada.
      const values = movement(false)
      const { x, y } = direction()
      if (controls.movement && values && (x !== 0 || y !== 0)) {
        seq++
        notify([listener], { seq, tick: 0, action: controls.movement.action, values })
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
    restart() {
      alive()
      // O runtime recomeça fora do quadro e avisa `restart`; a cena nova traz a camada nova.
      api.restart()
    },
    stop() {
      if (disposed || matchStopped) return
      matchStopped = true
      if (stopped) return
      releaseAll()
      stopped = true
      emitLifecycle('stop')
    },
    resume() {
      if (disposed) return
      // Com o jogo pausado pelo runtime, a entrada continua parada até o `resume` dele.
      matchStopped = false
      stopped = runtimePaused
    },
    clear() {
      alive()
      dropAll()
      options.hud('')
    },
    dispose() {
      if (disposed) return
      disposed = true
      const errors: unknown[] = []
      const clean = (work: () => void) => {
        try {
          work()
        } catch (error) {
          errors.push(error)
        }
      }
      clean(() => emitLifecycle('dispose'))
      clean(stopRuntime)
      clean(dropAll)
      clean(() => layer?.dispose())
      layer = null
      scene = null
      clean(() => options.hud(''))
      clean(() => events.removeEventListener('keydown', onKeyDown))
      clean(() => events.removeEventListener('keyup', onKeyUp))
      clean(() => events.removeEventListener('blur', releaseAll))
      clean(() => events.removeEventListener('visibilitychange', releaseAll))
      clean(() => stopTouch?.())
      replicas.clear()
      byEntity.clear()
      inputListeners.clear()
      lifecycleListeners.clear()
      held.clear()
      if (errors.length)
        throw new AggregateError(errors, 'Falha ao descartar a ponte do Jogo 3D Avançado.')
    },
  }
  return host
}
