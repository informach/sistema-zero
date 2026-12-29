/**
 * Ponte de apresentação do Jogo 3D (MP-36).
 *
 * Dirige um runtime REAL do Jogo 3D (`window.SZGame3D`) só pelas APIs oficiais de quem hospeda o
 * jogo (`game-3d/runtimeContract.ts`); não roda física: o kernel decide e a ponte mostra.
 *
 * - a cena é a vigente do runtime (`currentScene`), e as réplicas ficam na camada de apresentação
 *   dela (`createPresentationLayer`): fora do teto de objetos, da mira e do clique da criança, com
 *   teto próprio, e mortas junto com a cena;
 * - o ciclo de vida chega pelo próprio runtime (`onLifecycle`): o recomeço (da prévia ou do
 *   "recomeçar" do projeto) e a troca de cena invalidam os handles e viram um aviso `restart`; a
 *   pausa do anfitrião (`SZGame3D.pause()`, o `pauseMethod` do `GAME_3D_LIFECYCLE`) solta as teclas
 *   e vira `stop`; o descarte geral (`disposeAll`) descarta a ponte. Os avisos do runtime vêm em
 *   fila, fora das chamadas: nenhuma chamada do adaptador dispara um aviso no meio;
 * - posição e quaternion do kernel na raiz da réplica (`setQuaternion`), e a medida das peças pela
 *   forma das regras (`setScaleXYZ` e cápsula de verdade);
 * - os recursos são do runtime: geometria primitiva compartilhada com contagem de usos, material
 *   próprio por peça, textura e GLB em cache do documento. Remover uma réplica descarta só o que
 *   era dela;
 * - o modelo GLB é só aparência: o tamanho vem dos colliders das regras e, enquanto o arquivo não
 *   chega (ou se falhar), aparece o cubo de reserva do motor, do mesmo tamanho;
 * - o placar do Multiplayer vai para a camada de texto do anfitrião (`hud`), não para o HUD da
 *   criança; a câmera que acompanha o próprio herói é a de quem hospeda (`hostFollowCamera`), por
 *   cima do modo de câmera do projeto, e é solta quando o herói deixa de ser do jogador, sai da
 *   cena, na troca de cena, na limpeza e no descarte (o projeto volta exatamente ao que era).
 */
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import type { Object3D } from 'three'
import type {
  Game3dHostApi,
  Game3dLifecycleEvent,
  Game3dPresentationLayer,
  Game3dScene,
} from '../../game-3d/runtimeContract'
import {
  type AdapterPresentationDescriptor,
  type AuthorizedEntityView,
  type ConfirmedEffect,
  type Game3dRuntimeBridge,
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
import { type Game3dReplicaShape, game3dModelSize, game3dReplicaShapes } from './game3dPresentation'

export interface Game3dKeyboardLike {
  readonly code?: unknown
  readonly repeat?: unknown
}
/** Teclado, perda de foco e visibilidade; o toque chega pela superfície de quem hospeda. */
export interface Game3dEventTarget extends EngineTouchSource {
  addEventListener(type: string, listener: (event: Game3dKeyboardLike) => void): void
  removeEventListener(type: string, listener: (event: Game3dKeyboardLike) => void): void
}

/** Aparência aprovada de uma definição (vem do projeto, nunca do jogador). */
export interface Game3dReplicaAppearance {
  readonly color: string
  /** Cor da réplica do próprio jogador, para ele se reconhecer. */
  readonly ownColor?: string
  /** Modelo .glb do projeto, pelo nome; só vale se o anfitrião o aprovar. */
  readonly model?: string | null
  /** Imagem do projeto aplicada às peças primitivas; só vale se o anfitrião a aprovar. */
  readonly texture?: string | null
  /** Campo de apresentação que, verdadeiro, esconde a réplica (ex.: `field.taken`). */
  readonly hiddenWhen?: string
  /** A câmera local segue a réplica desta definição que for do jogador desta janela. */
  readonly followCamera?: boolean
}

export interface Game3dBridgeOptions {
  /** As APIs oficiais do runtime (`window.SZGame3D` da janela deste jogador). */
  readonly api: Game3dHostApi
  /** A janela deste jogador: teclado, perda de foco e visibilidade. */
  readonly events: Game3dEventTarget
  /** As regras compiladas: as formas das réplicas saem dos colliders delas. */
  readonly rules: unknown
  /** Indexada pela chave `kind` do catálogo de apresentação (ordem de `rules.entities`). */
  readonly appearance: readonly Game3dReplicaAppearance[]
  readonly descriptor: AdapterPresentationDescriptor
  readonly controls: SimulatorControls
  /** Se o asset pertence aos aprovados do projeto (o `assetResolver` das MP-21/22). */
  readonly approvedAsset: (kind: 'model3d' | 'image', name: string) => boolean
  /** `follow-own` (padrão): a câmera acompanha o próprio herói; `project`: fica com o projeto. */
  readonly camera?: 'follow-own' | 'project'
  /** A camada de texto do Multiplayer do anfitrião (placar, vez, fim); `''` apaga. */
  readonly hud: (text: string) => void
  /**
   * Erro de um assinante da ponte (o adaptador). Não pode parar os outros assinantes nem virar
   * "erro no Ao iniciar" da criança. Padrão: relançado fora da pilha da chamada.
   */
  readonly reportError?: (error: unknown) => void
}

/** O lado do anfitrião. Pausa, recomeço e descarte do jogo são do runtime (`GAME_3D_LIFECYCLE`). */
export interface Game3dRuntimeHost extends Game3dRuntimeBridge {
  /** Recomeça o jogo pelo próprio runtime; as réplicas voltam pelo aviso `restart`. */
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
  readonly scene: Game3dScene
  readonly root: Object3D
  readonly parts: readonly Object3D[]
  readonly kind: number
  color: string
  hidden: boolean
  owned: boolean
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
/** Ações sem argumento: Enter e E, na ordem dos botões das regras. */
const BUTTON_KEYS: readonly string[] = ['Enter', 'KeyE']
/** Distância e altura da câmera que acompanha o próprio herói, em blocos. */
const FOLLOW_DISTANCE = 7
const FOLLOW_HEIGHT = 4

const clamp = (value: number) => Math.max(-1, Math.min(1, value))
/** Sem `-0` na entrada: o kernel e as comparações tratam o zero como um só. */
const plain = (value: number) => (value === 0 ? 0 : value)

export function createGame3dRuntimeBridge(options: Game3dBridgeOptions): Game3dRuntimeHost {
  const { api, events, descriptor, controls } = options
  if (descriptor.engineId !== 'game-3d' || descriptor.dimension !== '3d')
    throw new PresentationError('ENGINE_MISMATCH', 'A ponte do Jogo 3D só apresenta regras 3D.')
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
  let scene: Game3dScene | null = null
  let layer: Game3dPresentationLayer | null = null
  /** O herói que a câmera de quem hospeda acompanha (por cima do modo de câmera do projeto). */
  let camera: { target: Replica } | null = null
  const replicas = new Map<number, Replica>()
  /**
   * Réplicas pedidas antes da primeira cena do projeto: na prévia Multiplayer, o motor entrega a
   * porta (e a partida confirma o estado inicial) antes de o programa da criança criar a cena.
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
    if (disposed) throw new PresentationError('DETACHED', 'A ponte do Jogo 3D já foi descartada.')
  }

  /** Um assinante que lança erro não impede os outros (o erro vai para `reportError`). */
  function notify<T>(listeners: Iterable<(value: T) => void>, value: T) {
    for (const listener of [...listeners]) {
      try {
        listener(value)
      } catch (error) {
        report(error)
      }
    }
  }

  function emitLifecycle(event: RuntimeLifecycleEvent) {
    notify(lifecycleListeners, event)
  }

  function emitInput(action: string, values: readonly number[]) {
    seq++
    // O tick é carimbado pelo adaptador em `collectInput`; aqui só a ordem local importa.
    const input: PlayerInput = { seq, tick: 0, action, values }
    notify(inputListeners, input)
  }

  function direction(): { x: number; y: number } {
    if (stopped) return { x: 0, y: 0 }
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

  /** Os valores da ação de movimento: x e z no chão e, se as regras pedem, o pulo. */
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

  const codeOf = (event: Game3dKeyboardLike) => (typeof event.code === 'string' ? event.code : '')

  const onKeyDown = (event: Game3dKeyboardLike) => {
    if (disposed || stopped) return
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
    const button = BUTTON_KEYS.indexOf(code)
    if (button >= 0 && event.repeat !== true && controls.buttons[button])
      emitInput(controls.buttons[button], [])
  }
  const onKeyUp = (event: Game3dKeyboardLike) => {
    if (held.delete(codeOf(event))) emitMovement(false)
  }
  const releaseAll = () => {
    held.clear()
    touchHeld.clear()
    emitMovement(false)
  }

  /**
   * Devolve a câmera ao projeto: o runtime volta a pose de antes e o modo de câmera da criança
   * (que nunca mudou) segue valendo. Numa cena já descartada não há o que devolver.
   */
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

  /** Solta todas as réplicas e invalida os handles (os objetos saem com `layer.remove`). */
  function dropAll() {
    if (camera) releaseCamera()
    if (layer?.alive()) for (const replica of replicas.values()) layer.remove(replica.root)
    replicas.clear()
    waiting.clear()
    byEntity.clear()
    generation++
  }

  /**
   * A cena vigente mudou (recomeço, troca pelo projeto ou descarte): as réplicas da anterior
   * morreram com ela (ou saem com a camada dela) e o adaptador recria pelo aviso `restart`.
   */
  function switchTo(next: Game3dScene | null, restarted: boolean) {
    if (next === scene && !restarted) return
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
    // O dropAll devolve a câmera da cena anterior (se ela continua viva, o projeto a reencontra).
    dropAll()
    layer?.dispose()
    scene = next
    if (next) adopted = true
    layer = next ? api.createPresentationLayer(next) : null
    if (previous !== null || restarted) emitLifecycle('restart')
  }

  function onRuntime(event: Game3dLifecycleEvent) {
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
        switchTo(event.scene, false)
        return
      case 'restart':
        switchTo(event.scene, true)
        return
      case 'dispose':
        host.dispose()
        return
    }
  }

  /** A cena desta chamada: a vigente do runtime, com a camada viva. */
  function currentScene(): { scene: Game3dScene; layer: Game3dPresentationLayer } {
    if (scene && api.currentScene() !== scene)
      // O runtime avisa a troca numa microtarefa; até lá, nada é feito na cena que está saindo.
      throw new PresentationError('STALE_HANDLE', 'A cena do jogo acabou de mudar.')
    if (!scene || !layer?.alive())
      throw new PresentationError('DETACHED', 'O projeto ainda não tem uma cena 3D viva.')
    return { scene, layer }
  }

  function partColor(replica: Replica, color: string) {
    if (replica.color === color) return
    replica.color = color
    for (const part of replica.parts) api.setColor(part, color)
  }

  function place(replica: Replica, view: AuthorizedEntityView) {
    checkTransform(view)
    const appearance = options.appearance[replica.kind]!
    const [x, y, z] = view.position
    api.setPosition(replica.root, x, y, z)
    const [qx, qy, qz, qw] = view.rotation
    if (!api.setQuaternion(replica.root, qx, qy, qz, qw))
      throw new PresentationError('STATE_INVALID', 'Rotação da entidade fora do formato.')
    replica.owned = view.presentation.owned === true
    partColor(
      replica,
      replica.owned && appearance.ownColor ? appearance.ownColor : appearance.color,
    )
    const hidden = appearance.hiddenWhen ? view.presentation[appearance.hiddenWhen] === true : false
    if (hidden !== replica.hidden) {
      replica.hidden = hidden
      api.setVisible(replica.root, hidden ? 'hide' : 'show')
    }
    if (camera?.target === replica && !replica.owned) releaseCamera()
    // Um só herói acompanhado por janela: o primeiro que for do jogador.
    else if (followMode === 'follow-own' && appearance.followCamera && replica.owned)
      follow(replica)
  }

  const usesModelOf = (appearance: Game3dReplicaAppearance) =>
    Boolean(appearance.model && options.approvedAsset('model3d', appearance.model))

  function buildParts(
    target: Game3dPresentationLayer,
    root: Object3D,
    shape: Game3dReplicaShape,
    appearance: Game3dReplicaAppearance,
  ): Object3D[] {
    const made: Object3D[] = []
    const attach = (part: Object3D | null) => {
      if (!part || !target.add(root, part))
        throw new PresentationError(
          'PRESENTATION_INVALID',
          'A camada de apresentação da cena chegou ao limite de objetos.',
        )
      made.push(part)
      return part
    }
    if (usesModelOf(appearance) && appearance.model) {
      // O modelo encaixa pela maior medida da forma das regras, centrado nela.
      // Normalize the asset in engine units, then map its size to the authorized collider.
      // Passing the physical size to the didactic asset loader would clamp large models.
      const part = attach(target.createModelFile(appearance.model, 1))
      const side = game3dModelSize(shape)
      if (!api.setScaleXYZ(part, side, side, side))
        throw new PresentationError(
          'PRESENTATION_INVALID',
          'O tamanho autorizado do modelo é inválido.',
        )
      api.setPosition(part, shape.center[0], shape.center[1], shape.center[2])
      return made
    }
    const texture =
      appearance.texture && options.approvedAsset('image', appearance.texture)
        ? appearance.texture
        : null
    for (const piece of shape.parts) {
      const [width, height, depth] = piece.size
      const part = attach(
        piece.primitive === 'box'
          ? target.createBox({ size: 1, color: appearance.color })
          : piece.primitive === 'sphere'
            ? target.createSphere({ radius: 0.5, color: appearance.color })
            : target.createCapsule({ radius: width / 2, height, color: appearance.color }),
      )
      api.setPosition(part, piece.offset[0], piece.offset[1], piece.offset[2])
      const [qx, qy, qz, qw] = piece.rotation
      api.setQuaternion(part, qx, qy, qz, qw)
      // A cápsula já nasce na medida (esticar deformaria as pontas).
      if (piece.primitive !== 'capsule') api.setScaleXYZ(part, width, height, depth)
      // Textura do cache do documento: várias peças usam a mesma e nenhuma remoção a descarta.
      if (texture) api.setTexture(part, texture, 1)
    }
    return made
  }

  function resolve(handle: LocalEntityHandle): Replica {
    alive()
    currentScene()
    if (handle.engineId !== 'game-3d')
      throw new PresentationError('ENGINE_MISMATCH', 'Handle de outro motor.')
    if (handle.generation !== generation)
      throw new PresentationError('STALE_HANDLE', 'Handle de uma execução anterior do jogo.')
    const replica = replicas.get(handle.localId)
    if (!replica || replica.handle !== handle)
      throw new PresentationError('UNKNOWN_HANDLE', 'Réplica inexistente.')
    return replica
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
    if (
      !view.position.every(Number.isFinite) ||
      !view.rotation.every(Number.isFinite) ||
      !(Math.hypot(...view.rotation) > 1e-9)
    )
      throw new PresentationError('STATE_INVALID', 'Transformação da entidade fora do formato.')
  }

  /** Os objetos de uma réplica na camada da cena, já na pose da vista. */
  function materialize(
    target: Game3dScene,
    presentation: Game3dPresentationLayer,
    entry: WaitingReplica,
  ): Replica {
    const { kind, appearance, shape } = definitionOf(entry.view)
    const root = presentation.createModel()
    if (!root)
      throw new PresentationError(
        'PRESENTATION_INVALID',
        'A camada de apresentação da cena chegou ao limite de objetos.',
      )
    let parts: Object3D[]
    try {
      parts = buildParts(presentation, root, shape, appearance)
    } catch (error) {
      presentation.remove(root)
      throw error
    }
    const replica: Replica = {
      handle: entry.handle,
      entityId: entry.entityId,
      scene: target,
      root,
      parts,
      kind,
      // Vazio: o primeiro `place` pinta todas as peças, inclusive o cubo de reserva do modelo
      // (que nasce cinza) e o GLB quando chegar (o motor lembra a cor pedida).
      color: '',
      hidden: false,
      owned: false,
    }
    try {
      place(replica, entry.view)
    } catch (error) {
      if (camera?.target === replica) releaseCamera()
      presentation.remove(root)
      throw error
    }
    return replica
  }

  /** A réplica que espera a primeira cena, pelo handle; `null` se o handle não é de uma delas. */
  function waitingOf(handle: LocalEntityHandle): WaitingReplica | null {
    if (adopted || handle.engineId !== 'game-3d' || handle.generation !== generation) return null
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
    if (disposed || (pressed && stopped)) return
    if (control === 'jump') {
      if (pressed) emitMovement(true)
      return
    }
    if (control === 'button') {
      const action = controls.buttons[index]
      if (pressed && index < BUTTON_KEYS.length && action) emitInput(action, [])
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
      buttons: engineTouchButtons(Math.min(controls.buttons.length, BUTTON_KEYS.length)),
    },
    onTouch,
  )
  const stopRuntime = api.onLifecycle(onRuntime)
  // Uma cena que já existe é adotada sem aviso: não havia réplica nenhuma.
  scene = api.currentScene()
  layer = scene ? api.createPresentationLayer(scene) : null
  adopted = scene !== null

  const host: Game3dRuntimeHost = {
    engineId: 'game-3d',
    findBoundEntity(entityId) {
      alive()
      const localId = byEntity.get(entityId)
      // Antes da primeira cena, valem as réplicas que esperam por ela.
      if (!adopted) return localId === undefined ? null : (waiting.get(localId)?.handle ?? null)
      // Consulta sem efeito: numa cena que mudou, nenhuma réplica vale.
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
          engineId: 'game-3d',
          localId: nextLocalId++,
          generation,
        })
        waiting.set(handle.localId, { handle, entityId: view.entityId, view })
        byEntity.set(view.entityId, handle.localId)
        return handle
      }
      const { scene: target, layer: presentation } = currentScene()
      const handle: LocalEntityHandle = Object.freeze({
        engineId: 'game-3d',
        localId: nextLocalId++,
        generation,
      })
      const replica = materialize(target, presentation, { handle, entityId: view.entityId, view })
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
      place(replica, view)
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
      if (scene !== null) currentScene()
      let text: string | null = null
      switch (effect.kind) {
        case 'score':
          text = `Pontos: ${typeof effect.value === 'number' ? effect.value : 0}`
          break
        case 'objective':
          text = `Moedas: ${typeof effect.value === 'number' ? effect.value : 0}`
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
        case 'teleport': {
          // Respawn do próprio herói: um tremor de câmera local por efeito recebido.
          const localId = effect.entityId === null ? undefined : byEntity.get(effect.entityId)
          const replica = localId === undefined ? undefined : replicas.get(localId)
          if (replica?.owned) api.cameraShake(0.3, 0.3)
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
      if (errors.length) throw new AggregateError(errors, 'Falha ao descartar a ponte do Jogo 3D.')
    },
  }
  return host
}
