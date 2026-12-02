/**
 * Ponte de apresentação do Jogo 3D (MP-36).
 *
 * Dirige um runtime REAL do Jogo 3D (`window.SZGame3D`) só pela API pública e pelos `Object3D`
 * que ela devolve; não altera o texto do runtime nem roda física: o kernel decide e a ponte
 * mostra. Cada réplica é um modelo do motor (`createModel`) com as peças da forma das regras.
 *
 * Fronteiras do runtime que esta ponte respeita:
 * - o runtime não tem acessor público da cena atual: o anfitrião entrega `world()`;
 * - `restart` descarta TODAS as cenas e roda a fábrica do projeto de novo, numa cena nova: nada do
 *   que a ponte criou sobrevive. O anfitrião passa a fábrica por `host.projectFactory(fn)`; ao fim
 *   de cada execução a ponte adota a cena nova, invalida os handles e avisa `restart` (o mesmo vale
 *   para o "recomeçar" pedido pelo próprio projeto). Sem o embrulho, a troca de cena é percebida na
 *   chamada seguinte;
 * - os recursos são do runtime: geometria primitiva compartilhada com contagem de usos, material
 *   próprio por peça, textura e GLB em cache do documento. Remover uma réplica é `remove(world,
 *   obj)`, que só descarta o que era dela; a ponte não descarta recurso por conta própria;
 * - quaternion e escala por eixo não têm bloco: a ponte escreve no `Object3D` que o motor devolveu;
 * - não há pausa pública: `stop()` solta as teclas da partida e avisa o adaptador;
 * - o modelo GLB é só aparência: o tamanho vem dos colliders das regras e, enquanto o arquivo não
 *   chega (ou se falhar), aparece o cubo de reserva do próprio motor, do mesmo tamanho.
 */
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import type { Object3D } from 'three'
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
import { type Game3dReplicaShape, game3dModelSize, game3dReplicaShapes } from './game3dPresentation'

/** Uma cena do motor (o `world` de `createScene`); a ponte só a repassa à API. */
export interface Game3dWorld {
  readonly scene: object
}

/** O recorte da API pública do runtime que a ponte usa. */
export interface Game3dBridgeApi {
  createModel(world: Game3dWorld): Object3D | null
  addToModel(model: Object3D, part: Object3D): void
  createBox(world: Game3dWorld, options: { size: number; color: string }): Object3D | null
  createSphere(world: Game3dWorld, options: { radius: number; color: string }): Object3D | null
  createCylinder(
    world: Game3dWorld,
    options: { radius: number; height: number; color: string },
  ): Object3D | null
  createModelFile(world: Game3dWorld, name: string, size: number): Object3D | null
  setPosition(object: Object3D, x: number, y: number, z: number): void
  setColor(object: Object3D, color: string): void
  setVisible(object: Object3D, mode: 'show' | 'hide'): void
  setTexture(object: Object3D, name: string, repeat: number): void
  remove(world: Game3dWorld, object: Object3D): void
  cameraMode(world: Game3dWorld, mode: string, object: Object3D): void
  cameraDistance(world: Game3dWorld, distance: number, height: number): void
  animate(world: Game3dWorld, callback: (dt: number) => void): void
  hudText(corner: string, value: string): void
  cameraShake(strength: number, seconds: number): void
  restart(): void
}

export interface Game3dKeyboardLike {
  readonly code?: unknown
  readonly repeat?: unknown
}
export interface Game3dEventTarget {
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
  readonly api: Game3dBridgeApi
  /** A janela deste jogador: teclado, perda de foco e visibilidade. */
  readonly events: Game3dEventTarget
  /** A cena atual do projeto, entregue pelo anfitrião (`null` antes de a fábrica rodar). */
  readonly world: () => Game3dWorld | null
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
}

/** O lado do anfitrião: a prévia passa a fábrica do projeto, para, reinicia ou descarta. */
export interface Game3dRuntimeHost extends Game3dRuntimeBridge {
  /** Embrulha a fábrica do projeto (`runProject`): ao fim de cada execução a ponte adota a cena. */
  projectFactory(factory: () => void): () => void
  /** A prévia pede o recomeço: o runtime recomeça fora do quadro e a ponte avisa `restart`. */
  restart(): void
  /** A execução parou (pausa da prévia): solta as teclas e avisa `stop`. */
  stop(): void
  /** Volta a aceitar teclas depois de `stop`. */
  resume(): void
  /** Remove todas as réplicas e invalida os handles (troca de sala ou de adaptador). */
  clear(): void
  /** Descarte final: réplicas, listeners e assinaturas. Idempotente. */
  dispose(): void
}

