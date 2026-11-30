import { expect, test } from 'bun:test'
import {
  estimateRuleCost,
  parsePublicStateShape,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createSimulation } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'
import { load3dFixture, replay3dInputs } from './fixtures/replay-3d'
import race from './fixtures/rules/race-3d.json'
import voxel from './fixtures/voxel-coop.json'

test('a mesma API executa física 3D e recupera a partida em uma instância nova', async () => {
  const config = { ...(await load2dFixture()), rules: race }
  const a = await createSimulation(config)
  let b = await createSimulation(config)
  try {
    for (let tick = 1; tick <= 10_000; tick++) {
      const frame = { version: 1, tick, hostSlot: 1, inputs: [], commands: [], events: [] }
      expect(a.stepFrame(frame)).toEqual(b.stepFrame(frame))
      if (tick === 900) {
        const checkpoint = a.checkpoint()
        b.dispose()
        b = await createSimulation(config)
        b.restore(checkpoint)
        expect(b.checkpoint()).toEqual(checkpoint)
      }
    }
  } finally {
    a.dispose()
    b.dispose()
  }
}, 90_000)

test('rampa, salto, plataforma, projéteis e objetivo único mantêm o replay 3D após recuperar', async () => {
  const config = await load3dFixture()
  const a = await createSimulation(config)
  let b = await createSimulation(config)
  let spawns = 0,
    despawns = 0,
    maxHeight = 0,
    minPlatform = Infinity,
    maxPlatform = -Infinity,
    minDepth = Infinity,
    maxDepth = -Infinity
  try {
    for (const frame of replay3dInputs) {
      const x = a.stepFrame(frame),
        y = b.stepFrame(frame)
      expect(x).toEqual(y)
      const hero = a.state.entities.find((e) => e.entityId === 1)
      const platform = a.state.entities.find((e) => e.entityId === 50)
      if (!hero || !platform) throw new Error('Cenário incompleto.')
      maxHeight = Math.max(maxHeight, hero.position[1])
      minDepth = Math.min(minDepth, hero.position[2])
      maxDepth = Math.max(maxDepth, hero.position[2])
      minPlatform = Math.min(minPlatform, platform.position[0])
      maxPlatform = Math.max(maxPlatform, platform.position[0])
      spawns += x.effects.filter((e) => e.kind === 'spawn').length
      despawns += x.effects.filter((e) => e.kind === 'despawn').length
      if (frame.tick === 2) {
        expect(x.outcomes.filter((o) => o.accepted)).toHaveLength(1)
        expect(a.state.teams[0]?.score).toBe(1)
        expect(a.state.objectives[0]?.completed).toBe(true)
      }
      if ([15, 900, 3001].includes(frame.tick)) {
        const bytes = a.checkpoint()
        b.dispose()
        b = await createSimulation(config)
        b.restore(bytes)
        expect(b.checkpoint()).toEqual(bytes)
      }
    }
    expect(maxHeight).toBeGreaterThan(2)
    expect(maxDepth - minDepth).toBeGreaterThan(1)
    expect(minPlatform).toBeLessThan(-3)
    expect(maxPlatform).toBeGreaterThan(3)
    expect(spawns).toBeGreaterThan(100)
    expect(despawns).toBeGreaterThan(100)
    expect(a.state.finished).toBe(true)
    expect(a.state.winner).toBe(1)
    expect(a.checkpoint()).toEqual(b.checkpoint())
  } finally {
    a.dispose()
    b.dispose()
  }
}, 90_000)

test('512 colisores em chunks preservam suas poses e a remoção da entidade na recuperação', async () => {
  const config = { ...(await load2dFixture()), rules: voxel }
  const rules = validateRules(voxel)
  if (!rules.ok) throw new Error('Mapa inválido.')
  expect(estimateRuleCost(rules.value).maxColliders).toBe(512)
  const a = await createSimulation(config)
  let b = await createSimulation(config)
  try {
    for (let tick = 1; tick <= 100; tick++) {
      expect(a.step([], [])).toEqual(b.step([], []))
      if (tick === 50) {
        const bytes = a.checkpoint()
        expect(bytes.byteLength).toBeLessThanOrEqual(2 * 1024 * 1024)
        b.dispose()
        b = await createSimulation(config)
        b.restore(bytes)
        expect(b.checkpoint()).toEqual(bytes)
      }
    }
    expect(a.state.entities.find((e) => e.entityId === 42)?.position[1]).toBeCloseTo(0.3, 2)
    const command = {
      playerSlot: 1 as const,
      seatEpoch: 1,
      cursor: 1,
      operationId: 'a0000000-0000-4000-8000-000000000001',
      expectedRevision: 0,
      authorizedRewindTick: null,
      action: 'remove-object',
      entityId: 42,
      values: [42, 0, 1, 0],
    }
    expect(a.step([], [command])).toEqual(b.step([], [command]))
    expect(a.state.entities.some((e) => e.entityId === 42)).toBe(false)
    expect(a.step([], [command])).toEqual(b.step([], [command]))
    expect(a.state.teams[0]?.score).toBe(1)
    expect(a.state.objectives[0]?.completed).toBe(true)
    expect(a.checkpoint()).toEqual(b.checkpoint())
  } finally {
    a.dispose()
    b.dispose()
  }
})

