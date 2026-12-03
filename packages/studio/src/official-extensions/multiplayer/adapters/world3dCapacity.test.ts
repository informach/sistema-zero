/**
 * Capacidade da apresentação do Mundo 3D (MP-38), no molde da revisão da MP-37
 * (`tests/multiplayer/mp37-presentation-capacity.test.ts`), sem mexer no harness comum.
 *
 * Regras do Mundo 3D no teto do kernel (128 entidades, contando as do mapa publicado, e quase 512
 * colisores), com o estado inicial vindo de uma instância WASM qualificada. A ponte real do Mundo 3D
 * mostra tudo dentro do orçamento comum de apresentação (768), e as definições do mapa não ocupam
 * vagas. Depois, um pacote estrutural do receptor recria TODAS as entidades com os mesmos IDs numa
 * geração nova e troca os tamanhos entre elas (as primeiras peças pequenas viram as grandes e as
 * grandes viram pequenas). Criar cada nova antes de retirar todas as antigas passaria do orçamento
 * (a conciliação anterior à revisão da MP-37 reprova aqui); retirando antes, o pico não sobe. Esse
 * pacote prova a conciliação e o descarte dos handles antigos, não uma transição de regras do kernel.
 */
import { expect, test } from 'bun:test'
import {
  estimateRuleCost,
  MULTIPLAYER_LIMITS_V1,
  parsePrivateStateShape,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import type * as THREE from 'three'
import { isWorld3dMapDefinition, withWorld3dMap } from '../../world-3d/multiplayerMap'
import { encodeParticipantState } from '../adapter-runtime-contract'
import { MULTIPLAYER_PRESENTATION_MAX_OBJECTS } from '../presentationLimits'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { simulatorControls } from '../simulator/rulesControls'
import { createKitWindow, photographWorld } from './__fixtures__/world3d/kitWindow'
import { world3dRules } from './__fixtures__/world3d/rules'
import { createWorld3dAdapter } from './world3d'
import { WORLD_3D_PRESENTATION } from './world3dPresentation'
import { createWorld3dRuntimeBridge } from './world3dRuntimeBridge'

const GRANDE_PIECES = 15
const GRANDES = 24

/** Objetos de apresentação vivos na camada (raízes, peças e anéis; o corpo do avatar não conta). */
function hostedObjects(layer: THREE.Object3D | undefined): number {
  let count = 0
  layer?.traverse((node) => {
    const data = node.userData as { szLayer?: unknown; szRemoved?: boolean }
    if (data.szLayer && !data.szRemoved) count++
  })
  return count
}

test('128 entidades no teto do kernel cabem no orçamento comum; a troca de geração não dobra o pico', async () => {
  const kernel = await qualifiedKernel()
  const photo = await photographWorld()
  // A partida da floresta só com o movimento, mais duas definições de tamanhos variados.
  const base = validateRules(world3dRules('cooperative', photo))
  if (!base.ok) throw new Error(JSON.stringify(base.diagnostics))
  const avatar = base.value.entities[0]!
  const avatars = base.value.initialState.entities.filter((e) => e.definitionId === 'avatar')
  const box = { kind: 'box' as const, id: 'peca-shape', halfExtents: [0.3, 0.3, 0.3] as const }
  const pieceRules = (pecas: number) => ({
    ...base.value,
    actions: base.value.actions.filter((action) => action.id === 'move'),
    objectives: [],
    entities: [
      avatar,
      {
        ...base.value.entities[2]!,
        id: 'peca',
        maxInstances: pecas,
        colliders: [
          { id: 'corpo', assetId: 'peca-shape', position: [0, 0, 0], rotation: [0, 0, 0, 1] },
        ],
      },
      {
        ...base.value.entities[2]!,
        id: 'grande',
        maxInstances: GRANDES,
        colliders: Array.from({ length: GRANDE_PIECES }, (_, index) => ({
          id: `parte-${String(index).padStart(2, '0')}`,
          assetId: 'peca-shape',
          position: [index * 0.6 - 4, 0, 0] as [number, number, number],
          rotation: [0, 0, 0, 1] as [number, number, number, number],
        })),
      },
    ],
    assets: [...base.value.assets.filter((asset) => asset.id === 'avatar-shape'), box],
    initialState: {
      ...base.value.initialState,
      entities: [
        ...avatars,
        ...Array.from({ length: pecas + GRANDES }, (_, index) => ({
          entityId: 200 + index,
          generation: 1,
          definitionId: index < pecas ? 'peca' : 'grande',
          ownerSlot: null,
          position: [(index % 20) * 3 - 30, 5, Math.floor(index / 20) * 3 - 20] as [
            number,
            number,
            number,
          ],
          rotation: [0, 0, 0, 1] as [number, number, number, number],
          fields: [],
          playerBinding: false,
        })),
      ],
    },
  })
  // Quantas peças cabem junto com o mapa: entidades até 128, colisores até 512.
  const probe = await withWorld3dMap(pieceRules(1), photo)
  if (!probe.ok) throw new Error(JSON.stringify(probe.issues))
  const mapEntities = probe.map.entities.length
  const mapColliders = probe.map.budget.colliders
  const pecas = Math.min(
    MULTIPLAYER_LIMITS_V1.maxEntities - avatars.length - GRANDES - mapEntities,
    MULTIPLAYER_LIMITS_V1.maxColliders - avatars.length - GRANDES * GRANDE_PIECES - mapColliders,
  )
  const merged = await withWorld3dMap(pieceRules(pecas), photo)
  if (!merged.ok) throw new Error(JSON.stringify(merged.issues))
  const rules = merged.rules
  const cost = estimateRuleCost(rules)
  // No teto do kernel: as entidades (com as do mapa) ou os colisores chegaram ao limite.
  expect(
    cost.maxEntities === MULTIPLAYER_LIMITS_V1.maxEntities ||
      cost.maxColliders === MULTIPLAYER_LIMITS_V1.maxColliders,
  ).toBe(true)
  expect(cost.maxColliders).toBeGreaterThan(480)

  const simulation = await createSimulation({
    rules,
    kernelBytes: kernel.bytes,
    kernelHash: kernel.hash,
    simulationId: 'a0000000-0000-4000-8000-000000000038',
    seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
    players: [1, 2, 3, 4],
    hostSlot: 1,
  })
  const window = createKitWindow()
  const appearance = rules.entities.map((definition) =>
    definition.id === 'avatar'
      ? { avatar: true, color: '#38bdf8', ownColor: '#facc15', marker: true }
      : { color: '#78716c', marker: true },
  )
  const host = createWorld3dRuntimeBridge({
    api: window.api,
    events: window.events,
    rules,
    map: merged.map,
    appearance,
    descriptor: WORLD_3D_PRESENTATION,
    controls: simulatorControls(rules),
    hud: window.hud,
  })
  const adapter = createWorld3dAdapter(host)
  try {
    await window.run()
    await window.loaded()
    await adapter.attach({ playerSlot: 1, rules })
    const step = simulation.step([], [])
    const privateState = parsePrivateStateShape(
      JSON.parse(new TextDecoder().decode(step.privateStates.get(1)!)),
    )
    if (!privateState.ok) throw new Error('Estado privado inválido.')
    const packet = { publicState: simulation.state, privateState: privateState.value }
    adapter.applyConfirmed(encodeParticipantState(packet), [])
    const layer = window.api.currentScene()?.scene.getObjectByName('sz-apresentacao')
    const ruleEntities = packet.publicState.entities.filter(
      (entity) => !isWorld3dMapDefinition(entity.definitionId),
    )
    // Uma raiz e um anel por entidade e uma peça por colisor; o mapa não ocupa vaga.
    const expected = ruleEntities.length * 2 + avatars.length + pecas + GRANDES * GRANDE_PIECES
    expect(layer?.children.length).toBe(ruleEntities.length)
    expect(hostedObjects(layer)).toBe(expected)
    expect(expected).toBeLessThanOrEqual(MULTIPLAYER_PRESENTATION_MAX_OBJECTS)
    // Duas cenas inteiras ao mesmo tempo não caberiam: a troca precisa retirar antes de criar.
    expect(expected * 2).toBeGreaterThan(MULTIPLAYER_PRESENTATION_MAX_OBJECTS)
    for (const entity of packet.publicState.entities)
      expect(host.findBoundEntity(entity.entityId)).not.toBeNull()

    const first = host.findBoundEntity(200)
    const replacement = {
      publicState: {
        ...packet.publicState,
        entities: packet.publicState.entities.map((entity) => {
          if (isWorld3dMapDefinition(entity.definitionId) || entity.definitionId === 'avatar')
            return entity.definitionId === 'avatar'
              ? { ...entity, generation: entity.generation + 1 }
              : entity
          // Os tamanhos trocam de dono: as primeiras peças viram as grandes, e o resto, pequenas.
          const index = entity.entityId - 200
          return {
            ...entity,
            generation: entity.generation + 1,
            definitionId: index < GRANDES ? 'grande' : 'peca',
          }
        }),
      },
      privateState: packet.privateState,
    }
    adapter.applyConfirmed(encodeParticipantState(replacement), [])
    expect(host.findBoundEntity(200)).not.toBe(first)
    expect(layer?.children.length).toBe(ruleEntities.length)
    expect(hostedObjects(layer)).toBe(expected)
    // A peça 200 agora é uma das grandes (raiz, anel e as quinze partes).
    const grande = layer?.children.find(
      (root) =>
        root.position.x ===
          packet.publicState.entities.find((e) => e.entityId === 200)!.position[0] &&
        root.position.z ===
          packet.publicState.entities.find((e) => e.entityId === 200)!.position[2],
    )
    expect(grande?.children.length).toBe(GRANDE_PIECES + 1)
    expect(window.warnings.filter((text) => text.includes('limite'))).toEqual([])
  } finally {
    adapter.detach()
    host.dispose()
    window.api.disposeAll()
    simulation.dispose()
  }
}, 120_000)
