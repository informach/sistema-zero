import { expect, test } from 'bun:test'
import {
  estimateRuleCost,
  parsePrivateStateShape,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createSimulation } from '@sistemazero/multiplayer-sim/session'
import voxel from '../../../multiplayer-sim/tests/fixtures/voxel-coop.json'
import { encodeParticipantState } from '../../src/official-extensions/multiplayer/adapter-runtime-contract'
import { createGame3dWindow } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3d/game3dWindow'
import { createKitWindow } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3dAdvanced/kitWindow'
import { createGame3dAdapter } from '../../src/official-extensions/multiplayer/adapters/game3d'
import { createGame3dAdvancedAdapter } from '../../src/official-extensions/multiplayer/adapters/game3dAdvanced'
import { GAME_3D_ADVANCED_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game3dAdvancedPresentation'
import { createGame3dAdvancedRuntimeBridge } from '../../src/official-extensions/multiplayer/adapters/game3dAdvancedRuntimeBridge'
import { GAME_3D_PRESENTATION } from '../../src/official-extensions/multiplayer/adapters/game3dPresentation'
import { createGame3dRuntimeBridge } from '../../src/official-extensions/multiplayer/adapters/game3dRuntimeBridge'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { simulatorControls } from '../../src/official-extensions/multiplayer/simulator/rulesControls'
import { bridgeForEngine } from './harness-core'

// The kernel's existing 512-collider fixture, without its invisible, non-physical card hand.
// All map chunks and the physical probe remain. The capacity state comes from the kernel;
// a separate recipient-packet fixture below exercises coalesced replacement.
const input = {
  ...voxel,
  entities: voxel.entities.filter((entity) => entity.id !== 'hand'),
  actions: [],
  initialState: {
    ...voxel.initialState,
    entities: voxel.initialState.entities.filter((entity) => entity.definitionId !== 'hand'),
  },
}

const dense = {
  ...input,
  entities: [
    { ...input.entities[0]!, id: 'chunk', maxInstances: 24 },
    {
      ...input.entities.at(-1)!,
      id: 'small',
      bodyKind: 'static',
      controller: 'none',
      maxInstances: 104,
    },
  ],
  initialState: {
    ...input.initialState,
    entities: Array.from({ length: 128 }, (_, index) => ({
      entityId: index + 1,
      generation: 1,
      definitionId: index < 104 ? 'small' : 'chunk',
      ownerSlot: null,
      position: [index * 2, 0.3, 0],
      rotation: [0, 0, 0, 1],
      fields: [],
      playerBinding: false,
    })),
  },
}

for (const scenario of [
  { name: '512 colisores', input, colliders: 512, dense: false },
  { name: 'troca de geração com 128 entidades', input: dense, colliders: 488, dense: true },
])
  for (const engine of ['game-3d', 'game-3d-advanced'] as const)
    test(`${engine}: ${scenario.name} dentro do orçamento do kernel`, async () => {
      const checked = validateRules(scenario.input)
      if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
      const rules = checked.value
      expect(estimateRuleCost(rules).maxColliders).toBe(scenario.colliders)
      const kernel = await qualifiedKernel()
      const simulation = await createSimulation({
        rules,
        kernelBytes: kernel.bytes,
        kernelHash: kernel.hash,
        simulationId: 'a0000000-0000-4000-8000-000000000037',
        seed: { public: [11, 22, 55, 66], private: [33, 44, 77, 88, 99, 111, 222, 333] },
        players: [1],
        hostSlot: 1,
      })
      const basic = engine === 'game-3d' ? createGame3dWindow() : null
      const advanced = engine === 'game-3d-advanced' ? createKitWindow() : null
      const appearance = rules.entities.map(() => ({ color: '#38bdf8', marker: true }))
      const common = { rules, appearance, controls: simulatorControls(rules) }
      const host = basic
        ? createGame3dRuntimeBridge({
            ...common,
            api: basic.api,
            events: basic.events,
            descriptor: GAME_3D_PRESENTATION,
            approvedAsset: () => false,
            hud: basic.hud,
          })
        : advanced
          ? createGame3dAdvancedRuntimeBridge({
              ...common,
              api: advanced.api,
              events: advanced.events,
              descriptor: GAME_3D_ADVANCED_PRESENTATION,
              hud: advanced.hud,
            })
          : null
      if (!host) throw new Error('Motor sem bancada.')
      try {
        basic?.run()
        advanced?.run()
        if (advanced) await advanced.loaded()
        await Promise.resolve()
        const step = simulation.step([], [])
        const entities = simulation.state.entities
        for (const entity of entities)
          host.createReplica({
            entityId: entity.entityId,
            ownerSlot: entity.ownerSlot,
            position: entity.position,
            rotation: entity.rotation,
            presentation: {
              kind: rules.entities.findIndex((definition) => definition.id === entity.definitionId),
              owned: false,
            },
          })
        const scene = basic?.scene()?.scene ?? advanced?.api.currentScene()?.scene
        const layer = scene?.getObjectByName('sz-apresentacao')
        expect(layer?.children.length).toBe(entities.length)
        let meshes = 0
        layer?.traverse((object) => {
          if (object.type === 'Mesh') meshes++
        })
        expect(meshes).toBe(scenario.colliders + (advanced ? entities.length : 0))
        host.clear()
        const privateState = parsePrivateStateShape(
          JSON.parse(new TextDecoder().decode(step.privateStates.get(1)!)),
        )
        if (!privateState.ok) throw new Error('Estado privado inválido.')
        const adapter = basic
          ? createGame3dAdapter(bridgeForEngine(host, 'game-3d'))
          : createGame3dAdvancedAdapter(bridgeForEngine(host, 'game-3d-advanced'))
        await adapter.attach({ playerSlot: 1, rules })
        try {
          const packet = { publicState: simulation.state, privateState: privateState.value }
          adapter.applyConfirmed(encodeParticipantState(packet), [])
          // A subsequent, structurally validated recipient packet models a coalesced replacement.
          // This packet fixture tests reconciliation, not the kernel's transition rules.
          const next = {
            publicState: {
              ...packet.publicState,
              entities: packet.publicState.entities.map((entity) => ({
                ...entity,
                entityId: entity.entityId + 1000,
              })),
            },
            privateState: packet.privateState,
          }
          adapter.applyConfirmed(encodeParticipantState(next), [])
          expect(layer?.children.length).toBe(entities.length)
          expect(host.findBoundEntity(entities[0]!.entityId)).toBeNull()
          expect(host.findBoundEntity(entities[0]!.entityId + 1000)).not.toBeNull()
          if (scenario.dense) {
            const previous = host.findBoundEntity(entities[0]!.entityId + 1000)
            const replacement = {
              publicState: {
                ...next.publicState,
                entities: next.publicState.entities.map((entity, index) => ({
                  ...entity,
                  generation: entity.generation + 1,
                  definitionId: index < 24 ? 'chunk' : 'small',
                })),
              },
              privateState: next.privateState,
            }
            adapter.applyConfirmed(encodeParticipantState(replacement), [])
            expect(host.findBoundEntity(entities[0]!.entityId + 1000)).not.toBe(previous)
            expect(layer?.children.length).toBe(entities.length)
          }
        } finally {
          adapter.detach()
        }
      } finally {
        host.dispose()
        basic?.api.disposeAll()
        advanced?.api.disposeAll()
        simulation.dispose()
      }
    }, 60_000)

test('a aquisição espera o módulo assíncrono e libera a sala se ele falhar', async () => {
  const kernel = await qualifiedKernel()
  const { compileGame3dAdvancedRules } = await import(
    '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3dAdvanced/rules'
  )
  const { openGame3dAdvancedAdapterRoom } = await import(
    '../../src/official-extensions/multiplayer/adapters/__fixtures__/game3dAdvanced/room'
  )
  const { rules } = await compileGame3dAdvancedRules('cooperative', kernel.hash)
  const window = createKitWindow()
  const acquired: { close?: () => Promise<void> } = {}
  try {
    const attempt = openGame3dAdvancedAdapterRoom({
      rules,
      kernel,
      windows: () => ({
        ...window,
        run() {
          const completion = (async () => {
            window.run()
            await window.loaded()
            throw new Error('O módulo do projeto falhou.')
          })()
          // Keep the regression against the previous non-awaiting caller from leaking a rejection.
          void completion.catch(() => {})
          return completion
        },
      }),
    }).then((match) => {
      acquired.close = () => match.close()
      return match
    })
    await expect(attempt).rejects.toThrow('O módulo do projeto falhou.')
    expect(window.api.currentScene()).toBeNull()
    expect(window.renderer()?.disposals).toBe(1)
  } finally {
    await acquired.close?.()
    window.api.disposeAll()
  }
}, 60_000)
