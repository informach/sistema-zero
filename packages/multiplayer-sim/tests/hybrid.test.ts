import { expect, test } from 'bun:test'
import {
  type ConfirmedSnapshot,
  canonicalRulesBytes,
  type KernelCommand,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createPredictionSession } from '../../multiplayer-client/src/prediction/session'
import { createRecipientSnapshot } from '../src/recipient'
import { createSimulation } from '../src/session'
import { load2dFixture } from './fixtures/replay-2d'
import { loadHybridFixture, replayHybridFrame } from './fixtures/replay-hybrid'

async function rulesHash(input: unknown) {
  const rules = validateRules(input)
  if (!rules.ok) throw new Error('fixture inválida')
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', canonicalRulesBytes(rules.value).slice())),
    (v) => v.toString(16).padStart(2, '0'),
  ).join('')
}
test('a mesma sala passa de cooperação a turno e ação, mantém segredos e restaura rewind real', async () => {
  const config = await loadHybridFixture(),
    hash = await rulesHash(config.rules)
  const a = await createSimulation(config)
  let b = await createSimulation(config)
  const phases = new Set<string>(),
    scores: number[] = []
  try {
    for (let tick = 1; tick <= 300; tick++) {
      const frame = replayHybridFrame(tick),
        x = a.stepFrame(frame),
        y = b.stepFrame(frame)
      expect(y.authoritativeFrame).toEqual(x.authoritativeFrame)
      const state = a.state
      phases.add(state.phaseId)
      if (frame.commands.length) expect(x.outcomes.every((o) => o.accepted)).toBe(true)
      if (frame.events.length) expect(x.eventOutcomes.every((o) => o.accepted)).toBe(true)
      if (tick === 120 || tick === 121) scores.push(state.teams[0]!.score)
      for (const playerSlot of config.players) {
        const packet = createRecipientSnapshot(x, {
          simulationId: config.simulationId,
          processGeneration: 1,
          kernelHash: config.kernelHash,
          rulesHash: hash,
          playerSlot,
          seatEpoch: 1,
        })
        expect(packet.privateState.entities.every((e) => e.ownerSlot === playerSlot)).toBe(true)
        expect(JSON.stringify(packet.publicState)).not.toContain('token')
        expect(
          packet.effects.every((e) => e.recipient === null || e.recipient === playerSlot),
        ).toBe(true)
      }
      if ([29, 60, 119, 125].includes(tick)) {
        const checkpoint = a.checkpoint()
        b.dispose()
        b = await createSimulation(config)
        b.restore(checkpoint)
        expect(b.checkpoint()).toEqual(checkpoint)
      }
    }
    expect([...phases]).toEqual(['coop', 'turns', 'action'])
    expect(scores).toEqual([0, 1])
    expect(a.state.teams[0]?.score).toBe(12)
  } finally {
    a.dispose()
    b.dispose()
  }
}, 20_000)

test('teleporte autoritativo possui época persistente e a previsão não executa a transformação', async () => {
  const config = await load2dFixture(),
    rules = validateRules(config.rules)
  if (!rules.ok) throw new Error('fixture inválida')
  const warped = {
    ...rules.value,
    actions: [
      ...rules.value.actions,
      {
        id: 'warp',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: [
          {
            kind: 'transform',
            target: { kind: 'actor', definitionId: 'hero' },
            position: [
              { kind: 'literal', value: 100 },
              { kind: 'literal', value: 0 },
              { kind: 'literal', value: 0 },
            ],
          },
        ],
      },
    ],
  }
  const hash = await rulesHash(warped),
    server = await createSimulation({ ...config, rules: warped })
  const packet = (result: ReturnType<typeof server.step>): ConfirmedSnapshot =>
    createRecipientSnapshot(result, {
      simulationId: config.simulationId,
      processGeneration: 1,
      kernelHash: config.kernelHash,
      rulesHash: hash,
      playerSlot: 1,
      seatEpoch: 1,
    })
  const first = packet(server.step([], [])),
    client = await createPredictionSession({
      ...config,
      rules: warped,
      playerSlot: 1,
      seatEpoch: 1,
      initial: first,
    })
  try {
    client.queueInput({ playerSlot: 1, seatEpoch: 1, seq: 1, tick: 2, action: 'warp', values: [] })
    const before = JSON.parse(new TextDecoder().decode(client.sampleRender(1)))
    expect(
      before.entities.find((e: { entityId: number }) => e.entityId === 1).position[0],
    ).toBeLessThan(10)
    const command: KernelCommand = {
      playerSlot: 1,
      seatEpoch: 1,
      cursor: 1,
      operationId: 'a0000000-0000-4000-8000-000000000100',
      expectedRevision: server.state.revision,
      authorizedRewindTick: null,
      action: 'warp',
      entityId: null,
      values: [],
    }
    const result = server.step([], [command])
    expect(result.effects.some((e) => e.kind === 'teleport' && e.entityId === 1)).toBe(true)
    const snapshot = packet(result)
    expect(snapshot.publicState.entities.find((e) => e.entityId === 1)?.transformEpoch).toBe(2)
    client.acceptConfirmed({ ...snapshot, effects: [] })
    const rendered = JSON.parse(new TextDecoder().decode(client.sampleRender(0)))
    expect(rendered.entities.find((e: { entityId: number }) => e.entityId === 1).position[0]).toBe(
      100,
    )
  } finally {
    client.dispose()
    server.dispose()
  }
})
