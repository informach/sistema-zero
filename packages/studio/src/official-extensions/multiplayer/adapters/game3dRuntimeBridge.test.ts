/**
 * Ponte do Jogo 3D com o runtime REAL numa janela falsa (MP-36), pelas APIs oficiais do motor.
 *
 * Estes testes provam CENA e TRANSFORMAÇÕES: objetos do motor, posição, quaternion, medidas,
 * recursos, entrada, câmera e ciclo de vida. Nada aqui renderiza: o `WebGLRenderer` é falso e os
 * pixels são conferidos no Chromium (`e2e/multiplayer-adapter-game3d.spec.ts`).
 *
 * Pausa, recomeço e descarte são os do runtime (`SZGame3D.pause/resume/restart/disposeAll`, o
 * `GAME_3D_LIFECYCLE` da prévia); a ponte só os acompanha.
 */
import { describe, expect, test } from 'bun:test'
import { type PlayerInput, validateRules } from '@sistemazero/core/multiplayer'
import * as THREE from 'three'
import { GAME_3D_PRESENTATION_MAX_OBJECTS } from '../../game-3d/runtimeContract'
import { type AuthorizedEntityView, PresentationError } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { touchEvents } from './__fixtures__/engineTouch'
import {
  GAME_3D_APPEARANCE,
  KIND,
  OTHER_HERO_COLOR,
  OWN_HERO_COLOR,
} from './__fixtures__/game3d/appearance'
import { createGame3dWindow, type Game3dWindow, settle } from './__fixtures__/game3d/game3dWindow'
import { game3dRules } from './__fixtures__/game3d/rules'
import { engineTouchButtons } from './engineTouchInput'
import { GAME_3D_PRESENTATION } from './game3dPresentation'
import {
  createGame3dRuntimeBridge,
  type Game3dReplicaAppearance,
  type Game3dRuntimeHost,
} from './game3dRuntimeBridge'

const RULES = game3dRules('competitive-action')
const BROKEN_GLB = {
  quebrado: { kind: 'model3d' as const, dataUrl: 'data:model/gltf-binary;base64,Z2xURgIAAAAMAAAA' },
}
const IMAGES = { grama: 'data:image/png;base64,iVBORw0KGgo=' }
const APPROVED_MODELS = ['moeda', 'quebrado']

interface Setup {
  window: Game3dWindow
  bridge: Game3dRuntimeHost
  rejected: string[]
  /** Erros dos assinantes da ponte (o `reportError`). */
  reported: unknown[]
}

function newWindow() {
  return createGame3dWindow({ glb: ['moeda'], assets3d: BROKEN_GLB, images: IMAGES })
}

async function setup(
  options: {
    appearance?: readonly Game3dReplicaAppearance[]
    camera?: 'follow-own' | 'project'
    window?: Game3dWindow
    run?: boolean
    rules?: unknown
  } = {},
): Promise<Setup> {
  const window = options.window ?? newWindow()
  const rejected: string[] = []
  const reported: unknown[] = []
  const bridge = createGame3dRuntimeBridge({
    api: window.api,
    events: window.events,
    rules: options.rules ?? RULES,
    appearance: options.appearance ?? GAME_3D_APPEARANCE,
    descriptor: GAME_3D_PRESENTATION,
    controls: simulatorControls(RULES),
    approvedAsset: (kind, name) => {
      const ok = kind === 'model3d' ? APPROVED_MODELS.includes(name) : name in IMAGES
      if (!ok) rejected.push(`${kind}:${name}`)
      return ok
    },
    ...(options.camera ? { camera: options.camera } : {}),
    hud: window.hud,
    reportError: (error) => reported.push(error),
  })
  if (options.run !== false) window.run()
  await settle()
  return { window, bridge, rejected, reported }
}

function view(
  entityId: number,
  kind: number,
  position: readonly [number, number, number],
  extra: Partial<AuthorizedEntityView> & {
    owned?: boolean
    fields?: Record<string, number | boolean>
  } = {},
): AuthorizedEntityView {
  return {
    entityId,
    ownerSlot: extra.ownerSlot ?? null,
    position,
    rotation: extra.rotation ?? [0, 0, 0, 1],
    presentation: { kind, owned: extra.owned ?? false, ...(extra.fields ?? {}) },
  }
}

/** O grupo da camada de apresentação da cena vigente (onde a ponte põe as réplicas). */
function layerGroup(window: Game3dWindow): THREE.Object3D | null {
  return window.scene()?.scene.getObjectByName('sz-apresentacao') ?? null
}

/** A raiz da réplica criada por último. */
function lastRoot(window: Game3dWindow): THREE.Object3D {
  const root = layerGroup(window)?.children.at(-1)
  if (!root) throw new Error('nenhuma réplica na cena')
  return root
}

function replicaCount(window: Game3dWindow) {
  return layerGroup(window)?.children.length ?? 0
}

function codeOf(error: unknown): string {
  return error instanceof PresentationError ? error.code : String(error)
}

function errorCode(run: () => unknown): string {
  try {
    run()
  } catch (error) {
    return codeOf(error)
  }
  return 'sem erro'
}

