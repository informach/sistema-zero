import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  canonicalRulesBytes,
  KERNEL_STATUS,
  parseRulesArtifactShape,
} from '@sistemazero/core/multiplayer'
import { instantiateKernelArtifact } from '../src/abi'
import { createSimulation, SimulationError } from '../src/session'
import { load2dFixture, replay2dFrame, replay2dInputs } from './fixtures/replay-2d'
import cards from './fixtures/rules/cards.json'
import turtle from './fixtures/rules/turtle.json'

test('duas sessões WASM mantêm regras, física, seed e efeitos idênticos por dez mil ticks', async () => {
  const config = await load2dFixture(),
    a = await createSimulation(config)
  let b = await createSimulation(config)
  let spawns = 0,
    despawns = 0
  let reused = false
  let privateEffects = 0
  const generations = new Map<number, number>()
  try {
    for (const frame of replay2dInputs) {
      const x = a.stepFrame(frame),
        y = b.stepFrame(frame)
      expect(x).toEqual(y)
      expect(createHash('sha256').update(x.publicState).digest('hex')).toBe(x.publicHash)
      if (frame.tick === 1) {
        expect(a.state.teams[0]?.score).toBe(1)
        expect(x.outcomes.filter((o) => o.accepted)).toHaveLength(1)
      }
      for (const e of x.effects) {
        if (e.recipient !== null) {
          privateEffects++
          expect(e.seatEpoch).toBe(1)
        }
        if (e.kind === 'spawn' && e.entityId !== null && e.entityGeneration !== null) {
          spawns++
          const last = generations.get(e.entityId)
          reused ||= last !== undefined && e.entityGeneration > last
          generations.set(e.entityId, e.entityGeneration)
        }
        if (e.kind === 'despawn') despawns++
      }
      if ([15, 300, 1001].includes(frame.tick)) {
        const checkpoint = a.checkpoint()
        b.dispose()
        b = await createSimulation(config)
        b.restore(checkpoint)
        expect(b.checkpoint()).toEqual(checkpoint)
      }
    }
    expect(spawns).toBeGreaterThan(100)
    expect(despawns).toBeGreaterThan(100)
    expect(reused).toBe(true)
    expect(privateEffects).toBeGreaterThan(1000)
    expect(a.state.globals.some((field) => field.fieldId === 'secret-clock')).toBe(false)
    expect(
      a.state.entities
        .flatMap((entity) => entity.fields)
        .some((field) => field.fieldId === 'token'),
    ).toBe(false)
    expect(
      a
        .readPrivateState(1)
        .entities.some((entity) => entity.fields.some((field) => field.fieldId === 'token')),
    ).toBe(true)
    expect(a.checkpoint()).toEqual(b.checkpoint())
  } finally {
    a.dispose()
    b.dispose()
  }
}, 60_000)
test('recusa hash errado e entrada não finita sem iniciar ou alterar a partida', async () => {
  const config = await load2dFixture()
  await expect(createSimulation({ ...config, kernelHash: 'b'.repeat(64) })).rejects.toMatchObject({
    code: 'PROTOCOL_MISMATCH',
  })
  const game = await createSimulation(config)
  try {
    const frame = replay2dFrame(1)
    expect(() =>
      game.stepFrame({
        ...frame,
        inputs: [
          { playerSlot: 1, seatEpoch: 1, seq: 1, tick: 1, action: 'move', values: [Number.NaN, 0] },
        ],
      }),
    ).toThrow(SimulationError)
    expect(game.state.tick).toBe(0)
    game.stepFrame(frame)
    expect(game.state.tick).toBe(1)
  } finally {
    game.dispose()
  }
})
test('checkpoint truncado ou alterado não substitui a sessão, e dispose é idempotente', async () => {
  const game = await createSimulation(await load2dFixture())
  game.stepFrame(replay2dFrame(1))
  const bytes = game.checkpoint(),
    before = game.state
  expect(() => game.restore(bytes.slice(0, 40))).toThrow(SimulationError)
  expect(game.state).toEqual(before)
  const changed = bytes.slice()
  const last = changed.at(-1)
  if (last === undefined) throw new Error('Checkpoint vazio.')
  changed[changed.length - 1] = last ^ 1
  expect(() => game.restore(changed)).toThrow(SimulationError)
  game.stepFrame(replay2dFrame(2))
  expect(game.state.tick).toBe(2)
  game.dispose()
  game.dispose()
  expect(game.disposed).toBe(true)
  expect(() => game.step([], [])).toThrow(SimulationError)
})

