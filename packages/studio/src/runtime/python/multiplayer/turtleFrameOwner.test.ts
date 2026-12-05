import { afterAll, expect, test } from 'bun:test'
import type { PlayerInput } from '@sistemazero/core/multiplayer'
import { authoringFixture } from '../../../../../multiplayer-client/tests/support/authoring-fixture'
import { authorizedView } from '../../../official-extensions/multiplayer/adapter-runtime-contract'
import { PYTHON_TURTLE_PRESENTATION } from '../../../official-extensions/multiplayer/adapters/pythonTurtlePresentation'
import { createPythonTurtleRuntimeBridge } from '../../../official-extensions/multiplayer/adapters/pythonTurtleRuntimeBridge'
import { simulatorControls } from '../../../official-extensions/multiplayer/simulator/rulesControls'
import { installRecordingCanvas } from '../turtle/__fixtures__/recordingCanvas'
import { createTurtleRenderer } from '../turtle/renderer'
import { createTurtleFrameOwner } from './turtleFrameOwner'

const canvas = installRecordingCanvas()
afterAll(() => canvas.restore())
const source = (actorId = 100, itemId = 7) =>
  JSON.stringify({
    actorId,
    items: [itemId],
    visible: true,
    parts: [
      {
        kind: 'polygon',
        itemId,
        points: [
          [0, 0],
          [10, 0],
          [0, -10],
        ],
        fill: '#ab1234',
        outline: '',
        width: 1,
      },
    ],
  })
async function setup(delayFlush = false) {
  const data = await authoringFixture()
  const container = document.createElement('div')
  const renderer = createTurtleRenderer(container, { activityPresentation: true })
  const request = (operations: unknown[]) =>
    renderer.exchange(JSON.stringify({ version: 1, operations, query: { type: 'present' } }), [])
  await request([
    { op: 'open' },
    { op: 'create', id: 7, kind: 'polygon' },
    {
      op: 'patch',
      id: 7,
      points: [
        [0, 0],
        [10, 0],
        [0, -10],
      ],
      fill: '#ab1234',
      outline: '',
      width: 1,
    },
    { op: 'actor', id: 100, items: [7], x: 0, y: 0, visible: true },
  ])
  const definitions = data.rules.entities.map((item) => item.id)
  const base = createPythonTurtleRuntimeBridge({
    target: renderer.presentation,
    definitions,
    appearance: definitions.map((id) =>
      id === 'hero'
        ? { role: 'turtle', size: 10, colorField: 'field.token' }
        : { role: 'marker', shape: 'circle', size: 5, color: '#22bb33' },
    ),
    palette: ['#22bb33'],
    descriptor: PYTHON_TURTLE_PRESENTATION,
    controls: simulatorControls(data.rules),
    drawingBudget: 32,
    authoringControls: true,
  })
  let resume: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    resume = resolve
  })
  const owner = createTurtleFrameOwner({
    base: delayFlush
      ? {
          ...base,
          flush: async () => {
            await gate
            await base.flush()
          },
        }
      : base,
    native: renderer.native,
    playerSlot: 1,
    seatEpoch: data.context.seatEpoch,
  })
  const state = { publicState: data.initial.publicState, privateState: data.initial.privateState }
  owner.runtime.validateState(state)
  const indices = new Map(definitions.map((id, index) => [id, index]))
  for (const entity of state.publicState.entities)
    owner.runtime.createReplica(authorizedView(entity, state, indices))
  await base.flush()
  const entity = state.publicState.entities.find(
    (item) => item.playerBinding && item.ownerSlot === 1,
  )
  if (!entity) throw new Error('O kernel não forneceu o jogador da fixture.')
  const signal = new AbortController()
  async function capture() {
    const result = await owner.handle({ op: 'capture', source: source() }, signal.signal)
    if (!result.ok || result.token === null) throw new Error('Captura recusada.')
    return result.token
  }
  const bind = (token: string, generation = entity.generation) =>
    owner.handle(
      {
        op: 'bind-player',
        token,
        player: 1,
        entityId: entity.entityId,
        generation,
        definitionId: entity.definitionId,
      },
      signal.signal,
    )
  const inputs: PlayerInput[] = []
  base.subscribeInput((input) => inputs.push(input))
  return {
    owner,
    renderer,
    entity,
    state,
    base,
    signal,
    capture,
    bind,
    resume,
    request,
    inputs,
    close() {
      resume()
      owner.runtime.dispose()
      renderer.dispose()
      data.dispose()
    },
  }
}

