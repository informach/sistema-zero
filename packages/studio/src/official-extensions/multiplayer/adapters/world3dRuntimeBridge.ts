/**
 * Ponte de apresentação do Mundo 3D (MP-38).
 *
 * Dirige um runtime REAL do Mundo 3D (`window.SZWorld3D`) só pelas APIs oficiais de quem hospeda o
 * mundo (`world-3d/runtimeContract.ts`). Não roda física: o kernel decide e a ponte mostra.
 *
 * - MUNDO PUBLICADO: a ponte recebe o mapa publicado da sala (`multiplayerMap.ts`) e recusa regras
 *   de outra revisão (o hash do terreno nas regras é outro) e um mundo aberto diferente do
 *   publicado (a foto do motor não bate com o mapa). As definições do mapa (terreno e obstáculos)
 *   ganham handle, mas nenhum objeto: o visual delas já é o mundo da criança.
 * - JOGADOR DA CRIANÇA: suspenso enquanto a ponte vive (`suspendLocalPlayer`): a pessoa, o carro e
 *   o barco dela não andam nem aparecem; quem anda é a réplica, pela pose do kernel, aplicada na
 *   hora em que o estado chega (`layer.setPose`, nunca corrigida no fim do quadro).
 * - RÉPLICAS numa camada de apresentação fora do mundo da criança: o avatar usa o visual da pessoa
 *   da criança na altura da cápsula das regras; as outras definições usam as primitivas da forma
 *   das regras. Um modelo atrasado muda só a aparência, nunca o tamanho nem a colisão.
 * - HANDLES por réplica: `localId` nunca reusado e `generation` da ponte (troca na troca de cena,
 *   na limpeza e no descarte). Uma entidade recriada (geração nova do kernel) ganha handle novo.
 * - ESTADO PESSOAL, fora do estado comum e nunca enviado ao kernel: o modo da câmera (C), a
 *   réplica escolhida (Tab, um anel só nesta tela) e a ferramenta (1, 2, 3…; o E usa a ação da
 *   ferramenta escolhida).
 * - EFEITOS confirmados (a deduplicação por `effectId` é do adaptador): placar, objetivo
 *   compartilhado, vez e fim vão para a camada de texto do anfitrião; `teleport` (volta ao começo)
 *   solta partículas e treme a câmera do próprio jogador; `reaction` mostra o texto aprovado; um
 *   campo de vida que DESCE (`appearance.hit`) solta partículas na réplica atingida.
 * - CICLO DE VIDA pelo runtime (`onLifecycle`): a pausa de quem hospeda solta as teclas e vira
 *   `stop`; o reinício leve da criança não mexe na partida compartilhada; o descarte geral descarta
 *   a ponte.
 */
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import type { Object3D } from 'three'
import type { World3dPublishedMap } from '../../world-3d/multiplayerMap'
import { isWorld3dMapDefinition, world3dMapHashOf } from '../../world-3d/multiplayerMapIds'
import type {
  World3dHostApi,
  World3dHostCameraMode,
  World3dLifecycleEvent,
  World3dPresentationLayer,
  World3dScene,
} from '../../world-3d/runtimeContract'
import {
  type AdapterPresentationDescriptor,
  type AuthorizedEntityView,
  type ConfirmedEffect,
  type LocalEntityHandle,
  PresentationError,
  type RuntimeLifecycleEvent,
  type Unsubscribe,
  validatePresentation,
  type World3dRuntimeBridge,
} from '../adapter-runtime-contract'
import { movementValues, type SimulatorControls } from '../simulator/rulesControls'
import {
  ENGINE_TOUCH_MOVE_CODES,
  type EngineTouchEvent,
  type EngineTouchSource,
  engineTouchButtons,
} from './engineTouchInput'
import type { Game3dReplicaShape } from './game3dPresentation'
import { world3dReplicaShapes } from './world3dPresentation'

export interface World3dKeyboardLike {
  readonly code?: unknown
  readonly repeat?: unknown
  preventDefault?(): void
}
/** Teclado, perda de foco e visibilidade; o toque chega pela superfície de quem hospeda. */
export interface World3dEventTarget extends EngineTouchSource {
  addEventListener(type: string, listener: (event: World3dKeyboardLike) => void): void
  removeEventListener(type: string, listener: (event: World3dKeyboardLike) => void): void
}

