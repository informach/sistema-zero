/**
 * Ponte do Jogo 3D com o runtime REAL numa janela falsa (MP-36).
 *
 * Estes testes provam CENA e TRANSFORMAÇÕES: objetos do motor, posição, quaternion, escala,
 * recursos, entrada, câmera e ciclo de vida. Nada aqui renderiza: o `WebGLRenderer` é falso e os
 * pixels são conferidos no Chromium (`e2e/multiplayer-adapter-game3d.spec.ts`).
 */
import { describe, expect, test } from 'bun:test'
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import * as THREE from 'three'
import { makeAnimatedGlb } from '../../__tests__/three3d/assetFixtures'
import { type AuthorizedEntityView, PresentationError } from '../adapter-runtime-contract'
import { simulatorControls } from '../simulator/rulesControls'
import {
  GAME_3D_APPEARANCE,
  KIND,
  OTHER_HERO_COLOR,
  OWN_HERO_COLOR,
} from './__fixtures__/game3d/appearance'
import { createGame3dWindow, type Game3dWindow, settle } from './__fixtures__/game3d/game3dWindow'
import { game3dRules } from './__fixtures__/game3d/rules'
import { GAME_3D_PRESENTATION } from './game3dPresentation'
import {
  createGame3dRuntimeBridge,
  type Game3dReplicaAppearance,
  type Game3dRuntimeHost,
} from './game3dRuntimeBridge'

const RULES = game3dRules('competitive-action')
const MODELS = {
  moeda: { kind: 'model3d' as const, dataUrl: makeAnimatedGlb('moeda') },
  quebrado: { kind: 'model3d' as const, dataUrl: 'data:model/gltf-binary;base64,Z2xURgIAAAAMAAAA' },
}
const IMAGES = { grama: 'data:image/png;base64,iVBORw0KGgo=' }

interface Setup {
  window: Game3dWindow
  bridge: Game3dRuntimeHost
  rejected: string[]
}

