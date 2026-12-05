import { expect, test } from 'bun:test'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import { AUTHORING_HANDLER_LIMIT } from '@sistemazero/multiplayer-client/authoring'
import { authoringSessionFixture } from '../../../../../multiplayer-client/tests/support/authoring-session-fixture'
import { PYTHON_MULTIPLAYER_LIMITS, preparePythonAuthoringSession } from './backend'

async function fixture() {
  const data = await authoringSessionFixture()
  const handles = new Map([['local_generation_1', 12]])
  const owner = preparePythonAuthoringSession({
    ...data.options,
    connection: Promise.resolve(data.connection),
    resolveHandle(token) {
      const handle = handles.get(token)
      if (handle === undefined) throw new TypeError('Referência antiga ou de outra execução')
      return handle
    },
  })
  await owner.ready
  return {
    ...data,
    abort: () => data.owner.abort(),
    owner,
    backend: owner.backend,
    handles,
    async close() {
      owner.dispose()
      await data.close()
    },
  }
}
const value = (raw: string) => {
  const reply = JSON.parse(raw)
  expect(reply.ok).toBe(true)
  return reply.value
}
const error = (raw: string, code = 'invalid') =>
  expect(JSON.parse(raw)).toEqual({ ok: false, error: code })

test('real SDK queries own confirmation, never private globals, authority or owner methods', async () => {
  const data = await fixture()
  try {
    expect(value(data.backend.query('my_player', '[]'))).toBe(1)
    expect(value(data.backend.query('player_count', '[]'))).toBe(4)
    expect(value(data.backend.query('for_each_player', '[]'))).toEqual([1, 2, 3, 4])
    expect(value(data.backend.query('shared_value', '["captain"]'))).toEqual({
      kind: 'player-ref',
      slot: 1,
    })
    expect(value(data.backend.query('round_result', '[]'))).toBe(null)
    error(data.backend.query('shared_value', '["secret-clock"]'))
    for (const name of ['context', 'accept', 'start', 'dispose', '__proto__', 'constructor'])
      error(data.backend.query(name, '[]'))
    expect(Object.keys(data.backend).sort()).toEqual([
      'failed',
      'poll',
      'query',
      'request',
      'rule',
      'subscribe',
    ])
    expect(Object.getPrototypeOf(data.backend)).toBe(null)
    expect(Object.isFrozen(data.backend)).toBe(true)
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
})

test('forwarding over MessageChannel does not invent a result; only kernel confirmation queues events', async () => {
  const data = await fixture()
  try {
    value(data.backend.subscribe('when_shared_changed', 'counter', 1))
    data.owner.start()
    expect(value(await data.backend.request('request_action', '["update",[7,1]]'))).toBe(null)
    expect(value(data.backend.query('shared_value', '["counter"]'))).toBe(0)
    expect(value(data.backend.poll()).events).toEqual([])
    await data.confirm()
    expect(value(data.backend.query('shared_value', '["counter"]'))).toBe(7)
    expect(value(data.backend.poll()).events).toEqual([1])
    expect(value(data.backend.poll()).events).toEqual([])
    error(await data.backend.request('request_action', '["missing",[]]'))
    error(await data.backend.request('request_action', '["update",[999,0]]'))
    expect(data.errors).toEqual([])
  } finally {
    await data.close()
  }
})

test('start callbacks are queued once and late registration waits for Python collection', async () => {
  const data = await fixture()
  try {
    value(data.backend.subscribe('when_started', undefined, 1))
    expect(value(data.backend.poll()).events).toEqual([])
    data.owner.start()
    data.owner.start()
    expect(value(data.backend.poll()).events).toEqual([1])
    value(data.backend.subscribe('when_started', null, 2))
    expect(value(data.backend.poll()).events).toEqual([2])
    expect(value(data.backend.poll()).events).toEqual([])
    error(data.backend.subscribe('when_started', null, 2))
    error(data.backend.subscribe('when_started', 'counter', 3))
    error(data.backend.subscribe('when_shared_changed', 'secret-clock', 3))
  } finally {
    await data.close()
  }
})

test('all 64 handler slots are usable and bad ids do not consume a slot', async () => {
  const data = await fixture()
  try {
    for (const id of [0, -1, NaN, 1.5, '1']) error(data.backend.subscribe('when_started', null, id))
    expect(PYTHON_MULTIPLAYER_LIMITS.handlers).toBe(AUTHORING_HANDLER_LIMIT)
    for (let id = 1; id <= AUTHORING_HANDLER_LIMIT; id++)
      value(data.backend.subscribe('when_started', null, id))
    error(data.backend.subscribe('when_started', null, AUTHORING_HANDLER_LIMIT + 1))
    data.owner.start()
    expect(value(data.backend.poll()).events).toHaveLength(AUTHORING_HANDLER_LIMIT)
  } finally {
    await data.close()
  }
})

test('native operations require the execution registry and never accept a stale generation', async () => {
  const data = await fixture()
  try {
    value(await data.backend.request('bind_player', '["local_generation_1",2]'))
    value(await data.backend.request('use_player_controls', '["local_generation_1"]'))
    value(await data.backend.request('follow_player', '["local_generation_1"]'))
    expect(data.presentationCalls).toEqual([
      ['bind', 12, 2],
      ['controls', 12],
      ['camera', 12],
    ])
    data.handles.clear()
    error(await data.backend.request('bind_player', '["local_generation_1",2]'))
    error(await data.backend.request('follow_player', '[{"id":"local_generation_1"}]'))
    error(await data.backend.request('bind_player', '["foreign",5]'))
    expect(data.presentationCalls).toHaveLength(3)
  } finally {
    await data.close()
  }
})

test('rule declarations and builders use the common approved rule artifact', async () => {
  const data = await fixture()
  try {
    expect(value(data.backend.rule('my_player', '{}'))).toEqual({
      kind: 'player',
      source: 'actor',
      iteratorId: null,
    })
    const field = data.rules.globals.find((field) => field.id === 'counter')
    value(data.backend.rule('define_shared', JSON.stringify(field)))
    error(data.backend.rule('define_shared', JSON.stringify({ ...field, initialValue: 9 })))
    error(data.backend.rule('__proto__', '{}'))
    error(data.backend.rule('dispose', '{}'))
    error(data.backend.rule('my_player', '[]'))
    expect(value(data.backend.query('shared_value', '["counter"]'))).toBe(0)
  } finally {
    await data.close()
  }
})

test('malformed, excessive or wrong-arity data never reaches a request or engine callback', async () => {
  const data = await fixture()
  try {
    for (const raw of [
      'null',
      '{}',
      '[1]',
      '[true]',
      '[1,2]',
      '[NaN]',
      '[9007199254740992]',
      `${'['.repeat(80)}0${']'.repeat(80)}`,
    ])
      error(data.backend.query('my_player', raw))
    error(data.backend.query('my_player', ' '.repeat(PYTHON_MULTIPLAYER_LIMITS.wire_chars + 1)))
    error(await data.backend.request('request_action', '["update",[null,0]]'))
    error(await data.backend.request('follow_player', '["../port"]'))
    expect(data.presentationCalls).toEqual([])
    expect(value(data.backend.query('my_player', '[]'))).toBe(1)
  } finally {
    await data.close()
  }
})

test('abort and a normally closed real port revoke callbacks and old queries', async () => {
  for (const reason of ['abort', 'port']) {
    const data = await fixture()
    try {
      value(data.backend.subscribe('when_started', null, 1))
      data.owner.start()
      if (reason === 'abort') data.abort()
      else await data.host.close()
      await data.connection.closed
      await Promise.resolve()
      error(data.backend.poll(), 'unavailable')
      error(data.backend.query('my_player', '[]'), 'unavailable')
      error(await data.backend.request('follow_player', '["local_generation_1"]'), 'unavailable')
      expect(data.presentationCalls).toEqual([['dispose']])
    } finally {
      await data.close()
    }
  }
})

test('Python failure closes only its execution and never exposes author exception text', async () => {
  const first = await fixture(),
    second = await fixture()
  try {
    first.backend.failed('secret author error with a token')
    expect(await first.host.closed).toBe('disposed')
    error(first.backend.poll(), 'unavailable')
    expect(String(first.errors[0])).not.toContain('secret author')
    expect(value(second.backend.query('my_player', '[]'))).toBe(1)
    first.backend.failed('callback')
    expect(first.errors).toHaveLength(1)
  } finally {
    await first.close()
    await second.close()
  }
})

test('revocation while a real request is in flight rejects its late forwarding acknowledgement', async () => {
  const data = await fixture()
  try {
    const request = data.backend.request('request_action', '["update",[4,1]]')
    data.abort()
    error(await request, 'unavailable')
    error(data.backend.query('shared_value', '["counter"]'), 'unavailable')
    expect(data.presentationCalls).toEqual([['dispose']])
  } finally {
    await data.close()
  }
})

test('missing native capability or rejected preparation releases the physically opening port', async () => {
  for (const invalidOption of ['resolver', 'identity']) {
    const data = await authoringSessionFixture()
    try {
      expect(() =>
        preparePythonAuthoringSession({
          ...data.options,
          connection: Promise.resolve(data.connection),
          resolveHandle: invalidOption === 'resolver' ? undefined! : () => 1,
          context: invalidOption === 'identity' ? { ...data.context, nonce: 'bad' } : data.context,
        }),
      ).toThrow()
      expect(await data.host.closed).toBe('disposed')
      expect(data.presentationCalls).toEqual([['dispose']])
    } finally {
      await data.close()
    }
  }
})

test('a bounded event queue fails its execution instead of dropping confirmed notifications', async () => {
  const data = await fixture()
  try {
    for (let id = 1; id <= AUTHORING_HANDLER_LIMIT; id++)
      value(data.backend.subscribe('when_shared_changed', 'counter', id))
    data.owner.start()
    const rounds = Math.ceil(PYTHON_MULTIPLAYER_LIMITS.events / AUTHORING_HANDLER_LIMIT)
    for (let i = 0; i < rounds && data.errors.length === 0; i++) {
      // First change is 1, not the unchanged initial 0. Each comes from the real kernel.
      const changed = data.command('update', [(i + 1) % 10, 0])
      // The real port enforces its packet rate. Use the room's actual tick cadence.
      await new Promise((resolve) =>
        setTimeout(resolve, 1000 / MULTIPLAYER_LIMITS_V1.authoritativeHz),
      )
      await Promise.race([data.apply(changed), data.host.closed])
    }
    expect(data.errors).toHaveLength(1)
    expect(await data.host.closed).toBe('disposed')
    error(data.backend.poll(), 'unavailable')
    expect(String(data.errors[0])).toContain('mais eventos')
  } finally {
    await data.close()
  }
}, 20_000)