/** Aparência aprovada de uma definição das regras (vem do projeto, nunca do jogador). */
export interface World3dReplicaAppearance {
  /** Mostra o avatar com o visual da pessoa da criança (na altura da forma das regras). */
  readonly avatar?: boolean
  /** Cor das primitivas e da roupa do boneco. */
  readonly color: string
  /** Cor do próprio jogador, para ele se reconhecer. */
  readonly ownColor?: string
  /**
   * Um anel no chão na cor do dono: o modelo do Molda fica com as cores dele, então é o anel que
   * diz qual avatar é o seu.
   */
  readonly marker?: boolean
  /** Campo de apresentação que, verdadeiro, esconde a réplica. */
  readonly hiddenWhen?: string
  /** Campo de escolha das regras que dá o estado do avatar: `states[valor]`. */
  readonly state?: { readonly field: string; readonly states: readonly string[] }
  /** Campo numérico (a vida): quando DESCE, partículas na réplica (acerto confirmado). */
  readonly hit?: string
  /** A câmera local segue a réplica desta definição que for do jogador desta janela. */
  readonly followCamera?: boolean
}

/** Uma ferramenta pessoal: o rótulo e a ação de entrada (sem argumento) que o E manda. */
export interface World3dTool {
  readonly label: string
  readonly action: string
}

/** O estado pessoal desta tela: nunca vai para o kernel. */
export interface World3dPersonalState {
  readonly camera: World3dHostCameraMode
  /** A entidade escolhida (o anel local), ou `null`. */
  readonly selected: number | null
  readonly tool: number
  readonly toolLabel: string | null
}

export interface World3dBridgeOptions {
  /** As APIs oficiais do runtime (`window.SZWorld3D` da janela deste jogador). */
  readonly api: World3dHostApi
  /** A janela deste jogador: teclado, perda de foco e visibilidade. */
  readonly events: World3dEventTarget
  /** As regras da sala (com o mapa publicado): as formas das réplicas saem dos colliders. */
  readonly rules: unknown
  /** O mapa publicado desta sala (`withWorld3dMap`). */
  readonly map: World3dPublishedMap
  /** Indexada pela chave `kind` do catálogo (ordem das definições das regras). */
  readonly appearance: readonly World3dReplicaAppearance[]
  readonly descriptor: AdapterPresentationDescriptor
  readonly controls: SimulatorControls
  /** Ferramentas pessoais (1, 2, 3…); o E manda a ação da escolhida. */
  readonly tools?: readonly World3dTool[]
  /** Texto aprovado de cada reação das regras (`reaction` → `choiceId`). */
  readonly reactions?: readonly string[]
  /** `follow-own` (padrão): a câmera acompanha o próprio avatar; `project`: fica com o mundo. */
  readonly camera?: 'follow-own' | 'project'
  /** A camada de texto do Multiplayer do anfitrião (placar, vez, fim); `''` apaga. */
  readonly hud: (text: string) => void
  /** O estado pessoal mudou (para a tela mostrar a ferramenta e a câmera). */
  readonly onPersonal?: (state: World3dPersonalState) => void
  /** Erro de um assinante da ponte (o adaptador); padrão: relançado fora da pilha da chamada. */
  readonly reportError?: (error: unknown) => void
}