test('geometria convexa sem volume é recusada antes de iniciar o jogo', async () => {
  const config = await load3dFixture()
  const rules = {
    ...config.rules,
    assets: config.rules.assets.map((asset) =>
      asset.kind === 'convex'
        ? {
            ...asset,
            vertices: [
              [0, 0, 0],
              [1, 1, 1],
              [2, 2, 2],
              [3, 3, 3],
            ],
          }
        : asset,
    ),
  }
  await expect(createSimulation({ ...config, rules })).rejects.toMatchObject({
    code: 'RULES_INVALID',
  })
})

test('os controladores 3D usam os eixos corretos e preservam orientação e salto', async () => {
  const config = await load3dFixture()
  for (const controller of ['free-3d', 'top-down', 'vehicle', 'platformer']) {
    const rules = {
      ...config.rules,
      entities: config.rules.entities.map((e) =>
        e.id === 'hero'
          ? {
              ...e,
              controller,
              physics: { ...e.physics, gravityScale: controller === 'platformer' ? 1 : 0 },
            }
          : e,
      ),
      actions: config.rules.actions.map((a) =>
        a.id === 'move'
          ? {
              ...a,
              arguments: [
                ...a.arguments,
                { id: 'y', valueType: { kind: 'number', minimum: -1, maximum: 1 } },
              ],
              effects: a.effects.map((e) =>
                e.kind === 'control'
                  ? {
                      ...e,
                      axes: [
                        { kind: 'argument', argumentId: 'x' },
                        { kind: 'argument', argumentId: 'y' },
                        { kind: 'argument', argumentId: 'z' },
                      ],
                    }
                  : e,
              ),
            }
          : a,
      ),
    }
    const session = await createSimulation({ ...config, rules })
    try {
      const wait = controller === 'platformer' ? 60 : 1
      for (let i = 0; i < wait; i++) session.step([], [])
      const before = session.state.entities.find((e) => e.entityId === 1)
      if (!before) throw new Error('Avatar ausente.')
      const values =
        controller === 'free-3d'
          ? [0, 0, 0, 1]
          : controller === 'vehicle'
            ? [1, 0, 0, 0]
            : [1, 1, controller === 'platformer' ? 1 : 0, 1]
      const tick = session.state.tick + 1
      expect(
        session.step([{ playerSlot: 1, seatEpoch: 1, seq: tick, tick, action: 'move', values }], [])
          .outcomes[0]?.accepted,
      ).toBe(true)
      const after = session.state.entities.find((e) => e.entityId === 1)
      if (!after) throw new Error('Avatar ausente.')
      if (controller === 'free-3d') {
        expect(after.position[1]).toBeGreaterThan(before.position[1] + 0.1)
        expect(after.velocity[0]).toBe(0)
        expect(after.velocity[2]).toBe(0)
      }
      if (controller === 'top-down') {
        expect(after.position[1]).toBeCloseTo(before.position[1], 6)
        expect(after.velocity[0]).toBeCloseTo(Math.SQRT1_2 * 5, 5)
        expect(after.velocity[2]).toBeCloseTo(Math.SQRT1_2 * 5, 5)
      }
      if (controller === 'vehicle') {
        expect(after.position[0]).toBeGreaterThan(before.position[0] + 0.1)
        expect(after.rotation[1]).toBeCloseTo(Math.SQRT1_2, 5)
        expect(after.rotation[3]).toBeCloseTo(Math.SQRT1_2, 5)
      }
      if (controller === 'platformer') {
        expect(after.velocity[1]).toBeGreaterThan(6)
        const next = tick + 1
        session.step(
          [{ playerSlot: 1, seatEpoch: 1, seq: next, tick: next, action: 'move', values }],
          [],
        )
        expect(session.state.entities.find((e) => e.entityId === 1)?.velocity[1]).toBeLessThan(
          after.velocity[1],
        )
      }
    } finally {
      session.dispose()
    }
  }
})

test('a câmera não entra no estado nem nos comandos autoritativos', async () => {
  const session = await createSimulation(await load3dFixture())
  try {
    expect(parsePublicStateShape({ ...session.state, camera: { position: [0, 10, 0] } }).ok).toBe(
      false,
    )
    expect(() =>
      session.stepFrame({
        version: 1,
        tick: 1,
        hostSlot: 1,
        inputs: [],
        commands: [],
        events: [],
        camera: [0, 10, 0],
      }),
    ).toThrow()
    expect(session.state.tick).toBe(0)
    session.step([], [])
    expect(session.state.tick).toBe(1)
  } finally {
    session.dispose()
  }
})
