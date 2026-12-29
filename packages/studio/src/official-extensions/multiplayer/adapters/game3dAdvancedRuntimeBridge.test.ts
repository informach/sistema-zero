/**
 * Ponte do Jogo 3D Avançado com o runtime REAL numa janela falsa (MP-37), só pelas APIs oficiais.
 *
 * Estes testes provam CENA e TRANSFORMAÇÕES: objetos do motor, pose, quaternion, escala, moldes,
 * recursos, estado de apresentação, entrada, câmera e ciclo de vida. Nada aqui renderiza: o
 * `WebGLRenderer` é falso e os pixels são conferidos no Chromium
 * (`e2e/multiplayer-adapter-game3d-advanced.spec.ts`).
 */
import { describe, expect, test } from 'bun:test'
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import * as THREE from 'three'
import {
  type AuthorizedEntityView,
  type LocalEntityHandle,
  PresentationError,
  type RuntimeLifecycleEvent,
} from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import { touchEvents } from './__fixtures__/engineTouch'
import {
  GAME_3D_ADVANCED_APPEARANCE,
  GAME_3D_ADVANCED_REACTIONS,
  OTHER_COLOR,
  OWN_COLOR,
} from './__fixtures__/game3dAdvanced/appearance'
import { createKitWindow, type KitWindow, settle } from './__fixtures__/game3dAdvanced/kitWindow'
import { game3dAdvancedRules, ADVANCED_KIND as KIND } from './__fixtures__/game3dAdvanced/rules'
import { engineTouchButtons } from './engineTouchInput'
import { fitMoldToShape, GAME_3D_ADVANCED_PRESENTATION } from './game3dAdvancedPresentation'
import {
  createGame3dAdvancedRuntimeBridge,
  type Game3dAdvancedReplicaAppearance,
  type Game3dAdvancedRuntimeHost,
} from './game3dAdvancedRuntimeBridge'
import { game3dReplicaShapes } from './game3dPresentation'

const RULES = game3dAdvancedRules('competitive-action')
const SHAPES = game3dReplicaShapes(RULES)
const BROKEN_GLB = {
  kind: 'model3d' as const,
  dataUrl: 'data:model/gltf-binary;base64,Z2xURgIAAAAMAAAA',
}

interface Setup {
  window: KitWindow
  bridge: Game3dAdvancedRuntimeHost
  reported: unknown[]
  events: RuntimeLifecycleEvent[]
  inputs: PlayerInput[]
}

async function setup(
  options: {
    appearance?: readonly Game3dAdvancedReplicaAppearance[]
    camera?: 'follow-own' | 'project'
    window?: KitWindow
    loaded?: boolean
    rules?: typeof RULES
  } = {},
): Promise<Setup> {
  const window = options.window ?? createKitWindow()
  const reported: unknown[] = []
  const bridge = createGame3dAdvancedRuntimeBridge({
    api: window.api,
    events: window.events,
    rules: options.rules ?? RULES,
    appearance: options.appearance ?? GAME_3D_ADVANCED_APPEARANCE,
    reactions: GAME_3D_ADVANCED_REACTIONS,
    descriptor: GAME_3D_ADVANCED_PRESENTATION,
    controls: simulatorControls(RULES),
    ...(options.camera ? { camera: options.camera } : {}),
    hud: window.hud,
    reportError: (error) => reported.push(error),
  })
  const events: RuntimeLifecycleEvent[] = []
  const inputs: PlayerInput[] = []
  bridge.subscribeLifecycle((event) => events.push(event))
  bridge.subscribeInput((input) => inputs.push(input))
  window.run()
  await settle()
  if (options.loaded !== false) await window.loaded()
  // O primeiro aviso (a cena nasceu) já passou: os testes contam só o que vem depois.
  events.length = 0
  return { window, bridge, reported, events, inputs }
}

function view(
  entityId: number,
  kind: number,
  position: readonly [number, number, number],
  extra: {
    rotation?: readonly [number, number, number, number]
    owned?: boolean
    ownerSlot?: number | null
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

function layerGroup(window: KitWindow): THREE.Object3D | null {
  return window.api.currentScene()?.scene.getObjectByName('sz-apresentacao') ?? null
}
function lastRoot(window: KitWindow): THREE.Object3D {
  const root = layerGroup(window)?.children.at(-1)
  if (!root) throw new Error('nenhuma réplica na cena')
  return root
}
const replicaCount = (window: KitWindow) => layerGroup(window)?.children.length ?? 0
const codeOf = (error: unknown) => (error instanceof PresentationError ? error.code : String(error))
function codeThrown(work: () => unknown): string {
  try {
    work()
  } catch (error) {
    return codeOf(error)
  }
  return 'ok'
}
function meshes(root: THREE.Object3D) {
  const out: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = []
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) out.push(node as never)
  })
  return out
}
/** A instância do molde dentro da raiz da réplica (o primeiro filho da raiz). */
const bodyOf = (root: THREE.Object3D) => root.children[0]!
const yaw = (degrees: number) => {
  const half = (degrees * Math.PI) / 360
  return [0, Math.sin(half), 0, Math.cos(half)] as const
}
const HERO_HIT = { 'field.vida': 3, 'field.estado': 0 }