/** O lado do anfitrião. Pausa, recomeço e descarte do mundo são do runtime. */
export interface World3dRuntimeHost extends World3dRuntimeBridge {
  /**
   * Partida nova pedida por quem hospeda: as réplicas saem e voltam pela conciliação (aviso
   * `restart`). O mundo da criança não recomeça: o recomeço do Mundo 3D é o leve, dela.
   */
  restart(): void
  /** Solta as teclas e para a entrada da partida (o mundo continua desenhando). */
  stop(): void
  /** A entrada volta a valer. */
  resume(): void
  /** Remove todas as réplicas e invalida os handles (troca de sala ou de adaptador). */
  clear(): void
  /** O estado pessoal desta tela (câmera, escolha, ferramenta). */
  personal(): World3dPersonalState
  /** Descarte final: réplicas, câmera, jogador da criança, placar e assinaturas. Idempotente. */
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
  readonly scene: World3dScene
  /** `null` nas definições do mapa (o visual já é o mundo). */
  readonly root: Object3D | null
  readonly tinted: readonly Object3D[]
  readonly avatar: Object3D | null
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
/** As ações sem argumento que não são ferramenta, na ordem das regras: Enter, F, Q, R. */
export const WORLD_3D_BUTTON_KEYS: readonly string[] = ['Enter', 'KeyF', 'KeyQ', 'KeyR']
export const WORLD_3D_TOOL_KEY = 'KeyE'
export const WORLD_3D_CAMERA_KEY = 'KeyC'
export const WORLD_3D_SELECT_KEY = 'Tab'
const CAMERA_MODES: readonly World3dHostCameraMode[] = ['seguir', 'topo', 'cinema']

const clamp = (value: number) => Math.max(-1, Math.min(1, value))
/** Sem `-0` na entrada: o kernel e as comparações tratam o zero como um só. */
const plain = (value: number) => (value === 0 ? 0 : value)
// Initial snapshots keep source scalars; after the first step Rapier exports their f32 values.
const sameMapScalar = (value: number, initial: number) =>
  value === initial || value === Math.fround(initial)

export function createWorld3dRuntimeBridge(options: World3dBridgeOptions): World3dRuntimeHost {
  const { api, events, descriptor, controls, map } = options
  if (descriptor.engineId !== 'world-3d' || descriptor.dimension !== '3d')
    throw new PresentationError('ENGINE_MISMATCH', 'A ponte do Mundo 3D só apresenta este motor.')
  const ruleMap = world3dMapHashOf(options.rules)
  if (ruleMap === null)
    throw new PresentationError('STATE_INVALID', 'As regras da sala não têm o mapa do mundo.')
  if (map.engineId !== 'world-3d' || map.terrainHash.slice(0, ruleMap.length) !== ruleMap)
    throw new PresentationError(
      'STATE_INVALID',
      'O mapa publicado é de outra revisão do mundo (a sala é de uma revisão antiga).',
    )
  const { shapes, ruleDefinitions } = world3dReplicaShapes(options.rules)
  const tools = options.tools ?? []
  const toolActions = new Set(tools.map((tool) => tool.action))
  const buttons = controls.buttons.filter((action) => !toolActions.has(action))
  /** No toque, o botão de usar a ferramenta vem primeiro quando as regras têm ferramenta. */
  const touchTool = tools.some((tool) => controls.buttons.includes(tool.action)) ? 1 : 0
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
  /** A pausa do mundo pelo runtime e a parada pela partida: a entrada para com qualquer uma. */
  let runtimePaused = api.isPaused()
  let matchStopped = false
  let stopped = runtimePaused
  let scene: World3dScene | null = null
  let layer: World3dPresentationLayer | null = null
  let camera: { target: Replica } | null = null
  let worldChecked: 'pending' | 'same' | 'different' = 'pending'
  const personal = {
    camera: 'seguir' as World3dHostCameraMode,
    selected: null as number | null,
    tool: 0,
  }
  const replicas = new Map<number, Replica>()
  /**
   * Réplicas pedidas antes do mundo ficar pronto: na prévia Multiplayer, o motor entrega a porta
   * (e a partida confirma o estado inicial) antes de o programa da criança montar o mundo e
   * chamar o `start`. Elas nascem na primeira cena com os mesmos handles, sem aviso `restart`.
   */
  const waiting = new Map<number, WaitingReplica>()
  /** Já houve uma cena: depois dela, sem cena, a ponte recusa como antes. */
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
    if (disposed) throw new PresentationError('DETACHED', 'A ponte do Mundo 3D já foi descartada.')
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

  function snapshot(): World3dPersonalState {
    const tool = tools[personal.tool]
    return Object.freeze({
      camera: personal.camera,
      selected: personal.selected,
      tool: personal.tool,
      toolLabel: tool ? tool.label : null,
    })
  }
  function personalChanged() {
    if (!options.onPersonal) return
    try {
      options.onPersonal(snapshot())
    } catch (error) {
      report(error)
    }
  }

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

  const codeOf = (event: World3dKeyboardLike) => (typeof event.code === 'string' ? event.code : '')

  function cycleCamera() {
    const next = CAMERA_MODES[(CAMERA_MODES.indexOf(personal.camera) + 1) % CAMERA_MODES.length]
    personal.camera = next ?? 'seguir'
    if (camera)
      api.hostFollowCamera(camera.target.scene, camera.target.root!, { mode: personal.camera })
    personalChanged()
  }

  function select(entityId: number | null) {
    const previous = replicaOf(personal.selected)
    if (previous?.root && layer?.alive()) layer.setSelected(previous.root, false)
    personal.selected = null
    const next = replicaOf(entityId)
    if (next?.root && layer?.alive() && layer.setSelected(next.root, true))
      personal.selected = entityId
    personalChanged()
  }

  /** A próxima réplica visível (pela ordem das entidades), dando a volta. */
  function cycleSelection() {
    const visible = [...replicas.values()]
      .filter((replica) => replica.root && !replica.hidden)
      .map((replica) => replica.entityId)
      .sort((a, b) => a - b)
    if (!visible.length) return select(null)
    const current = personal.selected === null ? -1 : visible.indexOf(personal.selected)
    select(visible[(current + 1) % visible.length] ?? null)
  }

  const onKeyDown = (event: World3dKeyboardLike) => {
    if (disposed) return
    const code = codeOf(event)
    // Tab escolhe uma réplica (não tira o foco do mundo); andar e pular não rolam a página.
    if (code === WORLD_3D_SELECT_KEY || code in MOVE_KEYS || JUMP_KEYS.has(code))
      event.preventDefault?.()
    if (paused()) return
    if (code in MOVE_KEYS) {
      held.add(code)
      emitMovement(false)
      return
    }
    if (JUMP_KEYS.has(code)) {
      if (event.repeat !== true) emitMovement(true)
      return
    }
    if (event.repeat === true) return
    // Estado pessoal: só desta tela, nunca vira entrada do kernel.
    if (code === WORLD_3D_CAMERA_KEY) return cycleCamera()
    if (code === WORLD_3D_SELECT_KEY) return cycleSelection()
    const digit = /^Digit([1-9])$/.exec(code)
    if (digit) {
      const index = Number(digit[1]) - 1
      if (index < tools.length && index !== personal.tool) {
        personal.tool = index
        personalChanged()
      }
      return
    }
    if (code === WORLD_3D_TOOL_KEY) {
      const tool = tools[personal.tool]
      if (tool && controls.buttons.includes(tool.action)) emitInput(tool.action, [])
      return
    }
    const button = WORLD_3D_BUTTON_KEYS.indexOf(code)
    if (button >= 0 && buttons[button]) emitInput(buttons[button], [])
  }
  const onKeyUp = (event: World3dKeyboardLike) => {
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
    if (camera || !replica.root) return
    camera = { target: replica }
    api.hostFollowCamera(replica.scene, replica.root, { mode: personal.camera })
  }

  /** Solta todas as réplicas e invalida os handles. */
  function dropAll() {
    if (camera) releaseCamera()
    if (personal.selected !== null) {
      personal.selected = null
      personalChanged()
    }
    if (layer?.alive())
      for (const replica of replicas.values()) if (replica.root) layer.remove(replica.root)
    replicas.clear()
    waiting.clear()
    byEntity.clear()
    generation++
  }

  /** A cena vigente mudou: a anterior devolve o jogador da criança; a nova o suspende. */
  function switchTo(next: World3dScene | null) {
    if (next === scene) return
    if (!adopted && next !== null) {
      // O mundo ficou pronto pela primeira vez: as réplicas que esperavam nascem nele, com os
      // mesmos handles. Uma recusa (o mundo não é o publicado) chega ao adaptador pelo relato.
      adopted = true
      scene = next
      worldChecked = 'pending'
      layer = api.createPresentationLayer(next)
      api.suspendLocalPlayer(next)
      const pending = [...waiting.values()]
      waiting.clear()
      let presentation: World3dPresentationLayer
      try {
        // A foto do mundo é conferida uma vez: um mundo diferente do publicado é recusado uma vez.
        presentation = currentScene().layer
      } catch (error) {
        for (const entry of pending) byEntity.delete(entry.entityId)
        report(error)
        return
      }
      for (const entry of pending) {
        try {
          replicas.set(entry.handle.localId, materialize(next, presentation, entry))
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
    if (previous) api.restoreLocalPlayer(previous)
    scene = next
    if (next) adopted = true
    worldChecked = 'pending'
    layer = next ? api.createPresentationLayer(next) : null
    if (next) api.suspendLocalPlayer(next)
    // A primeira cena (o mundo ficou pronto) não tinha réplica nenhuma: não é um recomeço.
    if (previous !== null) emitLifecycle('restart')
  }

  function onRuntime(event: World3dLifecycleEvent) {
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
        // A cena é sempre a vigente: um aviso de uma cena que já saiu não a traz de volta.
        switchTo(api.currentScene())
        return
      case 'restart':
        // Reinício leve da criança: o mundo e a partida compartilhada ficam como estão.
        return
      case 'dispose':
        host.dispose()
        return
    }
  }

  /** O mundo aberto é o publicado? A foto do motor tem de bater com o mapa da sala. */
  function checkWorld() {
    if (worldChecked !== 'pending') return
    const result = api.exportCollisionMap()
    // Modelos ainda chegando: a foto sai depois (a colisão já é do kernel, não espera).
    if (!result.ok) return
    const photo = result.map
    const field = map.assets[0]
    // O chão em placas (lote D) leva as 65 x 65 amostras da foto para esta conferência; o chão de
    // uma placa só confere contra a própria placa (linhas ao longo de x).
    const check = map.terrainCheck
    let same =
      (check !== undefined || field?.kind === 'heightfield') &&
      photo.worldSize === map.worldSize &&
      photo.bounds.minX === map.bounds.minX &&
      photo.bounds.maxX === map.bounds.maxX &&
      photo.bounds.minZ === map.bounds.minZ &&
      photo.bounds.maxZ === map.bounds.maxZ &&
      (check
        ? check.rows === photo.terrain.rows && check.columns === photo.terrain.columns
        : field?.kind === 'heightfield' &&
          field.rows === photo.terrain.columns &&
          field.columns === photo.terrain.rows)
    // Uma folga do tamanho do arredondamento da foto: o mapa pode ter sido medido noutro motor
    // de JavaScript (o Bun publica, o navegador confere) e um último dígito pode cair diferente.
    const near = (a: number | undefined, b: number | undefined, slack: number) =>
      typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= slack
    if (same) {
      const { rows, columns, heights } = photo.terrain
      for (let x = 0; x < columns && same; x++)
        for (let z = 0; z < rows && same; z++)
          same = near(
            check
              ? check.heights[z * columns + x]
              : field?.kind === 'heightfield'
                ? field.heights[x * rows + z]
                : undefined,
            heights[z * columns + x],
            0.0101,
          )
    }
    // O mesmo terreno com uma árvore mudada de lugar é outro mundo.
    same &&= photo.colliders.length === map.colliders.length
    for (let index = 0; same && index < photo.colliders.length; index++) {
      const seen = photo.colliders[index]!
      const published = map.colliders[index]!
      same =
        near(seen.x, published.x, 0.0011) &&
        near(seen.z, published.z, 0.0011) &&
        near(seen.r, published.r, 0.0011) &&
        near(seen.ground, published.ground, 0.0101)
    }
    worldChecked = same ? 'same' : 'different'
    // As réplicas mostradas enquanto a foto não saía não ficam presas na tela.
    if (!same) dropAll()
  }

  function currentScene(): { scene: World3dScene; layer: World3dPresentationLayer } {
    if (scene && api.currentScene() !== scene)
      // O runtime avisa a troca numa microtarefa; até lá nada é feito na cena que está saindo.
      throw new PresentationError('STALE_HANDLE', 'A cena do mundo acabou de mudar.')
    if (!scene || !layer?.alive())
      throw new PresentationError('DETACHED', 'O projeto ainda não tem um mundo 3D vivo.')
    checkWorld()
    if (worldChecked === 'different')
      throw new PresentationError(
        'STATE_INVALID',
        'O mundo aberto nesta tela não é o mundo publicado desta sala.',
      )
    return { scene, layer }
  }

  function tint(target: World3dPresentationLayer, replica: Replica, color: string) {
    if (replica.color === color) return
    replica.color = color
    for (const part of replica.tinted) target.setColor(part, color)
  }

  function numberField(view: AuthorizedEntityView, key: string | undefined): number | null {
    if (!key) return null
    const value = view.presentation[key]
    return typeof value === 'number' && Number.isFinite(value) ? value : null
  }

  function place(target: World3dPresentationLayer, replica: Replica, view: AuthorizedEntityView) {
    if (!replica.root) {
      const definition = map.entities[replica.kind - ruleDefinitions]
      const initial = map.initialState.find((entity) => entity.entityId === view.entityId)
      if (
        !initial ||
        initial.definitionId !== definition?.id ||
        view.ownerSlot !== null ||
        view.presentation.owned !== false ||
        !view.position.every((value, axis) => sameMapScalar(value, initial.position[axis]!)) ||
        !view.rotation.every((value, axis) => sameMapScalar(value, initial.rotation[axis]!))
      )
        throw new PresentationError(
          'STATE_INVALID',
          'O estado tentou alterar o mapa publicado desta sala.',
        )
      return
    }
    const [x, y, z] = view.position
    const [qx, qy, qz, qw] = view.rotation
    // O caminho online do motor: pose inteira na hora, quaternion validado (inválido é recusado).
    if (!target.setPose(replica.root, x, y, z, qx, qy, qz, qw))
      throw new PresentationError('STATE_INVALID', 'Transformação da entidade fora do formato.')
    const appearance = options.appearance[replica.kind]!
    replica.owned = view.presentation.owned === true
    tint(
      target,
      replica,
      replica.owned && appearance.ownColor ? appearance.ownColor : appearance.color,
    )
    const hidden = appearance.hiddenWhen ? view.presentation[appearance.hiddenWhen] === true : false
    if (hidden !== replica.hidden) {
      replica.hidden = hidden
      target.setVisible(replica.root, !hidden)
      if (hidden && personal.selected === replica.entityId) select(null)
    }
    if (appearance.state && replica.avatar) {
      const index = numberField(view, appearance.state.field)
      const next = index === null ? undefined : appearance.state.states[index]
      if (next !== undefined && next !== replica.state) {
        replica.state = next
        target.setState(replica.avatar, next === 'parado' ? '' : next)
      }
    }
    const life = numberField(view, appearance.hit)
    if (life !== null && replica.life !== null && life < replica.life) target.burst(x, y, z)
    replica.life = life
    if (camera?.target === replica && !replica.owned) releaseCamera()
    else if (followMode === 'follow-own' && appearance.followCamera && replica.owned)
      follow(replica)
  }

  function build(
    target: World3dPresentationLayer,
    root: Object3D,
    shape: Game3dReplicaShape,
    appearance: World3dReplicaAppearance,
  ): { tinted: Object3D[]; avatar: Object3D | null } {
    const attach = (part: Object3D | null) => {
      if (!part || !target.add(root, part))
        throw new PresentationError(
          'PRESENTATION_INVALID',
          'A camada de apresentação da cena chegou ao limite de objetos.',
        )
      return part
    }
    const tinted: Object3D[] = []
    const floor = shape.center[1] - shape.size[1] / 2
    if (appearance.marker) {
      // O anel do dono, achatado no chão da forma (fora da colisão: é só desenho).
      const ring = attach(target.createCylinder({ color: appearance.color }))
      const side = Math.max(shape.size[0], shape.size[2]) * 1.6
      target.setPose(ring, shape.center[0], floor + 0.03, shape.center[2], 0, 0, 0, 1)
      target.setScaleXYZ(ring, side, 0.04, side)
      tinted.push(ring)
    }
    if (appearance.avatar) {
      // O avatar fica com os pés no fundo da forma e na altura dela (a cápsula das regras).
      const avatar = attach(target.createAvatar({ color: appearance.color, height: shape.size[1] }))
      target.setPose(avatar, shape.center[0], floor, shape.center[2], 0, 0, 0, 1)
      tinted.push(avatar)
      return { tinted, avatar }
    }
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
    return { tinted, avatar: null }
  }

  function resolve(handle: LocalEntityHandle): Replica {
    alive()
    currentScene()
    if (handle.engineId !== 'world-3d')
      throw new PresentationError('ENGINE_MISMATCH', 'Handle de outro motor.')
    if (handle.generation !== generation)
      throw new PresentationError('STALE_HANDLE', 'Handle de uma execução anterior do mundo.')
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

  /** A definição aprovada da vista (as do mapa não têm objeto), ou a recusa. */
  function definitionOf(view: AuthorizedEntityView) {
    const catalog = validatePresentation(view.presentation)
    if (!sameShape(view))
      throw new PresentationError('STATE_INVALID', 'Transformação da entidade fora do formato.')
    const kind = typeof catalog.kind === 'number' ? catalog.kind : -1
    if (!Number.isInteger(kind) || kind < 0 || kind >= ruleDefinitions + map.entities.length)
      throw new PresentationError('PRESENTATION_INVALID', 'Definição fora do catálogo desta sala.')
    const mapped = kind >= ruleDefinitions
    const appearance = options.appearance[kind]
    const shape = shapes[kind]
    if (!mapped && (!appearance || !shape))
      throw new PresentationError('PRESENTATION_INVALID', 'Definição sem aparência aprovada.')
    return { kind, mapped, appearance, shape }
  }

  /** Os objetos de uma réplica na camada da cena, já na pose da vista. */
  function materialize(
    target: World3dScene,
    presentation: World3dPresentationLayer,
    entry: WaitingReplica,
  ): Replica {
    const { kind, mapped, appearance, shape } = definitionOf(entry.view)
    let root: Object3D | null = null
    let built: { tinted: Object3D[]; avatar: Object3D | null } = { tinted: [], avatar: null }
    if (!mapped && appearance && shape) {
      root = presentation.createModel()
      if (!root)
        throw new PresentationError(
          'PRESENTATION_INVALID',
          'A camada de apresentação da cena chegou ao limite de objetos.',
        )
      try {
        built = build(presentation, root, shape, appearance)
      } catch (error) {
        presentation.remove(root)
        throw error
      }
    }
    const replica: Replica = {
      handle: entry.handle,
      entityId: entry.entityId,
      scene: target,
      root,
      tinted: built.tinted,
      avatar: built.avatar,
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
      if (root) presentation.remove(root)
      throw error
    }
    return replica
  }

  /** A réplica que espera o mundo, pelo handle; `null` se o handle não é de uma delas. */
  function waitingOf(handle: LocalEntityHandle): WaitingReplica | null {
    if (adopted || handle.engineId !== 'world-3d' || handle.generation !== generation) return null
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
      if (!pressed) return
      // Com ferramentas, o primeiro botão usa a ferramenta escolhida (a tecla E).
      if (index < touchTool) {
        const tool = tools[personal.tool]
        if (tool && controls.buttons.includes(tool.action)) emitInput(tool.action, [])
        return
      }
      const action = buttons[index - touchTool]
      if (index - touchTool < WORLD_3D_BUTTON_KEYS.length && action) emitInput(action, [])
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
        touchTool + Math.min(buttons.length, WORLD_3D_BUTTON_KEYS.length),
      ),
    },
    onTouch,
  )
  const stopRuntime = api.onLifecycle(onRuntime)
  // Uma cena que já existe é adotada sem aviso: não havia réplica nenhuma.
  scene = api.currentScene()
  layer = scene ? api.createPresentationLayer(scene) : null
  if (scene) api.suspendLocalPlayer(scene)
  adopted = scene !== null

  const host: World3dRuntimeHost = {
    engineId: 'world-3d',
    validateState(state) {
      alive()
      const entities = state.publicState.entities.filter((entity) =>
        isWorld3dMapDefinition(entity.definitionId),
      )
      if (
        entities.length !== map.initialState.length ||
        entities.some((entity) => {
          const initial = map.initialState.find((item) => item.entityId === entity.entityId)
          return (
            !initial ||
            entity.definitionId !== initial.definitionId ||
            entity.generation !== initial.generation ||
            entity.ownerSlot !== null ||
            entity.fields.length !== 0 ||
            !entity.position.every((value, axis) =>
              sameMapScalar(value, initial.position[axis]!),
            ) ||
            !entity.rotation.every((value, axis) => sameMapScalar(value, initial.rotation[axis]!))
          )
        })
      )
        throw new PresentationError(
          'STATE_INVALID',
          'O estado não conserva o mapa publicado desta sala.',
        )
    },
    findBoundEntity(entityId) {
      alive()
      const localId = byEntity.get(entityId)
      // Antes do mundo ficar pronto, valem as réplicas que esperam por ele.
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
        // Sem mundo ainda: a réplica espera o primeiro, já conferida, e nasce nele.
        definitionOf(view)
        const handle: LocalEntityHandle = Object.freeze({
          engineId: 'world-3d',
          localId: nextLocalId++,
          generation,
        })
        waiting.set(handle.localId, { handle, entityId: view.entityId, view })
        byEntity.set(view.entityId, handle.localId)
        return handle
      }
      const { scene: target, layer: presentation } = currentScene()
      definitionOf(view)
      const handle: LocalEntityHandle = Object.freeze({
        engineId: 'world-3d',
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
        const { kind } = definitionOf(view)
        if (view.entityId !== pending.entityId)
          throw new PresentationError('UNKNOWN_HANDLE', 'Handle ligado a outra entidade.')
        if (kind !== definitionOf(pending.view).kind)
          throw new PresentationError(
            'STATE_INVALID',
            'A definição mudou sem uma nova geração da entidade.',
          )
        pending.view = view
        return
      }
      const replica = resolve(handle)
      validatePresentation(view.presentation)
      if (view.entityId !== replica.entityId)
        throw new PresentationError('UNKNOWN_HANDLE', 'Handle ligado a outra entidade.')
      if (view.presentation.kind !== replica.kind)
        throw new PresentationError(
          'STATE_INVALID',
          'A definição mudou sem uma nova geração da entidade.',
        )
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
      if (personal.selected === replica.entityId) {
        personal.selected = null
        personalChanged()
      }
      if (replica.root) layer?.remove(replica.root)
    },
    presentEffect(effect: ConfirmedEffect) {
      alive()
      // Antes do mundo ficar pronto, o placar já vale (é a camada de texto de quem hospeda).
      const target = adopted ? currentScene().layer : null
      let text: string | null = null
      switch (effect.kind) {
        case 'score':
          text = `Pontos: ${typeof effect.value === 'number' ? effect.value : 0}`
          break
        case 'objective':
          text = `Objetivo da família: ${typeof effect.value === 'number' ? effect.value : 0}`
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
          text =
            effect.value && typeof effect.value === 'object' && effect.value.kind === 'player-ref'
              ? `Fim da partida: o Jogador ${effect.value.slot} chegou primeiro`
              : 'Fim da partida'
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
          // Volta ao começo: partículas onde reapareceu; o próprio jogador sente um tremor.
          const replica = replicaOf(effect.entityId)
          if (!replica?.root || !target) return
          const { x, y, z } = replica.root.position
          target.burst(x, y, z)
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
    personal: snapshot,
    restart() {
      alive()
      // O mundo da criança não recomeça (o recomeço do Mundo 3D é o leve, dela): só as réplicas
      // saem e voltam pela conciliação, como na troca de adaptador.
      dropAll()
      options.hud('')
      emitLifecycle('restart')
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
      // Com o mundo pausado pelo runtime, a entrada continua parada até o `resume` dele.
      matchStopped = false
      stopped = runtimePaused
    },
    clear() {
      alive()
      dropAll()
      options.hud('')
      // Explicit host reset invalidates presentation handles; the child's light restart does not.
      emitLifecycle('restart')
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
      // O jogador da criança volta (se o mundo ainda existe; senão ele já saiu com a cena).
      clean(() => {
        if (scene && api.currentScene() === scene) api.restoreLocalPlayer(scene)
      })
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
      if (errors.length) throw new AggregateError(errors, 'Falha ao descartar a ponte do Mundo 3D.')
    },
  }
  return host
}
