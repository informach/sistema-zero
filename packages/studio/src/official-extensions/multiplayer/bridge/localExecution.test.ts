import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import { prepareAuthoringSession } from '@sistemazero/multiplayer-client/authoring'
import {
  createHostBridge,
  createSandboxBridge,
  type SandboxBridge,
} from '@sistemazero/multiplayer-client/bridge'
import race from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import { roomConfig, SCENARIOS } from '../simulator/__tests__/scenarios'
import type { LocalRoomClient } from '../simulator/roomClient'
import { openLocalRoom } from '../simulator/roomClient'
import { createLocalMultiplayerExecution, type LocalMultiplayerExecution } from './localExecution'

const realWorker = () =>
  new Worker(new URL('../simulator/room.worker.ts', import.meta.url).href, { type: 'module' })
async function room(rules: unknown = SCENARIOS.cooperation2d.rules) {
  const client = await openLocalRoom(await roomConfig(rules), { createWorker: realWorker })
  await client.join(1)
  await client.join(2)
  await client.start()
  return client
}
function states(sandbox: SandboxBridge) {
  const received: ConfirmedSnapshot[] = []
  let waiter: ((value: ConfirmedSnapshot) => void) | null = null
  const release = sandbox.bridge.subscribeState((snapshot) => {
    received.push(snapshot)
    const ready = waiter
    waiter = null
    ready?.(snapshot)
  })
  return {
    received,
    release,
    next: () =>
      new Promise<ConfirmedSnapshot>((resolve) => {
        waiter = resolve
      }),
  }
}
async function endpoints(client: LocalRoomClient, slot: 1 | 2, rules: unknown) {
  const owner = new AbortController()
  const source = await createLocalMultiplayerExecution({
    room: client,
    slot,
    rules,
    signal: owner.signal,
  })
  return { ...(await connect(source)), owner }
}
async function connect(source: LocalMultiplayerExecution) {
  const ports = new MessageChannel()
  const host = await createHostBridge({
    port: ports.port1,
    context: source.context,
    rules: source.rules,
    sink: source.sink,
    signal: source.signal,
  })
  const sandbox = await createSandboxBridge({
    port: ports.port2,
    context: source.context,
    rules: source.rules,
  })
  const observed = states(sandbox)
  const first = observed.next()
  source.attach(host)
  await first
  return {
    source,
    host,
    sandbox,
    observed,
    async close() {
      await source.close()
      sandbox.dispose()
      observed.release()
    },
  }
}

test('fonte da execução leva o privado real da própria vaga às portas reais', async () => {
  const client = await room(SCENARIOS.turns2d.rules)
  const one = await endpoints(client, 1, SCENARIOS.turns2d.rules)
  const two = await endpoints(client, 2, SCENARIOS.turns2d.rules)
  try {
    for (const run of [one, two]) {
      const snapshot = run.observed.received.at(-1)!
      expect(snapshot.privateState.playerSlot).toBe(run.source.context.playerSlot)
      expect(
        snapshot.privateState.entities.every(
          (entity) => entity.ownerSlot === run.source.context.playerSlot,
        ),
      ).toBe(true)
      expect(run.source.context.nonce).toMatch(/^[0-9a-f]{32}$/)
      expect(/checkpoint|privateStates|seed/.test(JSON.stringify(snapshot))).toBe(false)
    }
    expect(one.source.context.nonce).not.toBe(two.source.context.nonce)
    const first = one.observed.next(),
      second = two.observed.next()
    await client.step()
    await first
    await second
    expect(one.observed.received.at(-1)!.publicState.tick).toBe(client.snapshot!.stats.tick)
  } finally {
    await one.close()
    await two.close()
    await client.dispose()
  }
}, 30000)