test('a ABI recusa comprimentos hostis e JSON truncado sem publicar saída parcial', async () => {
  const config = await load2dFixture()
  const parsed = parseRulesArtifactShape(config.rules)
  if (!parsed.ok) throw new Error('Fixture inválida.')
  const rules = canonicalRulesBytes(parsed.value)
  const instance = await instantiateKernelArtifact(config.kernelBytes)
  const exportedMemory = instance.exports.memory
  if (!(exportedMemory instanceof WebAssembly.Memory)) throw new Error('Memória ausente.')
  const memory = exportedMemory
  function call(name: string, ...args: number[]): number {
    const fn = instance.exports[name]
    if (typeof fn !== 'function') throw new Error('Export ausente.')
    return fn(...args)
  }
  function write(value: unknown): number {
    const bytes = new TextEncoder().encode(JSON.stringify(value))
    new Uint8Array(memory.buffer, call('sz_buffer_ptr'), bytes.length).set(bytes)
    return bytes.length
  }
  try {
    expect(call('sz_init', 0xffffffff)).toBe(KERNEL_STATUS.RULES_INVALID)
    const length = write({
      version: 1,
      rules: new TextDecoder().decode(rules),
      rulesHash: createHash('sha256').update(rules).digest('hex'),
      kernelHash: config.kernelHash,
      simulationId: config.simulationId,
      seed: config.seed,
      players: config.players,
      hostSlot: config.hostSlot,
    })
    expect(call('sz_init', length)).toBe(KERNEL_STATUS.OK)
    expect(call('sz_step', 0xffffffff)).toBe(KERNEL_STATUS.RULES_INVALID)
    expect(call('sz_output_len')).toBe(0)
    const frameLength = write(replay2dFrame(1))
    expect(call('sz_step', frameLength - 1)).toBe(KERNEL_STATUS.RULES_INVALID)
    expect(call('sz_output_len')).toBe(0)
    expect(call('sz_step', frameLength)).toBe(KERNEL_STATUS.OK)
    expect(call('sz_output_len')).toBeGreaterThan(0)
    expect(call('sz_export_state', 5)).toBe(KERNEL_STATUS.RULES_INVALID)
    expect(call('sz_output_len')).toBe(0)
    expect(call('sz_export_state', 0)).toBe(KERNEL_STATUS.OK)
  } finally {
    call('sz_dispose')
  }
})

test('recuperar entre rodadas preserva callbacks, vez e efeitos sem repetir encerramento', async () => {
  const config = await load2dFixture()
  const automatic = {
    allowedRoles: [],
    phaseIds: [],
    arguments: [],
    condition: { kind: 'literal', value: true },
  }
  const rules = {
    ...cards,
    globals: [
      ...cards.globals,
      {
        id: 'round-count',
        scope: 'public',
        valueType: { kind: 'number', minimum: 0, maximum: 100 },
        initialValue: 0,
      },
    ],
    actions: [
      ...cards.actions,
      {
        ...automatic,
        id: 'round-setup',
        trigger: 'round-started',
        effects: [
          {
            kind: 'set-global',
            fieldId: 'round-count',
            value: {
              kind: 'binary',
              op: 'add',
              left: { kind: 'global', fieldId: 'round-count' },
              right: { kind: 'literal', value: 1 },
            },
          },
        ],
      },
      {
        ...automatic,
        id: 'end',
        trigger: 'input',
        allowedRoles: ['host'],
        condition: { kind: 'unary', op: 'not', value: { kind: 'round-finished' } },
        effects: [{ kind: 'round', operation: 'end' }],
      },
      {
        ...automatic,
        id: 'restart',
        trigger: 'input',
        allowedRoles: ['host'],
        condition: { kind: 'round-finished' },
        effects: [{ kind: 'round', operation: 'start' }],
      },
    ],
  }
  const a = await createSimulation({ ...config, rules }),
    b = await createSimulation({ ...config, rules })
  const input = (tick: number, action: string) => ({
    playerSlot: 1 as const,
    seatEpoch: 1,
    seq: tick,
    tick,
    action,
    values: [],
  })
  try {
    expect(a.state.globals.find((f) => f.fieldId === 'round-count')?.value).toBe(1)
    a.step([input(1, 'end')], [])
    expect(a.state.finished).toBe(true)
    expect(a.step([input(2, 'end')], []).outcomes[0]?.accepted).toBe(false)
    a.step([input(3, 'restart')], [])
    expect(a.state.round).toBe(2)
    expect(a.state.roundReady).toBe(false)
    b.restore(a.checkpoint())
    expect(a.step([], [])).toEqual(b.step([], []))
    expect(a.state.roundReady).toBe(true)
    expect(a.state.currentPlayer).toBe(1)
    expect(a.state.globals.find((f) => f.fieldId === 'round-count')?.value).toBe(2)
    expect(a.checkpoint()).toEqual(b.checkpoint())
  } finally {
    a.dispose()
    b.dispose()
  }
})