interface Replica {
  readonly handle: LocalEntityHandle
  readonly entityId: number
  readonly world: Game3dWorld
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
const HUD_CORNER = 'top-left'

const clamp = (value: number) => Math.max(-1, Math.min(1, value))
/** Sem `-0` na entrada: o kernel e as comparações tratam o zero como um só. */
const plain = (value: number) => (value === 0 ? 0 : value)

export function createGame3dRuntimeBridge(options: Game3dBridgeOptions): Game3dRuntimeHost {
  const { api, events, descriptor, controls } = options
  if (descriptor.engineId !== 'game-3d' || descriptor.dimension !== '3d')
    throw new PresentationError('ENGINE_MISMATCH', 'A ponte do Jogo 3D só apresenta regras 3D.')
  const shapes = game3dReplicaShapes(options.rules)
  const followMode = options.camera ?? 'follow-own'
  let generation = 1
  let nextLocalId = 1
  let disposed = false
  let stopped = false
  let world: Game3dWorld | null = null
  let cameraTarget: Replica | null = null
  let hud = ''
  const replicas = new Map<number, Replica>()
  const byEntity = new Map<number, number>()
  const inputListeners = new Set<(input: PlayerInput) => void>()
  const lifecycleListeners = new Set<(event: RuntimeLifecycleEvent) => void>()
  const held = new Set<string>()
  let seq = 0
  let lastDirection = '0,0'

  const alive = () => {
    if (disposed) throw new PresentationError('DETACHED', 'A ponte do Jogo 3D já foi descartada.')
  }

  function emitLifecycle(event: RuntimeLifecycleEvent) {
    for (const listener of [...lifecycleListeners]) listener(event)
  }

  function emitInput(action: string, values: readonly number[]) {
    seq++
    // O tick é carimbado pelo adaptador em `collectInput`; aqui só a ordem local importa.
    const input: PlayerInput = { seq, tick: 0, action, values }
    for (const listener of [...inputListeners]) listener(input)
  }

  function direction(): { x: number; y: number } {
    if (stopped) return { x: 0, y: 0 }
    let x = 0
    let y = 0
    for (const code of held) {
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
    emitMovement(false)
  }

  /** Remove uma réplica pela API do motor; numa cena já descartada não sobra o que liberar. */
  function removeFromWorld(replica: Replica) {
    if (cameraTarget === replica) cameraTarget = null
    api.remove(replica.world, replica.root)
  }

  function dropAll() {
    for (const replica of replicas.values()) removeFromWorld(replica)
    replicas.clear()
    byEntity.clear()
    cameraTarget = null
    generation++
  }

  /** Uma cena nova do projeto: as réplicas da anterior morrem e o adaptador recria. */
  function adopt(next: Game3dWorld) {
    const previous = world
    world = next
    // Sem laço de animação a cena não redesenha; o callback vazio é descartado com a cena.
    api.animate(next, () => {})
    if (hud) api.hudText(HUD_CORNER, hud)
    if (previous === null) return
    dropAll()
    emitLifecycle('restart')
  }

  function currentWorld(): Game3dWorld {
    const next = options.world()
    if (!next) throw new PresentationError('DETACHED', 'O projeto ainda não criou a cena 3D.')
    if (next !== world) adopt(next)
    return next
  }

  function partColor(replica: Replica, color: string) {
    if (replica.color === color) return
    replica.color = color
    for (const part of replica.parts) api.setColor(part, color)
  }

  function place(replica: Replica, view: AuthorizedEntityView) {
    const appearance = options.appearance[replica.kind]!
    const [x, y, z] = view.position
    api.setPosition(replica.root, x, y, z)
    const [qx, qy, qz, qw] = view.rotation
    replica.root.quaternion.set(qx, qy, qz, qw)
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
    if (
      followMode === 'follow-own' &&
      appearance.followCamera &&
      replica.owned &&
      cameraTarget !== replica
    ) {
      cameraTarget = replica
      api.cameraDistance(replica.world, FOLLOW_DISTANCE, FOLLOW_HEIGHT)
      api.cameraMode(replica.world, 'longe', replica.root)
    }
  }

  function buildParts(
    scene: Game3dWorld,
    root: Object3D,
    shape: Game3dReplicaShape,
    appearance: Game3dReplicaAppearance,
  ): Object3D[] {
    const made: Object3D[] = []
    const attach = (part: Object3D | null) => {
      if (!part)
        throw new PresentationError(
          'PRESENTATION_INVALID',
          'A cena 3D chegou ao limite de objetos.',
        )
      api.addToModel(root, part)
      made.push(part)
      return part
    }
    if (appearance.model && options.approvedAsset('model3d', appearance.model)) {
      // O modelo encaixa pela maior medida da forma das regras, centrado nela.
      const part = attach(api.createModelFile(scene, appearance.model, game3dModelSize(shape)))
      part.position.set(shape.center[0], shape.center[1], shape.center[2])
      return made
    }
    const texture =
      appearance.texture && options.approvedAsset('image', appearance.texture)
        ? appearance.texture
        : null
    for (const piece of shape.parts) {
      const part = attach(
        piece.primitive === 'box'
          ? api.createBox(scene, { size: 1, color: appearance.color })
          : piece.primitive === 'sphere'
            ? api.createSphere(scene, { radius: 0.5, color: appearance.color })
            : api.createCylinder(scene, { radius: 0.5, height: 1, color: appearance.color }),
      )
      part.position.set(piece.offset[0], piece.offset[1], piece.offset[2])
      part.quaternion.set(
        piece.rotation[0],
        piece.rotation[1],
        piece.rotation[2],
        piece.rotation[3],
      )
      part.scale.set(piece.scale[0], piece.scale[1], piece.scale[2])
      // Textura do cache do documento: várias peças usam a mesma e nenhuma remoção a descarta.
      if (texture) api.setTexture(part, texture, 1)
    }
    return made
  }

  function resolve(handle: LocalEntityHandle): Replica {
    alive()
    currentWorld()
    if (handle.engineId !== 'game-3d')
      throw new PresentationError('ENGINE_MISMATCH', 'Handle de outro motor.')
    if (handle.generation !== generation)
      throw new PresentationError('STALE_HANDLE', 'Handle de uma execução anterior do jogo.')
    const replica = replicas.get(handle.localId)
    if (!replica || replica.handle !== handle)
      throw new PresentationError('UNKNOWN_HANDLE', 'Réplica inexistente.')
    return replica
  }

  events.addEventListener('keydown', onKeyDown)
  events.addEventListener('keyup', onKeyUp)
  events.addEventListener('blur', releaseAll)
  events.addEventListener('visibilitychange', releaseAll)

  const host: Game3dRuntimeHost = {
    engineId: 'game-3d',
    findBoundEntity(entityId) {
      alive()
      currentWorld()
      const localId = byEntity.get(entityId)
      return localId === undefined ? null : (replicas.get(localId)?.handle ?? null)
    },
    createReplica(view) {
      alive()
      const scene = currentWorld()
      const presentation = validatePresentation(view.presentation)
      if (byEntity.has(view.entityId))
        throw new PresentationError(
          'ENTITY_ALREADY_BOUND',
          `A entidade ${view.entityId} já tem réplica.`,
        )
      const kind = typeof presentation.kind === 'number' ? presentation.kind : -1
      const appearance = options.appearance[kind]
      const shape = shapes[kind]
      if (!appearance || !shape)
        throw new PresentationError('PRESENTATION_INVALID', 'Definição sem aparência aprovada.')
      const root = api.createModel(scene)
      if (!root)
        throw new PresentationError(
          'PRESENTATION_INVALID',
          'A cena 3D chegou ao limite de modelos.',
        )
      let parts: Object3D[]
      try {
        parts = buildParts(scene, root, shape, appearance)
      } catch (error) {
        api.remove(scene, root)
        throw error
      }
      const handle: LocalEntityHandle = Object.freeze({
        engineId: 'game-3d',
        localId: nextLocalId++,
        generation,
      })
      const replica: Replica = {
        handle,
        entityId: view.entityId,
        world: scene,
        root,
        parts,
        kind,
        color: appearance.color,
        hidden: false,
        owned: false,
      }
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
      replicas.delete(handle.localId)
      byEntity.delete(replica.entityId)
      removeFromWorld(replica)
    },
    presentEffect(effect: ConfirmedEffect) {
      alive()
      currentWorld()
      switch (effect.kind) {
        case 'score':
          hud = `Pontos: ${typeof effect.value === 'number' ? effect.value : 0}`
          break
        case 'objective':
          hud = `Moedas: ${typeof effect.value === 'number' ? effect.value : 0}`
          break
        case 'turn':
          if (
            effect.value &&
            typeof effect.value === 'object' &&
            effect.value.kind === 'player-ref'
          )
            hud = `Vez do Jogador ${effect.value.slot}`
          break
        case 'result':
          hud = 'Fim da partida'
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
      api.hudText(HUD_CORNER, hud)
    },
    subscribeInput(listener) {
      alive()
      inputListeners.add(listener)
      // Um adaptador novo (recomeço da sala) recebe a direção que já está segurada.
      const values = movement(false)
      const { x, y } = direction()
      if (controls.movement && values && (x !== 0 || y !== 0)) {
        seq++
        listener({ seq, tick: 0, action: controls.movement.action, values })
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
    projectFactory(factory) {
      return () => {
        try {
          factory()
        } finally {
          // A fábrica roda no começo e a cada recomeço (da prévia ou do próprio projeto), numa
          // cena nova; um erro da criança não pode deixar a ponte presa à cena descartada.
          const next = disposed ? null : options.world()
          if (next && next !== world) adopt(next)
        }
      }
    },
    restart() {
      alive()
      // O runtime recomeça fora do quadro; a fábrica embrulhada avisa quando a cena nova existe.
      api.restart()
    },
    stop() {
      if (disposed || stopped) return
      releaseAll()
      stopped = true
      emitLifecycle('stop')
    },
    resume() {
      if (disposed) return
      stopped = false
    },
    clear() {
      alive()
      dropAll()
      hud = ''
    },
    dispose() {
      if (disposed) return
      emitLifecycle('dispose')
      disposed = true
      for (const replica of replicas.values()) removeFromWorld(replica)
      replicas.clear()
      byEntity.clear()
      generation++
      cameraTarget = null
      events.removeEventListener('keydown', onKeyDown)
      events.removeEventListener('keyup', onKeyUp)
      events.removeEventListener('blur', releaseAll)
      events.removeEventListener('visibilitychange', releaseAll)
      inputListeners.clear()
      lifecycleListeners.clear()
      held.clear()
    },
  }
  return host
}