test('capture alone is no adoption; the exact confirmed entity adopts real renderer items', async () => {
  const f = await setup()
  try {
    const token = await f.capture()
    expect(f.renderer.missionPose(100)).not.toBeNull()
    expect(await f.bind(token, f.entity.generation + 1)).toEqual({ ok: false, reason: 'invalid' })
    expect(await f.bind(token)).toEqual({ ok: true, token: null })
    expect(f.renderer.missionPose(100)).toBeNull()
    expect(await f.owner.handle({ op: 'use-controls', token }, f.signal.signal)).toEqual({
      ok: true,
      token: null,
    })
    expect(await f.owner.handle({ op: 'follow-player', token }, f.signal.signal)).toEqual({
      ok: true,
      token: null,
    })
    expect(f.base.personal().camera).toBe('seguir')
    expect(await f.owner.handle({ op: 'release', token }, f.signal.signal)).toEqual({
      ok: true,
      token: null,
    })
    expect(f.renderer.missionPose(100)).not.toBeNull()
    expect(f.base.personal().camera).toBe('quadro')
    expect(await f.bind(token)).toEqual({ ok: false, reason: 'invalid' })
  } finally {
    f.close()
  }
})

test('ending Python revokes operations and camera but preserves the room appearance', async () => {
  const f = await setup()
  try {
    const token = await f.capture()
    expect(await f.bind(token)).toEqual({ ok: true, token: null })
    await f.owner.handle({ op: 'follow-player', token }, f.signal.signal)
    f.owner.endExecution()
    expect(f.base.personal().camera).toBe('quadro')
    expect(f.renderer.missionPose(100)).toBeNull()
    expect(await f.owner.handle({ op: 'use-controls', token }, f.signal.signal)).toEqual({
      ok: false,
      reason: 'unavailable',
    })
    expect(f.base.counts().replicas).toBe(f.state.publicState.entities.length)
  } finally {
    f.close()
  }
})

test('generation replacement retires the model without restoring its local painted source', async () => {
  const f = await setup()
  try {
    const token = await f.capture()
    expect(await f.bind(token)).toEqual({ ok: true, token: null })
    f.owner.runtime.validateState({
      ...f.state,
      publicState: {
        ...f.state.publicState,
        entities: f.state.publicState.entities.map((item) =>
          item === f.entity ? { ...item, generation: item.generation + 1 } : item,
        ),
      },
    })
    expect(await f.owner.handle({ op: 'use-controls', token }, f.signal.signal)).toEqual({
      ok: false,
      reason: 'invalid',
    })
    expect(f.renderer.missionPose(100)).toBeNull()
  } finally {
    f.close()
  }
})

test('cancellation while the real renderer flush is pending cannot adopt afterward', async () => {
  const f = await setup(true)
  try {
    const token = await f.capture()
    const pending = f.bind(token)
    f.signal.abort()
    f.resume()
    expect(await pending).toEqual({ ok: false, reason: 'unavailable' })
    expect(f.renderer.missionPose(100)).not.toBeNull()
  } finally {
    f.close()
  }
})

test('an authoritative generation changing during flush is refused before adoption', async () => {
  const f = await setup(true)
  try {
    const token = await f.capture()
    const pending = f.bind(token)
    f.owner.runtime.validateState({
      ...f.state,
      publicState: {
        ...f.state.publicState,
        entities: f.state.publicState.entities.map((item) =>
          item === f.entity ? { ...item, generation: item.generation + 1 } : item,
        ),
      },
    })
    f.resume()
    expect(await pending).toEqual({ ok: false, reason: 'invalid' })
    expect(f.renderer.missionPose(100)).not.toBeNull()
  } finally {
    f.close()
  }
})