test('ACK confirma encaminhamento; o resultado verdadeiro chega depois do tick do kernel', async () => {
  const client = await room()
  const run = await endpoints(client, 1, SCENARIOS.cooperation2d.rules)
  try {
    const before = run.observed.received.at(-1)!
    expect(run.sandbox.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(true)
    expect(await run.sandbox.bridge.sendAction({ action: 'collect', values: [20, 0, 1, 0] })).toBe(
      true,
    )
    expect(run.observed.received.at(-1)!.publicState.tick).toBe(before.publicState.tick)
    const changed = run.observed.next()
    await client.step()
    const snapshot = await changed
    expect(snapshot.outcomes.length).toBeGreaterThan(0)
    expect(snapshot.outcomes.every((outcome) => outcome.playerSlot === 1)).toBe(true)
    await run.source.close()
    expect(run.sandbox.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
  } finally {
    await run.close()
    await client.dispose()
  }
}, 30000)

test('reset revoga a fonte antes de a sala nova receber qualquer intenção antiga', async () => {
  const client = await room()
  const run = await endpoints(client, 1, SCENARIOS.cooperation2d.rules)
  try {
    const resetting = client.reset()
    expect(run.source.signal.aborted).toBe(true)
    expect(await run.source.closed).toBe('replaced')
    await resetting
    await client.start()
    const before = client.snapshot!.stats.tick
    expect(run.sandbox.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
    await expect(
      run.source.sink.sendAction(
        { action: 'collect', values: [20, 0, 1, 0] },
        new AbortController().signal,
      ),
    ).rejects.toThrow()
    expect(client.snapshot!.stats.tick).toBe(before)
  } finally {
    await run.close()
    await client.dispose()
  }
}, 30000)

test('descartar o sandbox preserva a participação e sair explicitamente a encerra no kernel', async () => {
  const client = await room()
  const run = await endpoints(client, 1, SCENARIOS.cooperation2d.rules)
  try {
    run.sandbox.dispose()
    expect(await run.source.closed).toBe('disposed')
    await run.source.close()
    await client.step()
    expect(client.snapshot!.stats.players).toEqual([1, 2])
    const reopened = await endpoints(client, 1, SCENARIOS.cooperation2d.rules)
    try {
      await reopened.sandbox.bridge.leave()
      expect(await reopened.source.closed).toBe('left')
      await reopened.source.close()
      await client.step()
      expect(client.snapshot!.stats.players).toEqual([2])
    } finally {
      await reopened.close()
    }
  } finally {
    await run.close()
    await client.dispose()
  }
}, 30000)

function scoringRules() {
  return {
    ...race,
    actions: [
      ...race.actions,
      {
        id: 'score-every-tick',
        trigger: 'tick',
        allowedRoles: [],
        phaseIds: [],
        arguments: [],
        condition: { kind: 'literal', value: true },
        effects: Array.from({ length: 25 }, () => ({
          kind: 'score',
          teamId: 'family',
          value: { kind: 'literal', value: 1 },
        })),
      },
    ],
  }
}

test('fonte prepara o SDK com a confirmação própria e atualiza consultas pelo Worker e portas reais', async () => {
  const rules = scoringRules(),
    client = await room(rules),
    run = await endpoints(client, 1, rules)
  let connect: (bridge: SandboxBridge) => void = () => {}
  const opening = new Promise<SandboxBridge>((resolve) => {
    connect = resolve
  })
  const errors: unknown[] = []
  const noEngineInThisTest = () => {
    throw new Error('Este ensaio confere a fonte e o SDK, sem oferecer vínculos de motor.')
  }
  let disposed = 0
  const session = prepareAuthoringSession({
    connection: opening,
    rules: run.source.rules,
    declarationRules: run.source.rules,
    context: run.source.context,
    initial: run.source.initial,
    signal: run.source.signal,
    presentation: {
      bindPlayer: noEngineInThisTest,
      usePlayerControls: noEngineInThisTest,
      followPlayer: noEngineInThisTest,
      dispose() {
        disposed++
      },
    },
    onError(error) {
      errors.push(error)
    },
  })
  try {
    const initial = run.source.initial
    expect(initial.privateState.playerSlot).toBe(1)
    expect(initial.privateState.entities).toHaveLength(1)
    expect(initial.privateState.entities.every((entity) => entity.ownerSlot === 1)).toBe(true)
    Reflect.set(initial.publicState, 'players', [])
    expect(run.source.initial.publicState.players).toEqual([1, 2])
    expect(session.api.myPlayer()).toBe(1)
    expect(session.api.playerCount()).toBe(2)
    expect(session.api.teamScore('family')).toBe(25)
    connect(run.sandbox)
    await session.ready
    session.start()
    const next = run.observed.next()
    await client.step()
    const confirmed = await next
    expect(confirmed.publicState.teams.find((team) => team.teamId === 'family')?.score).toBe(50)
    expect(session.api.teamScore('family')).toBe(50)
    await client.reset()
    expect(() => session.api.teamScore('family')).toThrow()
    expect(() => run.source.initial).toThrow()
    expect(disposed).toBe(1)
    expect(errors).toEqual([])
  } finally {
    connect(run.sandbox)
    session.dispose()
    await run.close()
    await client.dispose()
  }
}, 30000)

test('carregar a janela não perde os efeitos confirmados antes do vínculo', async () => {
  const rules = scoringRules(),
    client = await room(rules)
  const owner = new AbortController()
  const source = await createLocalMultiplayerExecution({
    room: client,
    slot: 1,
    rules,
    signal: owner.signal,
  })
  try {
    await client.step(3)
    const run = await connect(source)
    try {
      const effects = run.observed.received[0]!.effects.filter((effect) => effect.kind === 'score')
      expect(effects).toHaveLength(100) // O tick inicial e mais três confirmados durante a carga.
      expect(new Set(effects.map((effect) => effect.effectId)).size).toBe(100)
      const next = run.observed.next()
      await client.step()
      const snapshot = await next
      expect(snapshot.effects.filter((effect) => effect.kind === 'score')).toHaveLength(25)
    } finally {
      await run.close()
    }
  } finally {
    await source.close()
    await client.dispose()
  }
}, 30000)

test('aborto durante abertura espera a assinatura real e não ocupa uma vaga de observador', async () => {
  const client = await room()
  const owner = new AbortController()
  const sources: LocalMultiplayerExecution[] = []
  try {
    const opening = createLocalMultiplayerExecution({
      room: client,
      slot: 1,
      rules: SCENARIOS.cooperation2d.rules,
      signal: owner.signal,
    })
    owner.abort()
    await expect(opening).rejects.toThrow()
    for (let index = 0; index < 16; index++)
      sources.push(
        await createLocalMultiplayerExecution({
          room: client,
          slot: 1,
          rules: SCENARIOS.cooperation2d.rules,
          signal: new AbortController().signal,
        }),
      )
    expect(sources).toHaveLength(16)
    expect(client.closed).toBe(false)
  } finally {
    for (const source of sources) await source.close()
    await client.dispose()
  }
}, 30000)

test('janela que não carrega encerra no orçamento, sem truncar efeitos nem parar a outra vaga', async () => {
  const rules = scoringRules(),
    client = await room(rules),
    errors: unknown[] = []
  const source = await createLocalMultiplayerExecution({
    room: client,
    slot: 1,
    rules,
    signal: new AbortController().signal,
    onError: (error) => errors.push(error),
  })
  try {
    for (let tick = 0; tick < 430 && !source.signal.aborted; tick++) await client.step()
    expect(source.signal.aborted).toBe(true)
    expect(await source.closed).toBe('runtime-budget')
    expect(errors).toHaveLength(1)
    expect(client.closed).toBe(false)
    const other = await createLocalMultiplayerExecution({
      room: client,
      slot: 2,
      rules,
      signal: new AbortController().signal,
    })
    try {
      expect(other.context.playerSlot).toBe(2)
    } finally {
      await other.close()
    }
  } finally {
    await source.close()
    await client.dispose()
  }
}, 180000)