describe('ponte do Jogo 3D · cena e transformações (sem renderização)', () => {
  test('posição e quaternion do kernel na raiz; medidas das peças pelos colliders das regras', async () => {
    const { window, bridge } = await setup()
    const turn = [0, Math.sin(Math.PI / 8), 0, Math.cos(Math.PI / 8)] as const
    bridge.createReplica(view(1, KIND.hero, [1.5, 0.75, -2], { rotation: turn }))
    const hero = lastRoot(window)
    expect(hero.parent === layerGroup(window)).toBe(true)
    expect(hero.position.toArray()).toEqual([1.5, 0.75, -2])
    hero.quaternion
      .toArray()
      .forEach((value, axis) => void expect(value).toBeCloseTo(turn[axis]!, 12))
    expect(hero.scale.toArray()).toEqual([1, 1, 1])
    // Cápsula de verdade: raio 0,35 e altura total 1,5, sem esticar.
    const capsule = hero.children[0] as THREE.Mesh
    expect(capsule.geometry).toBeInstanceOf(THREE.CapsuleGeometry)
    expect(capsule.scale.toArray()).toEqual([1, 1, 1])
    capsule.geometry.computeBoundingBox()
    const bounds = capsule.geometry.boundingBox!
    expect(bounds.max.y - bounds.min.y).toBeCloseTo(1.5, 6)
    expect(bounds.max.x - bounds.min.x).toBeCloseTo(0.7, 2)

    bridge.createReplica(view(50, KIND.platform, [0, 1.5, 6]))
    expect(lastRoot(window).children[0]!.scale.toArray()).toEqual([3, 0.3, 3])

    // Rampa convexa: caixa que envolve os vértices, deslocada para o centro deles.
    const rampTurn = [0, Math.sin(Math.PI / 12), 0, Math.cos(Math.PI / 12)] as const
    bridge.createReplica(view(71, KIND.ramp, [-7, 0, -6], { rotation: rampTurn }))
    const ramp = lastRoot(window)
    expect(ramp.children[0]!.position.toArray()).toEqual([0, 0.8, 0])
    expect(ramp.children[0]!.scale.toArray()).toEqual([4, 1.6, 4])
    const corner = new THREE.Vector3()
    ramp.updateMatrixWorld(true)
    ramp.children[0]!.getWorldPosition(corner)
    expect(corner.y).toBeCloseTo(0.8, 6)

    // Uma mudança de estado só move: as peças e as medidas não mudam.
    const handle = bridge.findBoundEntity(1)!
    bridge.applyReplica(handle, view(1, KIND.hero, [2, 3, 4], { rotation: [0, 0, 0, 1] }))
    expect(hero.position.toArray()).toEqual([2, 3, 4])
    expect(hero.quaternion.toArray()).toEqual([0, 0, 0, 1])
    expect(capsule.scale.toArray()).toEqual([1, 1, 1])
    // Rotação inválida do estado é recusada pela API oficial (não vira giro silencioso).
    expect(
      errorCode(() =>
        bridge.applyReplica(handle, view(1, KIND.hero, [2, 3, 4], { rotation: [0, 0, 0, 0] })),
      ),
    ).toBe('STATE_INVALID')
    expect(window.warnings.filter((text) => !text.includes('quaternion'))).toEqual([])
  })

  test('catálogo: chave fora recusada, definição sem aparência recusada, dono pintado, campo esconde', async () => {
    const appearance = GAME_3D_APPEARANCE.map((item, index) =>
      index === KIND.coin ? { ...item, model: null, hiddenWhen: 'field.taken' } : item,
    )
    const { window, bridge } = await setup({ appearance })
    const bad = { ...view(1, KIND.hero, [0, 0, 0]), presentation: { kind: 0, nome: 1 } }
    expect(errorCode(() => bridge.createReplica(bad))).toBe('PRESENTATION_INVALID')
    expect(errorCode(() => bridge.createReplica(view(9, 99, [0, 0, 0])))).toBe(
      'PRESENTATION_INVALID',
    )
    const mine = bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { owned: true, ownerSlot: 1 }))
    const mineRoot = lastRoot(window)
    bridge.createReplica(view(2, KIND.hero, [2, 1, 0], { ownerSlot: 2 }))
    const otherRoot = lastRoot(window)
    const color = (root: THREE.Object3D) =>
      `#${((root.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).color.getHexString()}`
    expect(color(mineRoot)).toBe(OWN_HERO_COLOR)
    expect(color(otherRoot)).toBe(OTHER_HERO_COLOR)
    bridge.applyReplica(mine, view(1, KIND.hero, [0, 1, 0], { ownerSlot: 2 }))
    expect(color(mineRoot)).toBe(OTHER_HERO_COLOR)

    const coin = bridge.createReplica(
      view(20, KIND.coin, [0, 1, 0], { fields: { 'field.taken': false } }),
    )
    const coinRoot = lastRoot(window)
    expect(coinRoot.visible).toBe(true)
    bridge.applyReplica(coin, view(20, KIND.coin, [0, 1, 0], { fields: { 'field.taken': true } }))
    expect(coinRoot.visible).toBe(false)
  })

  test('handles: já ligado, desconhecido, de outro motor, removido duas vezes e procura por entidade', async () => {
    const { window, bridge } = await setup()
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(bridge.findBoundEntity(1) === handle).toBe(true)
    expect(bridge.findBoundEntity(2) === null).toBe(true)
    expect(errorCode(() => bridge.createReplica(view(1, KIND.hero, [0, 1, 0])))).toBe(
      'ENTITY_ALREADY_BOUND',
    )
    expect(errorCode(() => bridge.applyReplica(handle, view(2, KIND.hero, [0, 1, 0])))).toBe(
      'UNKNOWN_HANDLE',
    )
    expect(
      errorCode(() =>
        bridge.applyReplica({ ...handle, engineId: 'game-2d' }, view(1, KIND.hero, [0, 1, 0])),
      ),
    ).toBe('ENGINE_MISMATCH')
    expect(errorCode(() => bridge.applyReplica({ ...handle }, view(1, KIND.hero, [0, 1, 0])))).toBe(
      'UNKNOWN_HANDLE',
    )
    expect(replicaCount(window)).toBe(1)
    bridge.removeReplica(handle)
    expect(replicaCount(window)).toBe(0)
    expect(errorCode(() => bridge.removeReplica(handle))).toBe('UNKNOWN_HANDLE')
    expect(bridge.findBoundEntity(1) === null).toBe(true)
    const again = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(again.localId).not.toBe(handle.localId)
  })

  test('recursos: remover uma réplica não descarta geometria, material nem textura de outra', async () => {
    const appearance = GAME_3D_APPEARANCE.map((item, index) =>
      index === KIND.spikes ? { ...item, texture: 'grama' } : item,
    )
    const { window, bridge } = await setup({ appearance })
    const disposed = new Set<string>()
    const watch = (name: string, target: THREE.EventDispatcher<{ dispose: object }>) =>
      target.addEventListener('dispose', () => disposed.add(name))
    const a = bridge.createReplica(view(60, KIND.spikes, [6, 0.5, 0]))
    const rootA = lastRoot(window)
    const meshA = rootA.children[0] as THREE.Mesh
    const b = bridge.createReplica(view(61, KIND.spikes, [7, 0.5, 0]))
    const meshB = lastRoot(window).children[0] as THREE.Mesh
    const materialA = meshA.material as THREE.MeshStandardMaterial
    const materialB = meshB.material as THREE.MeshStandardMaterial
    // A caixa unitária é UMA geometria do motor: as duas réplicas e o cata-vento do jogo.
    expect(meshA.geometry === meshB.geometry).toBe(true)
    const kidBox = window
      .scene()!
      ._objects.find((object) => (object as THREE.Mesh).geometry === meshA.geometry)
    expect(kidBox === undefined).toBe(false)
    expect(materialA === materialB).toBe(false)
    expect(materialA.map !== null && materialA.map === materialB.map).toBe(true)
    watch('geometria', meshA.geometry)
    watch('material A', materialA)
    watch('material B', materialB)
    watch('textura', materialA.map!)

    bridge.removeReplica(a)
    expect([...disposed]).toEqual(['material A'])
    expect(rootA.parent === null).toBe(true)
    bridge.removeReplica(b)
    expect([...disposed].sort()).toEqual(['material A', 'material B'])
    expect(kidBox!.parent === window.scene()!.scene).toBe(true)
  })

  test('recursos do GLB: duas moedas com o mesmo modelo; remover uma mantém a da outra', async () => {
    const { window, bridge } = await setup()
    const a = bridge.createReplica(view(20, KIND.coin, [0, 1, 0]))
    const rootA = lastRoot(window)
    bridge.createReplica(view(21, KIND.coin, [2, 1, 0]))
    const rootB = lastRoot(window)
    await window.releaseModels()
    const modelMesh = (root: THREE.Object3D) => {
      let found: THREE.Mesh | null = null
      root.children[0]!.traverse((node) => {
        if (!found && node !== root.children[0] && (node as THREE.Mesh).isMesh)
          found = node as THREE.Mesh
      })
      return found as THREE.Mesh | null
    }
    const meshA = modelMesh(rootA)
    const meshB = modelMesh(rootB)
    expect(meshA !== null && meshB !== null).toBe(true)
    // O GLB chega com a cor aprovada da definição (pedida enquanto o cubo de reserva aparecia).
    expect(`#${(meshB!.material as THREE.MeshStandardMaterial).color.getHexString()}`).toBe(
      GAME_3D_APPEARANCE[KIND.coin]!.color,
    )
    // O parse é um só (cache do runtime): a geometria do arquivo é compartilhada.
    expect(meshA!.geometry === meshB!.geometry).toBe(true)
    expect(meshA!.material === meshB!.material).toBe(false)
    const disposed: string[] = []
    meshB!.geometry.addEventListener('dispose', () => disposed.push('geometria do GLB'))
    ;(meshB!.material as THREE.Material).addEventListener('dispose', () =>
      disposed.push('material B'),
    )
    bridge.removeReplica(a)
    expect(disposed).toEqual([])
    expect(meshB!.parent !== null).toBe(true)
  })

  test('modelo atrasado: réplica removida antes do GLB chegar não recebe o modelo nem fica na cena', async () => {
    const { window, bridge } = await setup()
    window.holdModels()
    const early = bridge.createReplica(view(20, KIND.coin, [0, 1, 0]))
    const earlyRoot = lastRoot(window)
    const earlyPart = earlyRoot.children[0]!
    bridge.createReplica(view(21, KIND.coin, [2, 1, 0]))
    const lateRoot = lastRoot(window)
    await settle(12)
    expect(window.heldModels()).toBeGreaterThan(0)
    bridge.removeReplica(early)
    await window.releaseModels()
    expect(earlyRoot.parent === null).toBe(true)
    expect(earlyPart.children).toHaveLength(0)
    expect(earlyPart.userData.sz.modelLoaded).toBe(false)
    expect(lateRoot.children[0]!.userData.sz.modelLoaded).toBe(true)
    expect(window.warnings).toEqual([])
  })

  test('placeholder aprovado: GLB que falha fica no cubo de reserva do tamanho das regras', async () => {
    const appearance = GAME_3D_APPEARANCE.map((item, index) =>
      index === KIND.coin ? { ...item, model: 'quebrado' } : item,
    )
    const { window, bridge } = await setup({ appearance })
    const handle = bridge.createReplica(view(20, KIND.coin, [1, 0.75, 2]))
    const root = lastRoot(window)
    const part = root.children[0] as THREE.Mesh
    await window.releaseModels()
    expect(part.userData.sz.modelLoaded).toBe(false)
    expect(`#${(part.material as THREE.MeshStandardMaterial).color.getHexString()}`).toBe(
      GAME_3D_APPEARANCE[KIND.coin]!.color,
    )
    const box = new THREE.Box3().setFromObject(part)
    expect(box.max.x - box.min.x).toBeCloseTo(0.8, 6)
    expect(part.position.toArray()).toEqual([0, 0, 0])
    bridge.applyReplica(handle, view(20, KIND.coin, [1, 0.75, 3]))
    expect(root.position.toArray()).toEqual([1, 0.75, 3])
    expect(window.warnings.some((text) => text.includes('quebrado'))).toBe(true)
  })

  test('modelo fora dos assets aprovados: a forma das regras, sem carregar arquivo', async () => {
    const appearance = GAME_3D_APPEARANCE.map((item, index) =>
      index === KIND.coin ? { ...item, model: 'de-outro-projeto' } : item,
    )
    const { window, bridge, rejected } = await setup({ appearance })
    bridge.createReplica(view(20, KIND.coin, [0, 1, 0]))
    const part = lastRoot(window).children[0] as THREE.Mesh
    await settle(12)
    expect(rejected).toEqual(['model3d:de-outro-projeto'])
    expect(part.geometry).toBeInstanceOf(THREE.SphereGeometry)
    expect(part.scale.toArray()).toEqual([0.8, 0.8, 0.8])
    expect(window.heldModels()).toBe(0)
  })

  test('as réplicas ficam na camada de apresentação: fora da contagem e dos cliques do projeto', async () => {
    const { window, bridge } = await setup()
    const scene = window.scene()!
    let created = 0
    let refused = ''
    // Plataforma = raiz + uma peça. A camada tem orçamento próprio, separado do projeto.
    const replicaCapacity = GAME_3D_PRESENTATION_MAX_OBJECTS / 2
    for (let id = 1000; id <= 1000 + replicaCapacity && !refused; id++) {
      try {
        bridge.createReplica(view(id, KIND.platform, [0, -50, 0]))
        created++
      } catch (error) {
        refused = codeOf(error)
      }
    }
    expect(created).toBe(replicaCapacity)
    expect(refused).toBe('PRESENTATION_INVALID')
    // O projeto continua com as suas 300 vagas: 3 do jogo já criados, mais 297.
    let kid = scene._objects.length
    while (window.api.createBox(scene, { size: 1, color: '#000000' })) kid++
    expect(kid).toBe(300)
    // Nenhuma peça de réplica entra no registro de objetos nem na mira do projeto.
    const replicaNodes: THREE.Object3D[] = []
    layerGroup(window)!.traverse((node) => {
      replicaNodes.push(node)
    })
    expect(replicaNodes.length).toBeGreaterThan(300)
    expect(replicaNodes.some((node) => scene._objects.includes(node))).toBe(false)
    expect(replicaNodes.some((node) => (scene._pickSet ?? []).includes(node))).toBe(false)
  })

  test('a mira e o clique do projeto atravessam as réplicas', async () => {
    const { window, bridge } = await setup()
    const scene = window.scene()!
    bridge.createReplica(view(60, KIND.spikes, [0, 0, 0]))
    window.api.setCameraPosition(scene, 0, 0, 5)
    ;(scene as unknown as { _mouse: THREE.Vector2 })._mouse = new THREE.Vector2(0, 0)
    // A réplica está no centro da tela, na frente da câmera: a mira não a vê.
    expect(window.api.pickAtMouse(scene) === null).toBe(true)
    const kid = window.api.createBox(scene, { size: 0.5 })!
    expect(window.api.pickAtMouse(scene) === kid).toBe(true)
  })

  test('teclado: setas e WASD andam no chão (frente = -z), espaço pula uma vez, Enter e E são botões', async () => {
    const { window, bridge } = await setup()
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    const sent = () => inputs.splice(0).map(({ action, values }) => [action, [...values]])
    window.key('ArrowRight', 'keydown')
    window.key('ArrowRight', 'keydown', true)
    expect(sent()).toEqual([['move', [1, 0, 0]]])
    window.key('KeyW', 'keydown')
    expect(sent()).toEqual([['move', [1, -1, 0]]])
    window.key('Space', 'keydown')
    window.key('Space', 'keydown', true)
    expect(sent()).toEqual([['move', [1, -1, 1]]])
    window.key('ArrowRight', 'keyup')
    window.key('KeyW', 'keyup')
    expect(sent()).toEqual([
      ['move', [0, -1, 0]],
      ['move', [0, 0, 0]],
    ])
    window.key('KeyS', 'keydown')
    window.fire('blur')
    expect(sent()).toEqual([
      ['move', [0, 1, 0]],
      ['move', [0, 0, 0]],
    ])
    window.key('Enter', 'keydown')
    window.key('KeyE', 'keydown')
    expect(sent()).toEqual([['restock', []]])
    window.key('ArrowLeft', 'keydown')
    expect(window.api.keyDown('ArrowLeft')).toBe(true)
    const late: PlayerInput[] = []
    bridge.subscribeInput((input) => late.push(input))
    expect(late.map(({ action, values }) => [action, [...values]])).toEqual([['move', [-1, 0, 0]]])
  })

  test('toque (MP-36): direcional, pulo e botões das regras vão pelo caminho do teclado', async () => {
    const window = newWindow()
    const touch = touchEvents(window.events)
    const controls = simulatorControls(RULES)
    const bridge = createGame3dRuntimeBridge({
      api: window.api,
      events: touch.events,
      rules: RULES,
      appearance: GAME_3D_APPEARANCE,
      descriptor: GAME_3D_PRESENTATION,
      controls,
      approvedAsset: () => true,
      hud: window.hud,
    })
    window.run()
    await settle()
    // O desenho vem das regras: andar, pular (o pulo está no movimento) e os botões de ação.
    expect(touch.layout()).toEqual({
      movement: true,
      jump: true,
      buttons: engineTouchButtons(Math.min(controls.buttons.length, 2)),
    })
    expect(touch.layout()!.buttons.length).toBeGreaterThan(0)
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    const sent = () => inputs.splice(0).map(({ action, values }) => [action, [...values]])
    touch.press('right')
    expect(sent()).toEqual([['move', [1, 0, 0]]])
    touch.press('up')
    touch.press('jump')
    touch.release('jump')
    expect(sent()).toEqual([
      ['move', [1, -1, 0]],
      ['move', [1, -1, 1]],
    ])
    // Teclado e toque seguram a mesma direção: soltar o dedo não solta a tecla.
    window.key('ArrowRight', 'keydown')
    touch.release('right')
    touch.release('up')
    expect(sent()).toEqual([['move', [1, 0, 0]]])
    window.key('ArrowRight', 'keyup')
    expect(sent()).toEqual([['move', [0, 0, 0]]])
    const first = controls.buttons[0]
    if (!first) throw new Error('As regras não têm botão de ação.')
    touch.press('button', 0)
    touch.release('button', 0)
    expect(sent()).toEqual([[first, []]])
    // Na pausa o toque não anda; a perda de foco solta o dedo.
    window.api.pause()
    touch.press('left')
    expect(sent()).toEqual([])
    window.api.resume()
    touch.press('left')
    window.fire('blur')
    expect(sent()).toEqual([
      ['move', [-1, 0, 0]],
      ['move', [0, 0, 0]],
    ])
    bridge.dispose()
    expect(touch.unsubscribed()).toBe(1)
  })

  test('pausa do runtime: a ponte solta as teclas, avisa uma vez e ignora o teclado até retomar', async () => {
    const { window, bridge } = await setup()
    const inputs: PlayerInput[] = []
    const events: string[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    bridge.subscribeLifecycle((event) => events.push(event))
    window.key('ArrowLeft', 'keydown')
    // O anfitrião pausa o JOGO (pauseMethod do GAME_3D_LIFECYCLE); a ponte acompanha.
    window.api.pause()
    window.api.pause()
    window.key('ArrowUp', 'keydown')
    expect(events).toEqual(['stop'])
    expect(window.api.keyDown('ArrowLeft')).toBe(false)
    expect(inputs.map(({ values }) => [...values])).toEqual([
      [-1, 0, 0],
      [0, 0, 0],
    ])
    window.api.resume()
    window.key('ArrowUp', 'keyup')
    window.key('ArrowUp', 'keydown')
    expect(inputs.at(-1)!.values).toEqual([0, -1, 0])
    // Uma ponte criada com o jogo já pausado nasce parada.
    window.api.pause()
    const late = await setup({ window, run: false })
    const lateInputs: PlayerInput[] = []
    late.bridge.subscribeInput((input) => lateInputs.push(input))
    window.key('KeyD', 'keydown')
    expect(lateInputs).toEqual([])
  })

  test('parar e retomar pelo anfitrião da partida (Etapa 3.2): só a entrada, sem pausar o jogo', async () => {
    const { window, bridge } = await setup()
    const inputs: PlayerInput[] = []
    const events: string[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    bridge.subscribeLifecycle((event) => events.push(event))
    window.key('ArrowLeft', 'keydown')
    bridge.stop()
    bridge.stop()
    expect(events).toEqual(['stop'])
    expect(window.api.isPaused()).toBe(false)
    window.key('ArrowUp', 'keydown')
    expect(inputs.map(({ values }) => [...values])).toEqual([
      [-1, 0, 0],
      [0, 0, 0],
    ])
    bridge.resume()
    window.key('ArrowUp', 'keyup')
    window.key('ArrowUp', 'keydown')
    expect(inputs.at(-1)!.values).toEqual([0, -1, 0])
    // Com o jogo pausado pelo anfitrião do runtime, retomar a partida não solta a entrada.
    window.api.pause()
    bridge.resume()
    window.key('KeyD', 'keydown')
    expect(inputs.at(-1)!.values).toEqual([0, 0, 0])
    window.api.resume()
    // E o contrário: a retomada do runtime não desfaz uma parada que veio da partida.
    bridge.stop()
    window.api.pause()
    window.api.resume()
    const count = inputs.length
    window.key('KeyA', 'keydown')
    expect(inputs).toHaveLength(count)
    bridge.resume()
    window.key('KeyA', 'keyup')
    window.key('KeyA', 'keydown')
    expect(inputs.length).toBeGreaterThan(count)
    // Recomeçar é o recomeço do próprio runtime: a ponte avisa `restart` pela cena nova.
    bridge.restart()
    await settle()
    expect(events.at(-1)).toBe('restart')
    window.api.disposeAll()
  })

  test('câmera local: acompanha só o próprio herói; no modo do projeto, não mexe', async () => {
    const { window, bridge } = await setup()
    const own = bridge.createReplica(
      view(1, KIND.hero, [0, 0.75, 0], { owned: true, ownerSlot: 1 }),
    )
    const other = bridge.createReplica(view(2, KIND.hero, [4, 0.75, 0], { ownerSlot: 2 }))
    window.frame()
    const camera = () => window.scene()!.camera.position.toArray()
    expect(camera()).toEqual([0, 4.75, 7])
    bridge.applyReplica(other, view(2, KIND.hero, [8, 0.75, 0], { ownerSlot: 2 }))
    window.frame()
    expect(camera()).toEqual([0, 4.75, 7])
    bridge.applyReplica(own, view(1, KIND.hero, [3, 0.75, -2], { owned: true, ownerSlot: 1 }))
    window.frame()
    expect(camera()).toEqual([3, 4.75, 5])

    const project = await setup({ camera: 'project' })
    project.window.frame()
    const before = project.window.scene()!.camera.position.toArray()
    project.bridge.createReplica(view(1, KIND.hero, [3, 0.75, -2], { owned: true, ownerSlot: 1 }))
    project.window.frame()
    expect(project.window.scene()!.camera.position.toArray()).toEqual(before)
  })

  test('câmera: herói que deixa de ser do jogador ou sai devolve o enquadramento do projeto', async () => {
    const { window, bridge } = await setup()
    const scene = window.scene()!
    const original = {
      position: scene.camera.position.toArray(),
      quaternion: scene.camera.quaternion.toArray(),
    }
    const own = bridge.createReplica(
      view(1, KIND.hero, [0, 0.75, 0], { owned: true, ownerSlot: 1 }),
    )
    const second = bridge.createReplica(
      view(5, KIND.hero, [6, 0.75, 0], { owned: true, ownerSlot: 1 }),
    )
    window.frame()
    expect(scene.camera.position.toArray()).toEqual([0, 4.75, 7])
    bridge.applyReplica(second, view(5, KIND.hero, [6, 0.75, 1], { owned: true, ownerSlot: 1 }))
    window.frame()
    expect(scene.camera.position.toArray()).toEqual([0, 4.75, 7])
    bridge.applyReplica(own, view(1, KIND.hero, [5, 0.75, 7], { ownerSlot: 2 }))
    window.frame()
    expect(scene.camera.position.toArray()).toEqual(original.position)
    scene.camera.quaternion
      .toArray()
      .forEach((value, axis) => void expect(value).toBeCloseTo(original.quaternion[axis]!, 12))
    bridge.removeReplica(second)
    const back = bridge.createReplica(
      view(6, KIND.hero, [2, 0.75, 0], { owned: true, ownerSlot: 1 }),
    )
    window.frame()
    expect(scene.camera.position.toArray()).toEqual([2, 4.75, 7])
    bridge.removeReplica(back)
    window.frame()
    expect(scene.camera.position.toArray()).toEqual(original.position)
  })

  test('efeitos: placar na camada do anfitrião (não no HUD da criança) e tremor só no próprio respawn', async () => {
    const { window, bridge } = await setup()
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { owned: true, ownerSlot: 1 }))
    bridge.createReplica(view(2, KIND.hero, [2, 1, 0], { ownerSlot: 2 }))
    const effect = (kind: string, entityId: number | null, value: unknown = null) =>
      ({ effectId: `${kind}-${entityId}`, kind, entityId, recipient: null, value }) as never
    window.api.hudText('top-left', 'Vidas: 3')
    bridge.presentEffect(effect('score', null, 2))
    expect(window.hostHud()).toBe('Pontos: 2')
    expect(window.hudTexts()).toEqual(['Vidas: 3'])
    bridge.presentEffect(effect('teleport', 2))
    expect(window.shakes()).toBe(0)
    bridge.presentEffect(effect('teleport', 1))
    expect(window.shakes()).toBe(1)
    // O recomeço do jogo é do motor; a partida continua e o placar dela fica.
    window.api.restart()
    await settle()
    expect(window.hostHud()).toBe('Pontos: 2')
    expect(window.hudTexts()).toEqual([])
    bridge.clear()
    expect(window.hostHud()).toBe('')
  })

  test('recomeço pelo runtime (prévia ou "recomeçar" do projeto): um aviso, handles velhos recusados', async () => {
    const { window, bridge } = await setup()
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const old = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    const oldScene = window.scene()!
    const soloObjects = oldScene._objects.length
    window.api.restart()
    await settle()
    const scene = window.scene()!
    expect(scene === oldScene).toBe(false)
    expect(oldScene._disposed).toBe(true)
    expect(events).toEqual(['restart'])
    expect(errorCode(() => bridge.applyReplica(old, view(1, KIND.hero, [0, 1, 0])))).toBe(
      'STALE_HANDLE',
    )
    expect(bridge.findBoundEntity(1) === null).toBe(true)
    expect(replicaCount(window)).toBe(0)
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(scene._objects).toHaveLength(soloObjects)
    expect(replicaCount(window)).toBe(1)
    expect(window.warnings).toEqual([])
  })

  test('o adaptador recria no aviso sem duplicar: o aviso chega fora de qualquer chamada', async () => {
    const { window, bridge } = await setup()
    const events: string[] = []
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    bridge.createReplica(view(2, KIND.hero, [2, 1, 0]))
    bridge.subscribeLifecycle((event) => {
      events.push(event)
      if (event === 'restart') {
        bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
        bridge.createReplica(view(2, KIND.hero, [2, 1, 0]))
      }
    })
    window.api.restart()
    await settle()
    expect(events).toEqual(['restart'])
    expect(replicaCount(window)).toBe(2)
    expect(errorCode(() => bridge.createReplica(view(1, KIND.hero, [0, 1, 0])))).toBe(
      'ENTITY_ALREADY_BOUND',
    )
  })

  test('troca de cena pelo projeto: até o aviso nada vai para a cena que saiu; depois, recria', async () => {
    const { window, bridge } = await setup()
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const old = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    const previous = window.scene()!
    // O projeto cria outra cena no mesmo canvas (a anterior é descartada pelo motor).
    window.api.createScene('palco')
    // Na mesma pilha, antes do aviso: a ponte não cria nada na cena que saiu.
    expect(errorCode(() => bridge.createReplica(view(2, KIND.hero, [0, 1, 0])))).toBe(
      'STALE_HANDLE',
    )
    expect(bridge.findBoundEntity(1) === null).toBe(true)
    expect(events).toEqual([])
    await settle()
    expect(previous._disposed).toBe(true)
    expect(events).toEqual(['restart'])
    expect(errorCode(() => bridge.applyReplica(old, view(1, KIND.hero, [0, 1, 0])))).toBe(
      'STALE_HANDLE',
    )
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(lastRoot(window).parent === layerGroup(window)).toBe(true)
  })

  test('fábrica que falha antes de criar a cena: aviso de recomeço, nada criado até a próxima cena', async () => {
    const window = newWindow()
    let failing = false
    const solo = window.soloFactory
    const { bridge } = await setup({ window, run: false })
    window.api.runProject(() => {
      if (failing) throw new Error('erro no Ao iniciar')
      solo()
    })
    await settle()
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const old = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    const dead = window.scene()!
    failing = true
    window.api.restart()
    await settle()
    expect(events).toEqual(['restart'])
    expect(window.scene() === null).toBe(true)
    expect(dead._disposed).toBe(true)
    expect(errorCode(() => bridge.createReplica(view(1, KIND.hero, [0, 1, 0])))).toBe('DETACHED')
    expect(errorCode(() => bridge.applyReplica(old, view(1, KIND.hero, [0, 1, 0])))).toBe(
      'DETACHED',
    )
    failing = false
    window.api.restart()
    await settle()
    expect(events).toEqual(['restart', 'restart'])
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(lastRoot(window).parent === layerGroup(window)).toBe(true)
  })

  test('erro de um assinante não para os outros nem vira erro do "Ao iniciar" da criança', async () => {
    const { window, bridge, reported } = await setup()
    const events: string[] = []
    bridge.subscribeLifecycle(() => {
      throw new Error('falha do adaptador')
    })
    bridge.subscribeLifecycle((event) => events.push(event))
    bridge.subscribeInput(() => {
      throw new Error('falha na entrada')
    })
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    window.api.restart()
    await settle()
    window.key('ArrowLeft', 'keydown')
    expect(events).toEqual(['restart'])
    expect(inputs).toHaveLength(1)
    expect(reported.map(String)).toEqual(['Error: falha do adaptador', 'Error: falha na entrada'])
    expect(window.warnings.some((text) => text.includes('Ao iniciar'))).toBe(false)
  })

  test('clear, dispose e o descarte do runtime: réplicas saem, listeners voltam aos do jogo', async () => {
    const solo = newWindow()
    solo.run()
    const { window, bridge } = await setup()
    expect(window.listenerCount()).toBe(solo.listenerCount() + 4)
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    bridge.createReplica(view(50, KIND.platform, [0, 1.5, 6]))
    bridge.clear()
    expect(replicaCount(window)).toBe(0)
    expect(errorCode(() => bridge.applyReplica(handle, view(1, KIND.hero, [0, 1, 0])))).toBe(
      'STALE_HANDLE',
    )
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    bridge.dispose()
    bridge.dispose()
    expect(events).toEqual(['dispose'])
    expect(layerGroup(window) === null).toBe(true)
    expect(window.listenerCount()).toBe(solo.listenerCount())
    expect(errorCode(() => bridge.createReplica(view(1, KIND.hero, [0, 1, 0])))).toBe('DETACHED')
    window.frame()
    window.key('KeyD', 'keydown')
    expect(window.api.keyDown('KeyD')).toBe(true)
    expect(window.scene()!._objects.length).toBe(solo.scene()!._objects.length)

    // O descarte geral do jogo (disposeMethod) descarta a ponte junto.
    const other = await setup()
    const otherEvents: string[] = []
    other.bridge.subscribeLifecycle((event) => otherEvents.push(event))
    other.bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    other.window.api.disposeAll()
    await settle()
    expect(otherEvents).toEqual(['dispose'])
    expect(errorCode(() => other.bridge.createReplica(view(1, KIND.hero, [0, 1, 0])))).toBe(
      'DETACHED',
    )
  })

  test('o jogo individual roda igual com e sem a ponte, inclusive no recomeço e depois do descarte', async () => {
    const solo = newWindow()
    solo.run()
    const { window, bridge } = await setup()
    const picture = (target: Game3dWindow) => {
      const scene = target.scene()!
      return {
        objetos: scene._objects.length,
        camera: scene.camera.position.toArray(),
        posicoes: scene._objects.map((object) => object.position.toArray()),
        giros: scene._objects.map((object) => object.rotation.toArray().slice(0, 3)),
      }
    }
    for (let frame = 0; frame < 30; frame++) {
      solo.frame()
      window.frame()
    }
    expect(picture(window)).toEqual(picture(solo))
    solo.api.restart()
    window.api.restart()
    await settle()
    for (let frame = 0; frame < 10; frame++) {
      solo.frame()
      window.frame()
    }
    expect(picture(window)).toEqual(picture(solo))
    expect(window.warnings).toEqual(solo.warnings)

    bridge.createReplica(view(1, KIND.hero, [3, 0.75, -2], { owned: true, ownerSlot: 1 }))
    bridge.createReplica(view(50, KIND.platform, [0, 1.5, 6]))
    bridge.presentEffect({
      effectId: 'pontos',
      kind: 'score',
      entityId: null,
      recipient: null,
      value: 5,
    } as never)
    for (let frame = 0; frame < 5; frame++) {
      solo.frame()
      window.frame()
    }
    expect(window.scene()!.camera.position.toArray()).not.toEqual(
      solo.scene()!.camera.position.toArray(),
    )
    bridge.dispose()
    for (let frame = 0; frame < 5; frame++) {
      solo.frame()
      window.frame()
    }
    expect(picture(window)).toEqual(picture(solo))
    window
      .scene()!
      .camera.quaternion.toArray()
      .forEach(
        (value, axis) =>
          void expect(value).toBeCloseTo(solo.scene()!.camera.quaternion.toArray()[axis]!, 12),
      )
    expect(window.hudTexts()).toEqual(solo.hudTexts())
    expect(window.hostHud()).toBe('')
    expect(window.warnings).toEqual(solo.warnings)
  })
})