describe('ponte do Jogo 3D Avançado · cena e transformações (sem renderização)', () => {
  test('pose do kernel na raiz; molde encaixado no collider pela caixa declarada; primitivas pela forma', async () => {
    const { window, bridge } = await setup()
    const q = Float32Array.from(yaw(35))
    bridge.createReplica(
      view(1, KIND.hero, [1, 2, 3], { rotation: [q[0]!, q[1]!, q[2]!, q[3]!], fields: HERO_HIT }),
    )
    const hero = lastRoot(window)
    expect(hero.position.toArray()).toEqual([1, 2, 3])
    // O giro de 32 bits do kernel entra exato.
    expect([...hero.quaternion.toArray()]).toEqual([...q])
    const layer = window.api.createPresentationLayer(window.api.currentScene()!)!
    const fit = fitMoldToShape(layer.moldBox('heroi')!, SHAPES[KIND.hero]!)
    layer.dispose()
    expect(bodyOf(hero).scale.toArray()).toEqual([...fit.scale])
    expect(bodyOf(hero).position.toArray()).toEqual([...fit.offset])
    // A cápsula das regras (raio 0,35, meia-altura 0,4) é a caixa 0,7 × 1,5 × 0,7.
    expect(fit.scale[0] * 0.8).toBeCloseTo(0.7, 10)
    expect(fit.scale[1] * 1.85).toBeCloseTo(1.5, 10)
    // O anel do dono: um cilindro achatado no chão da forma.
    const ring = hero.children[1]!
    expect(ring.scale.y).toBeCloseTo(0.04, 10)
    expect(ring.position.y).toBeCloseTo(-0.75 + 0.02, 10)

    bridge.createReplica(view(50, KIND.platform, [0, 1.5, 6]))
    const platform = lastRoot(window)
    expect(platform.children).toHaveLength(1)
    expect(platform.children[0]!.scale.toArray()).toEqual([3, 0.3, 3])
    expect(
      (
        platform.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
      ).material.color.getHexString(),
    ).toBe('a78bfa')
  })

  test('MP-37: a réplica do cenário do Molda não tem peça (quem desenha o cenário é o jogo)', async () => {
    // As regras como o compilador as entrega com o cenário: a definição parada com a malha, depois
    // das regras da criança.
    const scene = 'cenario-molda-0123456789abcdef-0'
    const rules = {
      ...RULES,
      entities: [
        ...(RULES.entities as Record<string, unknown>[]),
        {
          id: scene,
          owner: 'world',
          bodyKind: 'static',
          controller: 'none',
          maxInstances: 1,
          fields: [],
          colliders: [
            {
              id: 'collider-00',
              assetId: `${scene}-malha-0`,
              position: [0, 0, 0],
              rotation: [0, 0, 0, 1],
            },
          ],
        },
      ],
      assets: [
        ...(RULES.assets as Record<string, unknown>[]),
        {
          kind: 'packed-trimesh',
          id: `${scene}-malha-0`,
          vertexCount: 3,
          triangleCount: 1,
          millimetres: '0,0,0,0,0,1000,1000,0,0',
          indices: '0,1,2',
        },
      ],
    }
    const kind = (rules.entities as unknown[]).length - 1
    const { window, bridge, reported } = await setup({
      rules,
      appearance: [...GAME_3D_ADVANCED_APPEARANCE, { color: '#fbbf24' }],
    })
    const handle = bridge.createReplica(view(900, kind, [0, 0, 0]))
    const root = lastRoot(window)
    expect(root.children).toHaveLength(0)
    expect(meshes(root)).toHaveLength(0)
    bridge.applyReplica(handle, view(900, kind, [0, 0, 0]))
    bridge.removeReplica(handle)
    expect(reported).toEqual([])
  })

  test('catálogo: chave fora recusada, definição sem aparência recusada, molde inexistente vira a forma', async () => {
    const appearance = [...GAME_3D_ADVANCED_APPEARANCE]
    appearance[KIND.bullet] = { mold: 'nao-existe', color: '#123456' }
    const { window, bridge } = await setup({ appearance })
    expect(
      codeThrown(() =>
        bridge.createReplica({ ...view(9, KIND.hero, [0, 0, 0]), presentation: { kind: 0, x: 1 } }),
      ),
    ).toBe('PRESENTATION_INVALID')
    expect(codeThrown(() => bridge.createReplica(view(9, 42, [0, 0, 0])))).toBe(
      'PRESENTATION_INVALID',
    )
    expect(replicaCount(window)).toBe(0)
    bridge.createReplica(view(9, KIND.bullet, [0, 1, 0]))
    const bullet = lastRoot(window)
    expect(bullet.children[0]!.scale.toArray()).toEqual([0.4, 0.4, 0.4])
    expect(meshes(bullet)[0]!.material.color.getHexString()).toBe('123456')
  })

  test('handles: já ligado, desconhecido, de outro motor, removido duas vezes; recriar com o mesmo nome dá handle novo', async () => {
    const { window, bridge } = await setup()
    const first = bridge.createReplica(view(7, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    expect(bridge.findBoundEntity(7)).toBe(first)
    expect(codeThrown(() => bridge.createReplica(view(7, KIND.hero, [0, 1, 0])))).toBe(
      'ENTITY_ALREADY_BOUND',
    )
    expect(
      codeThrown(() =>
        bridge.applyReplica(
          { ...first, engineId: 'game-3d' } as LocalEntityHandle,
          view(7, 0, [0, 0, 0]),
        ),
      ),
    ).toBe('ENGINE_MISMATCH')
    expect(
      codeThrown(() => bridge.applyReplica({ ...first, localId: 999 }, view(7, 0, [0, 0, 0]))),
    ).toBe('UNKNOWN_HANDLE')
    bridge.removeReplica(first)
    expect(codeThrown(() => bridge.removeReplica(first))).toBe('UNKNOWN_HANDLE')
    expect(bridge.findBoundEntity(7)).toBeNull()
    // O mesmo personagem (molde "heroi", entidade 7) destruído e recriado: handle novo; o velho
    // nunca controla o novo.
    const second = bridge.createReplica(view(7, KIND.hero, [5, 1, 0], { fields: HERO_HIT }))
    expect(second.localId).not.toBe(first.localId)
    expect(codeThrown(() => bridge.applyReplica(first, view(7, KIND.hero, [9, 9, 9])))).toBe(
      'UNKNOWN_HANDLE',
    )
    expect(lastRoot(window).position.toArray()).toEqual([5, 1, 0])
    // Depois da limpeza, todo handle anterior é de outra execução.
    bridge.clear()
    expect(codeThrown(() => bridge.applyReplica(second, view(7, KIND.hero, [0, 0, 0])))).toBe(
      'STALE_HANDLE',
    )
    expect(replicaCount(window)).toBe(0)
  })

  test('quaternion inválido: a réplica não fica registrada nem gasta a camada', async () => {
    const { window, bridge } = await setup()
    for (const rotation of [
      [0, 0, 0, 0],
      [Number.NaN, 0, 0, 1],
    ] as const)
      expect(
        codeThrown(() => bridge.createReplica(view(3, KIND.hero, [0, 0, 0], { rotation }))),
      ).toBe('STATE_INVALID')
    expect(replicaCount(window)).toBe(0)
    expect(bridge.findBoundEntity(3)).toBeNull()
    const handle = bridge.createReplica(view(3, KIND.hero, [0, 0, 0], { fields: HERO_HIT }))
    expect(
      codeThrown(() =>
        bridge.applyReplica(handle, view(3, KIND.hero, [1, 1, 1], { rotation: [0, 0, 0, 0] })),
      ),
    ).toBe('STATE_INVALID')
    expect(lastRoot(window).position.toArray()).toEqual([0, 0, 0])
  })

  test('as réplicas ficam fora do jogo da criança e da física local (caminho online)', async () => {
    const { window, bridge } = await setup()
    window.api.setState('jogando')
    await settle()
    const handle = bridge.createReplica(view(1, KIND.hero, [2, 6, 2], { fields: HERO_HIT }))
    const root = lastRoot(window)
    for (let i = 0; i < 60; i++) window.frame()
    // Nada da criança alcança a réplica e nada a move: só o próximo estado do kernel.
    expect(window.api.countAlive('heroi')).toBe(0)
    expect(root.position.toArray()).toEqual([2, 6, 2])
    bridge.applyReplica(handle, view(1, KIND.hero, [3, 6, 2], { fields: HERO_HIT }))
    expect(root.position.toArray()).toEqual([3, 6, 2])
    // O jogo local da criança segue: a estrela dela nasceu e cai.
    expect(window.api.countAlive('estrela')).toBe(1)
  })

  test('estado de apresentação: toca a animação amarrada, sem os ganchos de estado da criança', async () => {
    const { window, bridge } = await setup()
    window.api.setState('jogando')
    await settle()
    const score = window.api.score()
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    const body = bodyOf(lastRoot(window))
    const anim = (
      body.userData as { szHosted: { state: string; anim: { mixer: THREE.AnimationMixer } } }
    ).szHosted
    expect(anim.state).toBe('parado')
    bridge.applyReplica(
      handle,
      view(1, KIND.hero, [0, 1, 0], { fields: { 'field.vida': 2, 'field.estado': 1 } }),
    )
    expect(anim.state).toBe('atingido')
    const time = anim.anim.mixer.time
    for (let i = 0; i < 5; i++) window.frame()
    expect(anim.anim.mixer.time).toBeGreaterThan(time)
    // O "Quando heroi entrar no estado atingido" da criança soma 100 pontos: não rodou.
    expect(window.api.score()).toBe(score)
  })

  test('acerto confirmado: a vida que desce pisca a réplica; subir não pisca', async () => {
    const { window, bridge } = await setup()
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    const root = lastRoot(window)
    const blinks = () => {
      let hidden = 0
      for (let i = 0; i < 20; i++) {
        window.frame()
        if (!root.visible) hidden++
      }
      return hidden
    }
    bridge.applyReplica(
      handle,
      view(1, KIND.hero, [0, 1, 0], { fields: { 'field.vida': 2, 'field.estado': 1 } }),
    )
    expect(blinks()).toBeGreaterThan(0)
    for (let i = 0; i < 40; i++) window.frame()
    expect(root.visible).toBe(true)
    bridge.applyReplica(
      handle,
      view(1, KIND.hero, [0, 1, 0], { fields: { 'field.vida': 3, 'field.estado': 0 } }),
    )
    expect(blinks()).toBe(0)
  })

  test('recursos: réplicas e o jogo da criança dividem o molde; remover uma não descarta o que outra usa', async () => {
    const { window, bridge } = await setup()
    window.api.setState('jogando')
    await settle()
    const a = bridge.createReplica(view(20, KIND.coin, [0, 1, 0]))
    const rootA = lastRoot(window)
    bridge.createReplica(view(21, KIND.coin, [2, 1, 0]))
    const rootB = lastRoot(window)
    const shared = meshes(rootA)
    expect(shared.length).toBeGreaterThan(0)
    for (const [index, mesh] of shared.entries()) {
      expect(meshes(rootB)[index]!.geometry).toBe(mesh.geometry)
      expect(meshes(rootB)[index]!.material).toBe(mesh.material)
    }
    let disposals = 0
    for (const mesh of shared) {
      mesh.geometry.addEventListener('dispose', () => disposals++)
      mesh.material.addEventListener('dispose', () => disposals++)
    }
    bridge.removeReplica(a)
    expect(disposals).toBe(0)
    expect(meshes(rootB).length).toBe(shared.length)
    // Primitivas: o anel de dois heróis divide a geometria; cada um tem o seu material.
    const h1 = bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    const ring1 = lastRoot(window).children[1] as THREE.Mesh
    bridge.createReplica(view(2, KIND.hero, [3, 1, 0], { fields: HERO_HIT }))
    const ring2 = lastRoot(window).children[1] as THREE.Mesh
    expect(ring1.geometry).toBe(ring2.geometry)
    expect(ring1.material).not.toBe(ring2.material)
    let ringGeometry = 0
    let ringMaterial = 0
    ring1.geometry.addEventListener('dispose', () => ringGeometry++)
    ;(ring1.material as THREE.Material).addEventListener('dispose', () => ringMaterial++)
    bridge.removeReplica(h1)
    expect([ringGeometry, ringMaterial]).toEqual([0, 1])
  })

  test('modelo atrasado: reserva do tamanho declarado até o .glb chegar; o encaixe não muda', async () => {
    const window = createKitWindow({ holdModels: true })
    const { bridge } = await setup({ window, loaded: false })
    // O projeto ainda carrega (o começo espera os modelos), mas o mundo e a camada já existem.
    expect(window.api.state()).toBe('carregando')
    bridge.createReplica(view(20, KIND.coin, [0, 1, 0]))
    const coin = lastRoot(window)
    const body = bodyOf(coin)
    const scale = body.scale.toArray()
    const reserve = body.children[0]
    expect(meshes(body)[0]!.geometry.type).toBe('BoxGeometry')
    const removed = bridge.createReplica(view(21, KIND.coin, [3, 1, 0]))
    bridge.removeReplica(removed)
    expect(window.heldModels()).toBeGreaterThan(0)
    await window.releaseModels()
    await window.loaded()
    window.frame()
    expect(body.children[0]).not.toBe(reserve)
    expect(meshes(body).some((mesh) => mesh.geometry.type !== 'BoxGeometry')).toBe(true)
    expect(body.scale.toArray()).toEqual(scale)
    // A removida antes do modelo chegar não voltou.
    expect(replicaCount(window)).toBe(1)
  })

  test('modelo que não abre: a reserva fica, do mesmo tamanho; nada muda na colisão', async () => {
    const window = createKitWindow({ gated: [], assets3d: { moeda: BROKEN_GLB } })
    const { bridge } = await setup({ window })
    bridge.createReplica(view(20, KIND.coin, [0, 1, 0]))
    const body = bodyOf(lastRoot(window))
    for (let i = 0; i < 5; i++) window.frame()
    expect(meshes(body)[0]!.geometry.type).toBe('BoxGeometry')
    const box = window.api.createPresentationLayer(window.api.currentScene()!)!
    const fit = fitMoldToShape(box.moldBox('moeda')!, SHAPES[KIND.coin]!)
    box.dispose()
    expect(body.scale.toArray()).toEqual([...fit.scale])
  })

  test('teclado: setas e WASD andam no chão (move(x, z): frente = -z), espaço pula uma vez, Enter/E/F são os botões', async () => {
    const { window, inputs } = await setup()
    window.key('ArrowUp', 'keydown')
    window.key('KeyD', 'keydown')
    window.key('Space', 'keydown')
    window.key('Space', 'keydown', true)
    window.key('Enter', 'keydown')
    window.key('KeyE', 'keydown')
    window.key('KeyF', 'keydown')
    window.key('KeyF', 'keydown', true)
    window.key('ArrowUp', 'keyup')
    window.key('KeyD', 'keyup')
    expect(inputs.map((input) => [input.action, ...input.values])).toEqual([
      ['move', 0, -1, 0],
      ['move', 1, -1, 0],
      ['move', 1, -1, 1],
      ['fire'],
      ['restock'],
      ['zap'],
      ['move', 1, 0, 0],
      ['move', 0, 0, 0],
    ])
  })

  test('toque (MP-37): direcional, pulo e os cinco botões das regras, pelo caminho do teclado', async () => {
    const window = createKitWindow()
    const touch = touchEvents(window.events)
    const controls = simulatorControls(RULES)
    const bridge = createGame3dAdvancedRuntimeBridge({
      api: window.api,
      events: touch.events,
      rules: RULES,
      appearance: GAME_3D_ADVANCED_APPEARANCE,
      reactions: GAME_3D_ADVANCED_REACTIONS,
      descriptor: GAME_3D_ADVANCED_PRESENTATION,
      controls,
      hud: window.hud,
    })
    window.run()
    await settle()
    await window.loaded()
    expect(touch.layout()).toEqual({
      movement: true,
      jump: true,
      buttons: engineTouchButtons(Math.min(controls.buttons.length, 5)),
    })
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    touch.press('up')
    touch.press('right')
    touch.press('jump')
    for (let index = 0; index < touch.layout()!.buttons.length; index++) {
      touch.press('button', index)
      touch.release('button', index)
    }
    touch.release('up')
    touch.release('right')
    expect(inputs.map((input) => [input.action, ...input.values])).toEqual([
      ['move', 0, -1, 0],
      ['move', 1, -1, 0],
      ['move', 1, -1, 1],
      ...controls.buttons.slice(0, 5).map((action) => [action]),
      ['move', 1, 0, 0],
      ['move', 0, 0, 0],
    ])
    // Na pausa de quem hospeda, o toque não manda nada.
    window.api.pause()
    await settle()
    const count = inputs.length
    touch.press('left')
    touch.press('button', 0)
    expect(inputs.length).toBe(count)
    bridge.dispose()
    expect(touch.unsubscribed()).toBe(1)
    window.api.disposeAll()
  })

  test('pausa do runtime: a ponte solta as teclas, avisa uma vez e ignora o teclado até retomar', async () => {
    const { window, events, inputs } = await setup()
    window.key('KeyA', 'keydown')
    window.api.pause()
    window.api.pause()
    await settle()
    expect(events).toEqual(['stop'])
    expect(inputs.at(-1)?.values).toEqual([0, 0, 0])
    const count = inputs.length
    window.key('KeyW', 'keydown')
    window.key('Enter', 'keydown')
    expect(inputs.length).toBe(count)
    window.api.resume()
    await settle()
    window.key('KeyW', 'keydown')
    expect(inputs.at(-1)?.values).toEqual([0, -1, 0])
  })

  test('câmera: segue só o próprio herói por cima do modo da criança e devolve a pose', async () => {
    const { window, bridge } = await setup()
    window.frame()
    const camera = window.renderer()?.camera
    if (!camera) throw new Error('sem câmera')
    const before = camera.position.clone()
    bridge.createReplica(view(2, KIND.hero, [5, 1, 5], { fields: HERO_HIT }))
    window.frame()
    expect(camera.position.toArray()).toEqual(before.toArray())
    const own = bridge.createReplica(
      view(1, KIND.hero, [1, 1, 1], { owned: true, fields: HERO_HIT }),
    )
    window.frame()
    expect(camera.position.toArray()).toEqual([1, 5, 8])
    // Deixou de ser do jogador: o enquadramento da criança volta.
    bridge.applyReplica(own, view(1, KIND.hero, [1, 1, 1], { owned: false, fields: HERO_HIT }))
    expect(camera.position.toArray()).toEqual(before.toArray())

    const project = await setup({ camera: 'project' })
    project.window.frame()
    const projectCamera = project.window.renderer()!.camera!
    const kept = projectCamera.position.clone()
    project.bridge.createReplica(view(1, KIND.hero, [1, 1, 1], { owned: true, fields: HERO_HIT }))
    project.window.frame()
    expect(projectCamera.position.toArray()).toEqual(kept.toArray())
  })

  test('efeitos: placar na camada do anfitrião, reação aprovada, respawn pisca e treme só o próprio', async () => {
    const { window, bridge } = await setup()
    const effect = (kind: string, value: unknown, entityId: number | null = null) =>
      bridge.presentEffect({
        effectId: `${kind}:${entityId}`,
        tick: 1,
        seatEpoch: 1,
        recipient: null,
        kind,
        subjectId: null,
        entityId,
        entityGeneration: entityId === null ? null : 1,
        value,
      } as never)
    effect('score', 3)
    expect(window.hostHud()).toBe('Pontos: 3')
    effect('reaction', { kind: 'choice', id: 1 })
    expect(window.hostHud()).toBe('Acerto de bala!')
    effect('turn', { kind: 'player-ref', slot: 2 })
    expect(window.hostHud()).toBe('Vez do Jogador 2')
    bridge.createReplica(view(2, KIND.hero, [5, 1, 5], { fields: HERO_HIT }))
    effect('teleport', null, 2)
    expect(window.shakes()).toBe(0)
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { owned: true, fields: HERO_HIT }))
    const own = lastRoot(window)
    effect('teleport', null, 1)
    expect(window.shakes()).toBe(1)
    let hidden = 0
    for (let i = 0; i < 10; i++) {
      window.frame()
      if (!own.visible) hidden++
    }
    expect(hidden).toBeGreaterThan(0)
    effect('result', null)
    expect(window.hostHud()).toBe('Fim da partida')
  })

  test('partida nova (da criança ou de quem hospeda): um aviso de recomeço; handles velhos recusados', async () => {
    const { window, bridge, events } = await setup()
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    window.api.setState('jogando')
    // Até o aviso chegar, nada vai para a cena que saiu.
    expect(codeThrown(() => bridge.applyReplica(handle, view(1, KIND.hero, [1, 1, 1])))).toBe(
      'STALE_HANDLE',
    )
    expect(bridge.findBoundEntity(1)).toBeNull()
    await settle()
    expect(events).toEqual(['restart'])
    expect(codeThrown(() => bridge.applyReplica(handle, view(1, KIND.hero, [1, 1, 1])))).toBe(
      'STALE_HANDLE',
    )
    expect(replicaCount(window)).toBe(0)
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    window.api.restart()
    await settle()
    expect(events).toEqual(['restart', 'restart'])
    expect(replicaCount(window)).toBe(0)
    // Uma receita nova também é uma cena nova.
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    window.run()
    await settle()
    expect(events).toEqual(['restart', 'restart', 'restart'])
  })

  test('erro de um assinante não para os outros nem vira erro do jogo da criança', async () => {
    const { window, bridge, reported } = await setup()
    const seen: string[] = []
    bridge.subscribeLifecycle(() => {
      throw new Error('assinante quebrado')
    })
    bridge.subscribeLifecycle((event) => seen.push(event))
    window.api.pause()
    await settle()
    expect(seen).toEqual(['stop'])
    expect(reported).toHaveLength(1)
    expect(window.warnings.filter((line) => line.includes('Ao iniciar'))).toEqual([])
  })

  test('clear, dispose e o descarte do runtime: réplicas saem, listeners voltam aos do jogo', async () => {
    const baseline = createKitWindow()
    baseline.run()
    await baseline.loaded()
    const { window, bridge, events } = await setup()
    expect(window.listenerCount()).toBe(baseline.listenerCount() + 4)
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { owned: true, fields: HERO_HIT }))
    window.hud('Pontos: 1')
    bridge.clear()
    expect(replicaCount(window)).toBe(0)
    expect(window.hostHud()).toBe('')
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    window.api.disposeAll()
    await settle()
    expect(events).toEqual(['dispose'])
    expect(window.listenerCount()).toBe(baseline.listenerCount())
    expect(codeThrown(() => bridge.findBoundEntity(1))).toBe('DETACHED')
    bridge.dispose()
    baseline.api.disposeAll()
  })

  test('o jogo individual roda igual com e sem a ponte', async () => {
    const solo = createKitWindow()
    solo.run()
    await solo.loaded()
    const { window, bridge } = await setup()
    for (const kit of [solo, window]) kit.api.setState('jogando')
    await settle()
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { owned: true, fields: HERO_HIT }))
    for (let i = 0; i < 30; i++) {
      solo.frame()
      window.frame()
    }
    const stars = (kit: KitWindow) => {
      const out: number[][] = []
      kit.api.forEachAlive('estrela', (e) =>
        out.push(['x', 'y', 'z'].map((a) => kit.api.posOf(e, a))),
      )
      return out
    }
    expect(stars(window)).toEqual(stars(solo))
    expect(window.api.score()).toBe(solo.api.score())
    solo.api.disposeAll()
  })
})