test('restaurar em uma instância nova preserva o anfitrião atual', async () => {
  const config = await load2dFixture()
  const rules = {
    ...cards,
    actions: [
      ...cards.actions,
      {
        id: 'host-reaction',
        trigger: 'input',
        allowedRoles: ['host'],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: [{ kind: 'reaction', choiceId: 1 }],
      },
    ],
  }
  const a = await createSimulation({ ...config, rules }),
    b = await createSimulation({ ...config, rules })
  const input = (tick: number) => ({
    playerSlot: 2 as const,
    seatEpoch: 1,
    seq: tick,
    tick,
    action: 'host-reaction',
    values: [],
  })
  try {
    expect(
      a.stepFrame({
        version: 1,
        tick: 1,
        hostSlot: 2,
        events: [],
        commands: [],
        inputs: [input(1)],
      }).outcomes[0]?.accepted,
    ).toBe(true)
    b.restore(a.checkpoint())
    const original = a.step([input(2)], []),
      restored = b.step([input(2)], [])
    expect(restored.outcomes[0]?.accepted).toBe(true)
    expect(restored).toEqual(original)
    expect(b.checkpoint()).toEqual(a.checkpoint())
  } finally {
    a.dispose()
    b.dispose()
  }
})

test('o vencedor continua ligado à ocupação original quando outra pessoa entra na vaga', async () => {
  const config = await load2dFixture()
  const rules = {
    ...cards,
    phases: cards.phases.map((p) => ({ ...p, joinPolicy: 'safe-checkpoint' })),
    actions: [
      ...cards.actions,
      {
        id: 'finish',
        trigger: 'input',
        allowedRoles: ['host'],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: [
          { kind: 'result', winner: { kind: 'literal', value: { kind: 'player-ref', slot: 2 } } },
        ],
      },
    ],
  }
  const session = await createSimulation({ ...config, rules })
  try {
    expect(
      session.step(
        [{ playerSlot: 1, seatEpoch: 1, seq: 1, tick: 1, action: 'finish', values: [] }],
        [],
      ).outcomes[0]?.accepted,
    ).toBe(true)
    session.stepFrame({
      version: 1,
      tick: 2,
      hostSlot: 1,
      events: [{ kind: 'player-left', playerSlot: 2, seatEpoch: 1 }],
      inputs: [],
      commands: [],
    })
    session.stepFrame({
      version: 1,
      tick: 3,
      hostSlot: 1,
      events: [{ kind: 'player-joined', playerSlot: 2, seatEpoch: 2 }],
      inputs: [],
      commands: [],
    })
    expect(session.state.winner).toBe(2)
    expect(session.state.winnerSeatEpoch).toBe(1)
    expect(session.state.seatEpochs.find((s) => s.playerSlot === 2)?.epoch).toBe(2)
  } finally {
    session.dispose()
  }
})