describe('ponte do Jogo 3D · a câmera do projeto fica intacta', () => {
  test('projeto com câmera isométrica: a ponte acompanha o herói e devolve o modo da criança', async () => {
    const window = newWindow()
    let kid: THREE.Mesh | null = null
    const { bridge } = await setup({ window, run: false })
    window.api.runProject(() => {
      const scene = window.api.createScene('palco')
      kid = window.api.createBox(scene, { size: 1 })
      window.api.cameraMode(scene, 'isometrica', kid!)
      window.api.animate(scene, () => {})
    })
    await settle()
    const scene = window.scene()! as unknown as {
      camera: THREE.Camera
      _cameraMode: string
      _camDistance?: unknown
    }
    window.frame()
    const projectCamera = scene.camera
    const own = bridge.createReplica(
      view(1, KIND.hero, [3, 0.75, -2], { owned: true, ownerSlot: 1 }),
    )
    window.frame()
    expect(scene.camera.position.toArray()).toEqual([3, 4.75, 5])
    expect(scene._cameraMode).toBe('isometric')
    expect(scene.camera === projectCamera).toBe(true)
    expect(scene._camDistance === undefined).toBe(true)
    bridge.removeReplica(own)
    window.frame()
    const before = scene.camera.position.clone()
    window.api.setPosition(kid!, 6, 0, 6)
    window.frame()
    // A câmera isométrica do projeto volta a seguir o objeto da criança.
    expect(scene.camera.position.equals(before)).toBe(false)
    expect(scene._cameraMode).toBe('isometric')
  })

  test('segunda cena com a primeira viva: a câmera da primeira é devolvida ao projeto', async () => {
    const { window, bridge } = await setup()
    const first = window.scene()!
    const pose = first.camera.position.toArray()
    bridge.createReplica(view(1, KIND.hero, [3, 0.75, -2], { owned: true, ownerSlot: 1 }))
    window.frame()
    expect(first.camera.position.toArray()).toEqual([3, 4.75, 5])
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    // O projeto abre outra cena em tela cheia; a primeira continua viva.
    const second = window.api.createFullscreenScene('#000000')
    await settle()
    expect(first._disposed).toBe(false)
    expect(window.scene() === second).toBe(true)
    expect(events).toEqual(['restart'])
    window.frame()
    expect(first.camera.position.toArray()).toEqual(pose)
    // A segunda some: a primeira volta a ser a vigente, com a câmera do projeto.
    window.api.dispose(second)
    await settle()
    expect(window.scene() === first).toBe(true)
    expect(events).toEqual(['restart', 'restart'])
    window.frame()
    expect(first.camera.position.toArray()).toEqual(pose)
    expect((first as unknown as { _cameraMode: string })._cameraMode).toBe('manual')
  })
})