describe('ponte do Jogo 3D Avançado · cores da identidade Kids', () => {
  test('o próprio jogador em amarelo e os outros em azul, no anel do dono', async () => {
    const { window, bridge } = await setup()
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { owned: true, fields: HERO_HIT }))
    const own = lastRoot(window).children[1] as THREE.Mesh<
      THREE.BufferGeometry,
      THREE.MeshStandardMaterial
    >
    bridge.createReplica(view(2, KIND.hero, [3, 1, 0], { fields: HERO_HIT }))
    const other = lastRoot(window).children[1] as THREE.Mesh<
      THREE.BufferGeometry,
      THREE.MeshStandardMaterial
    >
    expect(`#${own.material.color.getHexString()}`).toBe(OWN_COLOR)
    expect(`#${other.material.color.getHexString()}`).toBe(OTHER_COLOR)
  })
})

describe('ponte do Jogo 3D Avançado · revisão', () => {
  test('aviso atrasado da cena que a ponte já adotou não vira outro recomeço nem invalida handles', async () => {
    const window = createKitWindow()
    window.run()
    await window.loaded()
    // A partida nova troca a cena agora; o aviso sai numa microtarefa, depois da ponte nascer.
    window.api.setState('jogando')
    const bridge = createGame3dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      rules: RULES,
      appearance: GAME_3D_ADVANCED_APPEARANCE,
      descriptor: GAME_3D_ADVANCED_PRESENTATION,
      controls: simulatorControls(RULES),
      hud: window.hud,
    })
    const events: RuntimeLifecycleEvent[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    await settle()
    expect(events).toEqual([])
    expect(bridge.findBoundEntity(1)).toBe(handle)
    expect(replicaCount(window)).toBe(1)
    bridge.dispose()
    window.api.disposeAll()
  })
})