test('a recusa do candidato a anfitrião não encerra a partida dos participantes restantes', async () => {
  const config = await load2dFixture()
  const session = await createSimulation({ ...config, rules: cards })
  try {
    session.stepFrame({
      version: 1,
      tick: 1,
      hostSlot: 1,
      events: [{ kind: 'player-left', playerSlot: 4, seatEpoch: 1 }],
      inputs: [],
      commands: [],
    })
    const result = session.stepFrame({
      version: 1,
      tick: 2,
      hostSlot: 4,
      events: [
        { kind: 'player-left', playerSlot: 1, seatEpoch: 1 },
        { kind: 'player-joined', playerSlot: 4, seatEpoch: 2 },
      ],
      inputs: [],
      commands: [],
    })
    expect(result.eventOutcomes.map((e) => e.accepted)).toEqual([true, false])
    expect(session.state.hostSlot).toBe(2)
    session.step([], [])
    expect(session.state.tick).toBe(3)
  } finally {
    session.dispose()
  }
})

test('o controle diagonal respeita a velocidade declarada antes de integrar a posição', async () => {
  const config = await load2dFixture()
  const session = await createSimulation({ ...config, rules: turtle })
  try {
    session.step(
      [{ playerSlot: 1, seatEpoch: 1, seq: 1, tick: 1, action: 'move', values: [1, 1] }],
      [],
    )
    const entity = session.state.entities.find((e) => e.ownerSlot === 1)
    if (!entity) throw new Error('Entidade ausente.')
    expect(Math.hypot(...entity.velocity)).toBeLessThanOrEqual(5 + 1e-9)
    expect(Math.hypot(...entity.position)).toBeLessThanOrEqual(5 / 30 + 1e-9)
    expect(entity.position[0]).toBeGreaterThan(0)
    expect(entity.position[1]).toBeGreaterThan(0)
  } finally {
    session.dispose()
  }
})

test('a revisão pública não revela se uma condição privada aceitou o comando', async () => {
  const config = await load2dFixture()
  const probe = await createSimulation({ ...config, rules: cards })
  const card = probe.readPrivateState(1).entities[0]?.fields[0]?.value
  probe.dispose()
  if (!card || typeof card !== 'object' || card.kind !== 'choice')
    throw new Error('Carta privada ausente.')
  const rules = {
    ...cards,
    actions: [
      ...cards.actions,
      {
        id: 'private-request',
        trigger: 'input',
        allowedRoles: ['player'],
        phaseIds: [],
        arguments: [],
        condition: {
          kind: 'binary',
          op: 'eq',
          left: {
            kind: 'entity-field',
            target: { kind: 'actor', definitionId: 'hand' },
            fieldId: 'card',
          },
          right: { kind: 'literal', value: card },
        },
        effects: [
          {
            kind: 'set-entity',
            target: { kind: 'actor', definitionId: 'hand' },
            fieldId: 'card',
            value: { kind: 'literal', value: card },
          },
        ],
      },
    ],
  }
  const a = await createSimulation({ ...config, rules })
  let b: Awaited<ReturnType<typeof createSimulation>> | undefined
  try {
    for (let n = 1; n <= 16; n++) {
      const candidate = await createSimulation({
        ...config,
        rules,
        seed: { ...config.seed, private: [n, 44, 77, 88, 99, 111, 222, 333] },
      })
      const other = candidate.readPrivateState(1).entities[0]?.fields[0]?.value
      if (JSON.stringify(other) !== JSON.stringify(card)) {
        b = candidate
        break
      }
      candidate.dispose()
    }
    if (!b) throw new Error('Fixture precisa de duas cartas diferentes.')
    const command = {
      playerSlot: 1 as const,
      seatEpoch: 1,
      cursor: 1,
      operationId: 'a0000000-0000-4000-8000-000000000001',
      expectedRevision: 0,
      authorizedRewindTick: null,
      action: 'private-request',
      entityId: 1,
      values: [],
    }
    const accepted = a.step([], [command]),
      rejected = b.step([], [command])
    expect(accepted.outcomes[0]?.accepted).toBe(true)
    expect(rejected.outcomes[0]?.accepted).toBe(false)
    expect(accepted.publicHash).toBe(rejected.publicHash)
    expect(accepted.publicState).toEqual(rejected.publicState)
  } finally {
    a.dispose()
    b?.dispose()
  }
})