describe('MP-36 · revisão da integração', () => {
  test('GLB e reserva conservam o tamanho autorizado acima do limite didático dos modelos', async () => {
    const checked = validateRules(RULES)
    if (!checked.ok) throw new Error('Regras inválidas.')
    const rules = {
      ...checked.value,
      assets: checked.value.assets.map((asset) =>
        asset.kind === 'sphere' && asset.id === 'coin-shape' ? { ...asset, radius: 150 } : asset,
      ),
    }
    const { window, bridge } = await setup({ rules })
    window.holdModels()
    try {
      bridge.createReplica(view(21, KIND.coin, [0, 0, 0]))
      const root = lastRoot(window)
      const size = () => new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3())
      expect(Math.max(...size().toArray())).toBeCloseTo(300, 2)
      await window.releaseModels()
      expect(root.children[0]?.userData.sz.modelLoaded).toBe(true)
      expect(Math.max(...size().toArray())).toBeCloseTo(300, 2)
    } finally {
      bridge.dispose()
      window.api.disposeAll()
    }
  })
  test('descarte é terminal antes de avisar observadores que podem pedir o mesmo descarte', async () => {
    const { window, bridge } = await setup()
    bridge.createReplica(view(1, KIND.hero, [1, 1, 1]))
    let notices = 0
    bridge.subscribeLifecycle((event) => {
      if (event === 'dispose' && ++notices < 3) bridge.dispose()
    })
    bridge.dispose()
    expect(notices).toBe(1)
    expect(replicaCount(window)).toBe(0)
    window.api.disposeAll()
  })

  test('uma réplica com quaternion inválido não fica registrada nem consome a camada', async () => {
    const { window, bridge } = await setup()
    try {
      expect(() =>
        bridge.createReplica(
          view(1, KIND.hero, [1, 1, 1], {
            rotation: [0, 0, 0, 0],
          }),
        ),
      ).toThrow()
      expect(bridge.findBoundEntity(1)).toBeNull()
      expect(replicaCount(window)).toBe(0)
    } finally {
      bridge.dispose()
      window.api.disposeAll()
    }
  })

  test('falha no HUD não impede retirar os listeners e a camada da ponte', async () => {
    const window = newWindow()
    window.run()
    await settle()
    const baseline = window.listenerCount()
    const failure = new Error('injected HUD failure')
    const bridge = createGame3dRuntimeBridge({
      api: window.api,
      events: window.events,
      rules: RULES,
      appearance: GAME_3D_APPEARANCE,
      descriptor: GAME_3D_PRESENTATION,
      controls: simulatorControls(RULES),
      approvedAsset: () => false,
      hud: () => {
        throw failure
      },
      reportError: () => {},
    })
    bridge.createReplica(view(1, KIND.hero, [1, 1, 1]))
    let error: unknown
    try {
      bridge.dispose()
    } catch (caught) {
      error = caught
    }
    try {
      expect(error).toBeInstanceOf(AggregateError)
      expect(window.listenerCount()).toBe(baseline)
      expect(layerGroup(window)).toBeNull()
    } finally {
      window.api.disposeAll()
    }
  })
})

describe('ponte do Jogo 3D · antes da primeira cena (Etapa 3.2)', () => {
  test('a réplica pedida antes da cena nasce nela com o mesmo handle, sem aviso de recomeço', async () => {
    const window = newWindow()
    const { bridge } = await setup({ window, run: false })
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(bridge.findBoundEntity(1)).toBe(handle)
    bridge.applyReplica(handle, view(1, KIND.hero, [2, 1, 0]))
    expect(errorCode(() => bridge.createReplica(view(1, KIND.hero, [0, 1, 0])))).toBe(
      'ENTITY_ALREADY_BOUND',
    )
    const other = bridge.createReplica(view(2, KIND.hero, [5, 1, 0]))
    bridge.removeReplica(other)
    expect(bridge.findBoundEntity(2)).toBeNull()
    window.run()
    await settle()
    expect(events).toEqual([])
    expect(replicaCount(window)).toBe(1)
    expect(lastRoot(window).position.toArray()).toEqual([2, 1, 0])
    expect(bridge.findBoundEntity(1)).toBe(handle)
    bridge.applyReplica(handle, view(1, KIND.hero, [3, 1, 0]))
    expect(lastRoot(window).position.toArray()).toEqual([3, 1, 0])
    window.api.disposeAll()
  })
})
