import { expect, test } from 'bun:test'
import { encodeParticipantState } from '../../src/official-extensions/multiplayer/adapter-runtime-contract'
import {
  createKitWindow,
  photographWorld,
} from '../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/kitWindow'
import { openWorld3dAdapterRoom } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/room'
import { compileWorld3dRules } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/world3d/rules'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { bunEnvironment, OFFICIAL_ADAPTERS, verifyAdapter } from './adapter-harness'
import { runAdapterVerification } from './harness-core'

test('um snapshot que remove o terreno publicado é recusado antes da conciliação', async () => {
  const kernel = await qualifiedKernel()
  const compiled = await compileWorld3dRules('cooperative', kernel.hash, await photographWorld())
  const match = await openWorld3dAdapterRoom({
    ...compiled,
    kernel,
    windows: () => createKitWindow(),
  })
  try {
    await match.step()
    const state = match.state(1)
    const terrain = compiled.map.initialState[0]!
    const packet = encodeParticipantState({
      ...state,
      publicState: {
        ...state.publicState,
        entities: state.publicState.entities.filter(
          (entity) => entity.entityId !== terrain.entityId,
        ),
      },
    })
    const adapter = match.seat(1).adapter
    if (!adapter) throw new Error('Missing real adapter')
    expect(() => adapter.applyConfirmed(packet, [])).toThrow('mapa publicado')
  } finally {
    await match.close()
  }
}, 60_000)

test('Mundo 3D exercita o mapa imutável nos três modos e no híbrido pelo runner comum', async () => {
  for (const mode of ['cooperative', 'turn-based', 'competitive-action'] as const) {
    const result = await verifyAdapter('world-3d', mode, 'browser')
    expect(result.checks.filter((check) => !check.passed)).toEqual([])
    expect(result.passed).toBe(true)
    expect(result.checks.some((check) => check.name === 'immutable-world-reset')).toBe(true)
    expect(result.stateHashes.hibrido).toBeDefined()
  }
}, 120_000)

test('um mundo retido adulterado reprova a prova, mesmo com réplicas corretas', async () => {
  const environment = await bunEnvironment('world-3d')
  const create = environment.createPresentation
  if (!create) throw new Error('Missing world driver')
  const result = await runAdapterVerification({
    engineId: 'world-3d',
    mode: 'cooperative',
    target: 'browser',
    scenarios: ['partida'],
    adapter: { name: 'official', create: OFFICIAL_ADAPTERS['world-3d']! },
    environment: {
      ...environment,
      async createPresentation(slot, rules) {
        const driver = await create(slot, rules)
        const world = driver.observed.publishedWorld
        if (!world) throw new Error('Missing published map')
        return {
          ...driver,
          observed: { ...driver.observed, publishedWorld: { ...world, intact: () => false } },
        }
      },
    },
  })
  expect(result.passed).toBe(false)
  expect(
    result.checks.some((check) => check.name === 'immutable-world-reset' && !check.passed),
  ).toBe(true)
}, 60_000)