describe('ponte do Jogo 3D Avançado · revisão independente', () => {
  test('sem instância do molde (orçamento de modelos ou clone que falha), a réplica usa a forma das regras', async () => {
    const { window, bridge } = await setup()
    const original = THREE.Group.prototype.clone
    THREE.Group.prototype.clone = () => {
      throw new Error('clone quebrado')
    }
    let handle: LocalEntityHandle
    try {
      handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { fields: HERO_HIT }))
    } finally {
      THREE.Group.prototype.clone = original
    }
    expect(bridge.findBoundEntity(1)).toBe(handle)
    const root = lastRoot(window)
    // A cápsula das regras no lugar do molde, e o anel do dono continua.
    expect(meshes(root).map((mesh) => mesh.geometry.type)).toEqual([
      'CapsuleGeometry',
      'CylinderGeometry',
    ])
    bridge.applyReplica(handle, view(1, KIND.hero, [2, 1, 0], { fields: HERO_HIT }))
    expect(root.position.toArray()).toEqual([2, 1, 0])
  })
})

describe('ponte do Jogo 3D Avançado · anfitrião da partida (Etapa 3.3)', () => {
  test('parar e retomar pela partida: só a entrada, sem pausar o jogo; recomeçar pelo runtime', async () => {
    const { window, bridge, events, inputs } = await setup()
    window.api.setState('jogando')
    await settle()
    events.length = 0
    window.key('KeyA', 'keydown')
    bridge.stop()
    bridge.stop()
    expect(events).toEqual(['stop'])
    expect(window.api.isPaused()).toBe(false)
    window.key('KeyW', 'keydown')
    expect(inputs.at(-1)?.values).toEqual([0, 0, 0])
    const stoppedAt = inputs.length
    bridge.resume()
    window.key('KeyW', 'keyup')
    window.key('KeyW', 'keydown')
    expect(inputs.length).toBeGreaterThan(stoppedAt)
    // Com o jogo pausado pelo anfitrião do runtime, retomar a partida não solta a entrada.
    window.api.pause()
    await settle()
    bridge.resume()
    const pausedAt = inputs.length
    window.key('KeyD', 'keydown')
    expect(inputs).toHaveLength(pausedAt)
    window.api.resume()
    await settle()
    // E o contrário: a retomada do runtime não desfaz uma parada que veio da partida.
    bridge.stop()
    window.api.pause()
    window.api.resume()
    await settle()
    const count = inputs.length
    window.key('KeyD', 'keyup')
    window.key('KeyS', 'keydown')
    expect(inputs).toHaveLength(count)
    bridge.resume()
    window.key('KeyS', 'keyup')
    window.key('KeyS', 'keydown')
    expect(inputs.length).toBeGreaterThan(count)
    // Recomeçar é a partida nova do próprio runtime: a ponte avisa `restart` pela cena nova.
    events.length = 0
    bridge.restart()
    await settle()
    expect(events.at(-1)).toBe('restart')
    bridge.dispose()
    window.api.disposeAll()
  })
})