test('a costume refresh preserves actor identity and rejects forged or stale screen items', async () => {
  const f = await setup()
  try {
    const token = await f.capture()
    await f.bind(token)
    expect(
      await f.owner.handle({ op: 'refresh', token, source: source(101) }, f.signal.signal),
    ).toEqual({ ok: false, reason: 'invalid' })
    expect(
      await f.owner.handle({ op: 'refresh', token, source: source(100, 9) }, f.signal.signal),
    ).toEqual({ ok: false, reason: 'invalid' })
    expect(
      await f.owner.handle({ op: 'refresh', token, source: source() }, f.signal.signal),
    ).toEqual({ ok: true, token: null })
    expect(await f.owner.handle({ op: 'capture', source: source() }, f.signal.signal)).toEqual({
      ok: false,
      reason: 'invalid',
    })
    await f.request([{ op: 'open' }])
    expect(await f.owner.handle({ op: 'use-controls', token }, f.signal.signal)).toEqual({
      ok: false,
      reason: 'invalid',
    })
  } finally {
    f.close()
  }
})

test('reusing the same seat after a new admission revokes this execution immediately', async () => {
  const f = await setup()
  try {
    const token = await f.capture()
    expect(await f.bind(token)).toEqual({ ok: true, token: null })
    expect(() =>
      f.owner.runtime.validateState({
        ...f.state,
        privateState: {
          ...f.state.privateState,
          seatEpoch: f.state.privateState.seatEpoch + 1,
        },
      }),
    ).toThrow()
    expect(await f.owner.handle({ op: 'use-controls', token }, f.signal.signal)).toEqual({
      ok: false,
      reason: 'unavailable',
    })
    expect(f.renderer.missionPose(100)).toBeNull()
  } finally {
    f.close()
  }
})

test('a forged actor can name a capture but never gains a real renderer binding', async () => {
  const f = await setup()
  try {
    const captured = await f.owner.handle({ op: 'capture', source: source(101) }, f.signal.signal)
    if (!captured.ok || captured.token === null) throw new Error('Expected an opaque model capture')
    expect(await f.bind(captured.token)).toEqual({ ok: false, reason: 'invalid' })
    expect(f.renderer.missionPose(100)).not.toBeNull()
    expect(
      await f.owner.handle({ op: 'use-controls', token: captured.token }, f.signal.signal),
    ).toEqual({ ok: false, reason: 'invalid' })
  } finally {
    f.close()
  }
})

test('a local capture registry is bounded, cleanup frees capacity, and no token is recycled', async () => {
  const f = await setup()
  try {
    const tokens: string[] = []
    for (let index = 0; index < 128; index++) {
      const result = await f.owner.handle(
        { op: 'capture', source: source(100 + index) },
        f.signal.signal,
      )
      if (!result.ok || result.token === null)
        throw new Error('Registry refused before its canonical limit')
      tokens.push(result.token)
    }
    expect(new Set(tokens).size).toBe(128)
    expect(await f.owner.handle({ op: 'capture', source: source(300) }, f.signal.signal)).toEqual({
      ok: false,
      reason: 'invalid',
    })
    const old = tokens[0]
    if (!old) throw new Error('Missing initial capture')
    expect(await f.owner.handle({ op: 'release', token: old }, f.signal.signal)).toEqual({
      ok: true,
      token: null,
    })
    const replacement = await f.owner.handle(
      { op: 'capture', source: source(100) },
      f.signal.signal,
    )
    expect(replacement.ok).toBe(true)
    expect(replacement).toMatchObject({ ok: true, token: expect.any(String) })
    if (replacement.ok && replacement.token !== null)
      expect(tokens).not.toContain(replacement.token)
  } finally {
    f.close()
  }
})

test('native preparation waits for the actual renderer and refuses an ended execution', async () => {
  const f = await setup(true)
  try {
    let completed = false
    const pending = f.owner.handle({ op: 'prepare' }, f.signal.signal).then((result) => {
      completed = true
      return result
    })
    await Promise.resolve()
    expect(completed).toBe(false)
    f.resume()
    expect(await pending).toEqual({ ok: true, token: null })
    expect(f.renderer.missionPose(100)).not.toBeNull()
    f.owner.endExecution()
    expect(await f.owner.handle({ op: 'prepare' }, f.signal.signal)).toEqual({
      ok: false,
      reason: 'unavailable',
    })
  } finally {
    f.close()
  }
})