function setup(
  options: {
    appearance?: readonly Game3dReplicaAppearance[]
    camera?: 'follow-own' | 'project'
    wrap?: boolean
    window?: Game3dWindow
  } = {},
): Setup {
  const window = options.window ?? createGame3dWindow(MODELS, IMAGES)
  const rejected: string[] = []
  const bridge = createGame3dRuntimeBridge({
    api: window.api,
    events: window.events,
    world: () => window.scene(),
    rules: RULES,
    appearance: options.appearance ?? GAME_3D_APPEARANCE,
    descriptor: GAME_3D_PRESENTATION,
    controls: simulatorControls(RULES),
    approvedAsset: (kind, name) => {
      const ok = kind === 'model3d' ? name in MODELS : name in IMAGES
      if (!ok) rejected.push(`${kind}:${name}`)
      return ok
    },
    ...(options.camera ? { camera: options.camera } : {}),
  })
  window.run(options.wrap === false ? undefined : bridge.projectFactory)
  return { window, bridge, rejected }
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

/** O objeto-raiz da réplica: o último modelo do motor na cena. */
function lastRoot(window: Game3dWindow): THREE.Object3D {
  const models = window.scene()?._models ?? []
  const root = models.at(-1)
  if (!root) throw new Error('nenhuma réplica na cena')
  return root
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
  test('posição e quaternion do kernel na raiz; tamanho das peças pelos colliders das regras', () => {
    const { window, bridge } = setup()
    const turn = [0, Math.sin(Math.PI / 8), 0, Math.cos(Math.PI / 8)] as const
    bridge.createReplica(view(1, KIND.hero, [1.5, 0.75, -2], { rotation: turn }))
    const hero = lastRoot(window)
    expect(hero.parent === window.scene()!.scene).toBe(true)
    expect(hero.position.toArray()).toEqual([1.5, 0.75, -2])
    expect(hero.quaternion.toArray()).toEqual([...turn])
    // Cápsula 0,4 + 0,35 de raio: um cilindro de 0,7 × 1,5 × 0,7, sem escala na raiz.
    expect(hero.scale.toArray()).toEqual([1, 1, 1])
    const capsule = hero.children[0]!
    expect(capsule.scale.toArray()).toEqual([0.7, 1.5, 0.7])
    expect((capsule as THREE.Mesh).geometry).toBeInstanceOf(THREE.CylinderGeometry)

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

    // Uma mudança de estado só move: as peças e o tamanho não mudam.
    const handle = bridge.findBoundEntity(1)!
    bridge.applyReplica(handle, view(1, KIND.hero, [2, 3, 4], { rotation: [0, 0, 0, 1] }))
    expect(hero.position.toArray()).toEqual([2, 3, 4])
    expect(hero.quaternion.toArray()).toEqual([0, 0, 0, 1])
    expect(capsule.scale.toArray()).toEqual([0.7, 1.5, 0.7])
    expect(window.warnings).toEqual([])
  })

  test('catálogo: chave fora recusada, definição sem aparência recusada, dono pintado, campo esconde', () => {
    const appearance = GAME_3D_APPEARANCE.map((item, index) =>
      index === KIND.coin ? { ...item, model: null, hiddenWhen: 'field.taken' } : item,
    )
    const { window, bridge } = setup({ appearance })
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
    // Trocar de dono troca a cor.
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

  test('handles: já ligado, desconhecido, de outro motor, removido duas vezes e procura por entidade', () => {
    const { window, bridge } = setup()
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(bridge.findBoundEntity(1) === handle).toBe(true)
    expect(bridge.findBoundEntity(2)).toBeNull()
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
    const before = window.scene()!._models!.length
    bridge.removeReplica(handle)
    expect(window.scene()!._models!.length).toBe(before - 1)
    expect(errorCode(() => bridge.removeReplica(handle))).toBe('UNKNOWN_HANDLE')
    expect(bridge.findBoundEntity(1)).toBeNull()
    // A entidade pode voltar (outra geração no kernel): nova réplica, handle novo.
    const again = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(again.localId).not.toBe(handle.localId)
  })

  test('recursos: remover uma réplica não descarta geometria, material nem textura de outra', () => {
    const appearance = GAME_3D_APPEARANCE.map((item, index) =>
      index === KIND.spikes ? { ...item, texture: 'grama' } : item,
    )
    const { window, bridge } = setup({ appearance })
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
      ._objects.find(
        (object) =>
          object !== meshA &&
          object !== meshB &&
          (object as THREE.Mesh).geometry === meshA.geometry,
      )
    expect(kidBox).toBeDefined()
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
    // O cata-vento do jogo ainda usa a caixa; a textura é do cache do documento.
    expect([...disposed].sort()).toEqual(['material A', 'material B'])
    expect(kidBox!.parent === window.scene()!.scene).toBe(true)
  })

  test('recursos do GLB: duas moedas com o mesmo modelo; remover uma mantém a da outra', async () => {
    const { window, bridge } = setup()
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
    const { window, bridge } = setup()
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
    expect(window.scene()!._objects.includes(earlyPart)).toBe(false)
    expect(window.warnings).toEqual([])
  })

  test('placeholder aprovado: GLB que falha fica no cubo de reserva do tamanho das regras', async () => {
    const appearance = GAME_3D_APPEARANCE.map((item, index) =>
      index === KIND.coin ? { ...item, model: 'quebrado' } : item,
    )
    const { window, bridge } = setup({ appearance })
    const handle = bridge.createReplica(view(20, KIND.coin, [1, 0.75, 2]))
    const root = lastRoot(window)
    const part = root.children[0] as THREE.Mesh
    await window.releaseModels()
    expect(part.userData.sz.modelLoaded).toBe(false)
    // A moeda tem raio 0,4: o cubo de reserva tem 0,8 de lado, centrado na entidade.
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
    const { window, bridge, rejected } = setup({ appearance })
    bridge.createReplica(view(20, KIND.coin, [0, 1, 0]))
    const part = lastRoot(window).children[0] as THREE.Mesh
    await settle(12)
    expect(rejected).toEqual(['model3d:de-outro-projeto'])
    expect(part.geometry).toBeInstanceOf(THREE.SphereGeometry)
    expect(part.scale.toArray()).toEqual([0.8, 0.8, 0.8])
    expect(window.heldModels()).toBe(0)
  })

  test('teclado: setas e WASD andam no chão (frente = -z), espaço pula uma vez, Enter e E são botões', () => {
    const { window, bridge } = setup()
    const inputs: PlayerInput[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    const sent = () => inputs.splice(0).map(({ action, values }) => [action, [...values]])
    window.key('ArrowRight', 'keydown')
    window.key('ArrowRight', 'keydown', true) // repetição do sistema: nada novo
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
    // As regras competitivas têm um botão só (`restock`): E não tem ação.
    expect(sent()).toEqual([['restock', []]])
    // A tecla do jogo individual continua chegando ao runtime.
    window.key('ArrowLeft', 'keydown')
    expect(window.api.keyDown('ArrowLeft')).toBe(true)
    const late: PlayerInput[] = []
    bridge.subscribeInput((input) => late.push(input))
    expect(late.map(({ action, values }) => [action, [...values]])).toEqual([['move', [-1, 0, 0]]])
  })

  test('pausa: stop solta as teclas, avisa e ignora o teclado até resume', () => {
    const { window, bridge } = setup()
    const inputs: PlayerInput[] = []
    const events: string[] = []
    bridge.subscribeInput((input) => inputs.push(input))
    bridge.subscribeLifecycle((event) => events.push(event))
    window.key('ArrowLeft', 'keydown')
    bridge.stop()
    window.key('ArrowUp', 'keydown')
    bridge.stop()
    expect(events).toEqual(['stop'])
    expect(inputs.map(({ values }) => [...values])).toEqual([
      [-1, 0, 0],
      [0, 0, 0],
    ])
    bridge.resume()
    window.key('ArrowUp', 'keydown')
    expect(inputs.at(-1)!.values).toEqual([0, -1, 0])
  })

  test('câmera local: acompanha só o próprio herói; no modo do projeto, não mexe', () => {
    const { window, bridge } = setup()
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

    const project = setup({ camera: 'project' })
    project.window.frame()
    const before = project.window.scene()!.camera.position.toArray()
    project.bridge.createReplica(view(1, KIND.hero, [3, 0.75, -2], { owned: true, ownerSlot: 1 }))
    project.window.frame()
    expect(project.window.scene()!.camera.position.toArray()).toEqual(before)
  })

  test('efeitos: placar no HUD (volta depois do recomeço) e tremor só no respawn do próprio herói', async () => {
    const { window, bridge } = setup()
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0], { owned: true, ownerSlot: 1 }))
    bridge.createReplica(view(2, KIND.hero, [2, 1, 0], { ownerSlot: 2 }))
    const effect = (kind: string, entityId: number | null, value: unknown = null) =>
      ({ effectId: `${kind}-${entityId}`, kind, entityId, recipient: null, value }) as never
    bridge.presentEffect(effect('score', null, 2))
    expect(window.hudTexts()).toEqual(['Pontos: 2'])
    bridge.presentEffect(effect('teleport', 2))
    expect(window.shakes()).toBe(0)
    bridge.presentEffect(effect('teleport', 1))
    expect(window.shakes()).toBe(1)
    bridge.restart()
    await settle()
    expect(window.hudTexts()).toEqual(['Pontos: 2'])
  })

  test('restart pela prévia: cena nova, handles velhos recusados, réplicas recriadas uma vez', async () => {
    const { window, bridge } = setup()
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    const old = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    const oldScene = window.scene()!
    const soloObjects = oldScene._objects.length - 1
    bridge.restart()
    await settle()
    const scene = window.scene()!
    expect(scene === oldScene).toBe(false)
    expect(oldScene._disposed).toBe(true)
    expect(events).toEqual(['restart'])
    expect(errorCode(() => bridge.applyReplica(old, view(1, KIND.hero, [0, 1, 0])))).toBe(
      'STALE_HANDLE',
    )
    expect(bridge.findBoundEntity(1)).toBeNull()
    expect(scene._models ?? []).toHaveLength(0)
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(scene._objects).toHaveLength(soloObjects + 1)
    expect(scene._models).toHaveLength(1)
    expect(window.warnings).toEqual([])
  })

  test('recomeço pedido pelo próprio projeto, com e sem a fábrica embrulhada', async () => {
    for (const wrap of [true, false]) {
      const { window, bridge } = setup({ wrap })
      const events: string[] = []
      bridge.subscribeLifecycle((event) => events.push(event))
      const old = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
      // O bloco "recomeçar" da criança: o mesmo restart do runtime, sem passar pela prévia.
      window.api.restart()
      await settle()
      if (wrap) expect(events).toEqual(['restart'])
      else expect(events).toEqual([])
      // Sem o embrulho, a troca de cena é percebida na chamada seguinte.
      expect(errorCode(() => bridge.applyReplica(old, view(1, KIND.hero, [0, 1, 0])))).toBe(
        'STALE_HANDLE',
      )
      expect(events).toEqual(['restart'])
      bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
      expect(window.scene()!._models).toHaveLength(1)
    }
  })

  test('a fábrica da criança que lança erro não deixa a ponte presa à cena descartada', async () => {
    const window = createGame3dWindow(MODELS, IMAGES)
    let runs = 0
    const solo = window.soloFactory
    const broken = () => {
      solo()
      runs++
      if (runs > 1) throw new Error('erro no Ao iniciar')
    }
    const { bridge } = setup({ window, wrap: false })
    window.api.runProject(bridge.projectFactory(broken))
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    bridge.restart()
    await settle()
    expect(events).toEqual(['restart'])
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    expect(lastRoot(window).parent === window.scene()!.scene).toBe(true)
  })

  test('clear e dispose: réplicas saem, listeners voltam aos do jogo e a ponte descartada recusa', () => {
    const solo = createGame3dWindow(MODELS, IMAGES)
    solo.run()
    const { window, bridge } = setup()
    expect(window.listenerCount()).toBe(solo.listenerCount() + 4)
    const handle = bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    bridge.createReplica(view(50, KIND.platform, [0, 1.5, 6]))
    bridge.clear()
    expect(window.scene()!._models ?? []).toHaveLength(0)
    expect(errorCode(() => bridge.applyReplica(handle, view(1, KIND.hero, [0, 1, 0])))).toBe(
      'STALE_HANDLE',
    )
    const events: string[] = []
    bridge.subscribeLifecycle((event) => events.push(event))
    bridge.createReplica(view(1, KIND.hero, [0, 1, 0]))
    bridge.dispose()
    bridge.dispose()
    expect(events).toEqual(['dispose'])
    expect(window.scene()!._models ?? []).toHaveLength(0)
    expect(window.listenerCount()).toBe(solo.listenerCount())
    expect(errorCode(() => bridge.createReplica(view(1, KIND.hero, [0, 1, 0])))).toBe('DETACHED')
    expect(errorCode(() => bridge.restart())).toBe('DETACHED')
    // O jogo individual segue: cena, laço e teclado.
    window.frame()
    window.key('KeyD', 'keydown')
    expect(window.api.keyDown('KeyD')).toBe(true)
    expect(window.scene()!._objects.length).toBe(solo.scene()!._objects.length)
  })

  test('o jogo individual roda igual com e sem a ponte, inclusive no recomeço', async () => {
    const solo = createGame3dWindow(MODELS, IMAGES)
    solo.run()
    const { window } = setup()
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
  })
})
