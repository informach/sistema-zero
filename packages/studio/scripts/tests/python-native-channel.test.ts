import { expect, test } from 'bun:test'
import { BRIDGE_DEADLINE_MS } from '@sistemazero/multiplayer-client/bridge'
import {
  createTurtleNativeReceiver,
  createTurtleNativeRequester,
  type TurtleNativeReceiverOptions,
} from '../../src/runtime/python/multiplayer/nativeChannel'
import {
  TurtleNativeProtocolError,
  writeTurtleNativeRequest,
} from '../../src/runtime/python/multiplayer/nativeProtocol'

const identity = {
  projectId: 'native_turtle',
  revision: 'a'.repeat(64),
  runtimeManifestSha256: 'b'.repeat(64),
  instanceId: 'frame_1',
  runId: 'run_1',
  writerEpoch: null,
}
const command = JSON.stringify({ op: 'release', token: 'native_1' })
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 20))
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}
function pair(
  handle: TurtleNativeReceiverOptions['handle'] = async () => ({ ok: true, token: null }),
) {
  const ports = new MessageChannel(),
    owner = new AbortController()
  let failures = 0
  const onFailure = () => {
    failures++
    owner.abort()
  }
  const client = createTurtleNativeRequester({
    port: ports.port1,
    identity,
    signal: owner.signal,
    onFailure,
  })
  const server = createTurtleNativeReceiver({
    port: ports.port2,
    identity,
    signal: owner.signal,
    onFailure,
    handle,
  })
  return {
    client,
    server,
    owner,
    failures: () => failures,
    close() {
      owner.abort()
      client.dispose()
      server.dispose()
    },
  }
}

test('real local ports preserve bounded native results without granting game outcomes', async () => {
  let calls = 0
  const p = pair(async () =>
    ++calls === 1 ? { ok: false, reason: 'invalid' } : { ok: true, token: null },
  )
  try {
    expect(await p.client.request(command)).toEqual({ ok: false, reason: 'invalid' })
    expect(await p.client.request(command)).toEqual({ ok: true, token: null })
    expect(calls).toBe(2)
    expect(p.failures()).toBe(0)
    expect(Object.getPrototypeOf(p.client)).toBeNull()
    expect(Object.getPrototypeOf(p.server)).toBeNull()
  } finally {
    p.close()
  }
})

test('the receiver serializes requests and owner abort fences queued work and late replies', async () => {
  const gate = deferred<void>()
  let calls = 0,
    mutations = 0,
    signal: AbortSignal | undefined
  const p = pair(async (_command, current) => {
    calls++
    signal = current
    await gate.promise
    if (!current.aborted) mutations++
    return { ok: true, token: null }
  })
  try {
    const one = p.client.request(command).catch((error: unknown) => error)
    const two = p.client.request(command).catch((error: unknown) => error)
    await tick()
    expect(calls).toBe(1)
    p.owner.abort()
    expect(await one).toBeInstanceOf(TurtleNativeProtocolError)
    expect(await two).toBeInstanceOf(TurtleNativeProtocolError)
    expect(signal?.aborted).toBe(true)
    gate.resolve()
    await tick()
    expect(mutations).toBe(0)
    expect(calls).toBe(1)
  } finally {
    gate.resolve()
    p.close()
  }
})

test('backpressure permits 32 outstanding operations and rejects the next before dispatch', async () => {
  const gate = deferred<void>()
  let calls = 0
  const p = pair(async () => {
    calls++
    await gate.promise
    return { ok: true, token: null }
  })
  try {
    const pending = Array.from({ length: 32 }, () => p.client.request(command))
    await expect(p.client.request(command)).rejects.toBeInstanceOf(TurtleNativeProtocolError)
    await tick()
    expect(calls).toBe(1)
    gate.resolve()
    expect((await Promise.all(pending)).every((result) => result.ok)).toBe(true)
    expect(calls).toBe(32)
    expect(p.failures()).toBe(0)
  } finally {
    gate.resolve()
    p.close()
  }
})

test('replayed sequence or an old execution closes the receiver before repeating an engine operation', async () => {
  for (const stale of [false, true]) {
    const ports = new MessageChannel(),
      owner = new AbortController()
    let calls = 0
    const failed = deferred<void>()
    const server = createTurtleNativeReceiver({
      port: ports.port1,
      identity,
      signal: owner.signal,
      onFailure: () => failed.resolve(),
      handle: async () => {
        calls++
        return { ok: true, token: null }
      },
    })
    try {
      const raw = writeTurtleNativeRequest(command, identity, 1)
      ports.port2.postMessage(new TextEncoder().encode(raw))
      await tick()
      expect(calls).toBe(1)
      const next = stale
        ? writeTurtleNativeRequest(command, { ...identity, runId: 'old_run' }, 2)
        : raw
      ports.port2.postMessage(new TextEncoder().encode(next))
      await failed.promise
      expect(calls).toBe(1)
    } finally {
      owner.abort()
      server.dispose()
      ports.port2.close()
    }
  }
})