describe('ponte do Jogo 3D Avançado · antes da primeira cena (Etapa 3.3)', () => {
  test('a réplica pedida antes da cena nasce nela com o mesmo handle, sem aviso de recomeço', async () => {
    const window = createKitWindow()
    const bridge = createGame3dAdvancedRuntimeBridge({
      api: window.api,
      events: window.events,
      rules: RULES,
      appearance: GAME_3D_ADVANCED_APPEARANCE,
      reactions: GAME_3D_ADVANCED_REACTIONS,
      descriptor: GAME_3D_ADVANCED_PRESENTATION,
      controls: simulatorControls(RULES),
      hud: window.hud,
    })
    const events: RuntimeLifecycleEvent[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(bridge.findBoundEntity(1)).toBe(handle)
    bridge.applyReplica(handle, view(1, KIND.hero, [2, 1, 0]))
    expect(codeThrown(() => bridge.createReplica(view(1, KIND.hero, [0, 1, 0])))).toBe(
      'ENTITY_ALREADY_BOUND',
    )
    const other = bridge.createReplica(view(2, KIND.hero, [5, 1, 0]))
    bridge.removeReplica(other)
    expect(bridge.findBoundEntity(2)).toBeNull()
    // O placar já vale antes da cena (é a camada de texto de quem hospeda).
    bridge.presentEffect({ kind: 'score', value: 3 } as never)
    expect(window.hostHud()).toContain('3')
    window.run()
    await settle()
    expect(events).toEqual([])
    expect(replicaCount(window)).toBe(1)
    expect(lastRoot(window).position.toArray()).toEqual([2, 1, 0])
    expect(bridge.findBoundEntity(1)).toBe(handle)
    bridge.applyReplica(handle, view(1, KIND.hero, [3, 1, 0]))
    expect(lastRoot(window).position.toArray()).toEqual([3, 1, 0])
    bridge.dispose()
    window.api.disposeAll()
  })
})