test(
  'a non-cooperative engine operation expires, aborts its signal and cannot complete later',
  async () => {
    const gate = deferred<void>()
    let signal: AbortSignal | undefined
    const p = pair(async (_command, current) => {
      signal = current
      await gate.promise
      return { ok: true, token: null }
    })
    try {
      await expect(p.client.request(command)).rejects.toBeInstanceOf(TurtleNativeProtocolError)
      expect(p.failures()).toBeGreaterThan(0)
      expect(signal?.aborted).toBe(true)
      gate.resolve()
      await tick()
      await expect(p.client.request(command)).rejects.toBeInstanceOf(TurtleNativeProtocolError)
    } finally {
      gate.resolve()
      p.close()
    }
  },
  BRIDGE_DEADLINE_MS + 3000,
)

test('late JavaScript prototype and timer changes never observe private pending requests', async () => {
  const p = pair()
  const get = Object.getOwnPropertyDescriptor(Map.prototype, 'get')
  const put = Object.getOwnPropertyDescriptor(Map.prototype, 'set')
  const aborted = Object.getOwnPropertyDescriptor(AbortSignal.prototype, 'aborted')
  const remove = Object.getOwnPropertyDescriptor(AbortSignal.prototype, 'removeEventListener')
  const nativeGet = Map.prototype.get,
    nativePut = Map.prototype.set
  const nativeRemove = AbortSignal.prototype.removeEventListener
  const nativeTimer = globalThis.setTimeout,
    nativePromise = globalThis.Promise
  if (!get || !put || typeof aborted?.get !== 'function') throw new Error('Native realm missing')
  const nativeAborted = aborted.get
  let queueReads = 0,
    signalReads = 0,
    removals = 0,
    timers = 0,
    promises = 0
  function privateRequest(value: unknown) {
    if (!value || typeof value !== 'object') return false
    const fields = Object.getOwnPropertyDescriptors(value)
    return (
      typeof fields.operation?.value === 'string' && typeof fields.resolve?.value === 'function'
    )
  }
  let activeDetector = 0
  try {
    Object.defineProperty(Map.prototype, 'get', {
      ...get,
      value: function (key: unknown) {
        const value: unknown = Reflect.apply(nativeGet, this, [key])
        if (privateRequest(value)) queueReads++
        return value
      },
    })
    Object.defineProperty(Map.prototype, 'set', {
      ...put,
      value: function (key: unknown, value: unknown) {
        if (privateRequest(value)) queueReads++
        return Reflect.apply(nativePut, this, [key, value])
      },
    })
    Object.defineProperty(AbortSignal.prototype, 'aborted', {
      ...aborted,
      get() {
        if (this === p.owner.signal) signalReads++
        return Reflect.apply(nativeAborted, this, [])
      },
    })
    Object.defineProperty(AbortSignal.prototype, 'removeEventListener', {
      configurable: true,
      value: function (...args: unknown[]) {
        if (this === p.owner.signal) removals++
        return Reflect.apply(nativeRemove, this, args)
      },
    })
    globalThis.setTimeout = new Proxy(nativeTimer, {
      apply(target, receiver, args) {
        if (args[1] === BRIDGE_DEADLINE_MS) timers++
        return Reflect.apply(target, receiver, args)
      },
    })
    globalThis.Promise = new Proxy(nativePromise, {
      construct(target, args, newTarget) {
        promises++
        return Reflect.construct(target, args, newTarget)
      },
    })
    // A positive control proves the installed detector is live, rather than inert instrumentation.
    const probe = new Map()
    probe.set(1, { operation: 'release', resolve() {} })
    probe.get(1)
    activeDetector = queueReads
    queueReads = 0
    const pending = p.client.request(command)
    globalThis.Promise = nativePromise
    await pending
    p.client.dispose()
  } finally {
    Object.defineProperty(Map.prototype, 'get', get)
    Object.defineProperty(Map.prototype, 'set', put)
    Object.defineProperty(AbortSignal.prototype, 'aborted', aborted)
    if (remove) Object.defineProperty(AbortSignal.prototype, 'removeEventListener', remove)
    else Reflect.deleteProperty(AbortSignal.prototype, 'removeEventListener')
    globalThis.setTimeout = nativeTimer
    globalThis.Promise = nativePromise
    p.close()
  }
  expect(activeDetector).toBe(2)
  expect({ queueReads, signalReads, removals, timers, promises }).toEqual({
    queueReads: 0,
    signalReads: 0,
    removals: 0,
    timers: 0,
    promises: 0,
  })
})
