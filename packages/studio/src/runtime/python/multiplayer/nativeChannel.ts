/** Bounded native commands over an execution-owned local MessagePort, never a game socket. */
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import {
  BRIDGE_DEADLINE_MS,
  captureMethod,
  captureNativeBridgePortFactory,
} from '@sistemazero/multiplayer-client/bridge'
import type { StudioExecutionIdentity } from '../../types'
import {
  captureTurtleNativeIdentity,
  readTurtleNativeReply,
  readTurtleNativeRequest,
  TURTLE_NATIVE_WIRE_CHARS,
  type TurtleNativeCommand,
  TurtleNativeProtocolError,
  type TurtleNativeRequest,
  type TurtleNativeResult,
  writeTurtleNativeReply,
  writeTurtleNativeRequest,
} from './nativeProtocol'

const capturePort = captureNativeBridgePortFactory(MessagePort.prototype)
const NativePromise = Promise
const rejectPromise = captureMethod(Promise.reject, Promise)
const schedule = captureMethod(setTimeout, globalThis)
const cancelTimer = captureMethod(clearTimeout, globalThis)
const signalAborted = Object.getOwnPropertyDescriptor(AbortSignal.prototype, 'aborted')?.get
const signalAdd = AbortSignal.prototype.addEventListener
const signalRemove = AbortSignal.prototype.removeEventListener
const mapSize = Object.getOwnPropertyDescriptor(Map.prototype, 'size')?.get
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })
const encode = encoder.encode.bind(encoder)
const decode = decoder.decode.bind(decoder)
const maxPending = MULTIPLAYER_LIMITS_V1.maxPendingCommandsPerRoom
const freeze = Object.freeze
const setPrototype = Object.setPrototypeOf
function seal<T extends object>(value: T): Readonly<T> {
  setPrototype(value, null)
  return freeze(value)
}
function ownedIdentity(options: Options) {
  try {
    return captureTurtleNativeIdentity(options.identity)
  } catch (error) {
    capturePort(options.port).close()
    throw error
  }
}
interface Options {
  readonly port: MessagePort
  readonly identity: StudioExecutionIdentity
  /** The actual execution owner must abort this on stop, replacement and physical teardown. */
  readonly signal: AbortSignal
  /** Revoke the associated native/controller capability on protocol or transport failure. */
  readonly onFailure: () => void
}
function bytes(raw: string) {
  const value = encode(raw)
  if (value.byteLength > TURTLE_NATIVE_WIRE_CHARS) throw new TurtleNativeProtocolError()
  return value
}
function text(raw: unknown) {
  if (!(raw instanceof Uint8Array) || raw.byteLength > TURTLE_NATIVE_WIRE_CHARS)
    throw new TurtleNativeProtocolError()
  return decode(raw)
}
function link(options: Options, receive: (raw: string) => void, ended: () => void) {
  const port = capturePort(options.port)
  const signal = options.signal
  if (typeof signalAborted !== 'function') {
    port.close()
    throw new TurtleNativeProtocolError()
  }
  const aborted = captureMethod(signalAborted, signal)
  const addAbort = captureMethod(signalAdd, signal)
  const removeAbort = captureMethod(signalRemove, signal)
  const onFailure = options.onFailure
  let closed = false
  function close(failed = false) {
    if (closed) return
    closed = true
    removeAbort('abort', abort)
    port.removeEventListener('message', message)
    port.removeEventListener('messageerror', malformed)
    port.close()
    ended()
    if (failed) {
      try {
        onFailure()
      } catch {
        /* Revocation remains final. */
      }
    }
  }
  const abort = () => close()
  const malformed = () => close(true)
  const message = (event: { data: unknown }) => {
    if (closed) return
    try {
      receive(text(event.data))
    } catch {
      close(true)
    }
  }
  port.addEventListener('message', message)
  port.addEventListener('messageerror', malformed)
  addAbort('abort', abort, { once: true })
  port.start()
  return seal({
    live: () => !closed && !aborted(),
    activate() {
      if (aborted()) close()
    },
    close,
    send(raw: string) {
      if (closed || aborted()) throw new TurtleNativeProtocolError()
      try {
        port.postMessage(bytes(raw))
      } catch (error) {
        close(true)
        throw error
      }
    },
  })
}

/** Receiving this object is not admission: the owner must already own a verified execution port. */
export function createTurtleNativeRequester(options: Options) {
  const identity = ownedIdentity(options)
  const pending = new Map<
    number,
    {
      operation: string
      resolve(value: TurtleNativeResult): void
      reject(error: Error): void
      timer: ReturnType<typeof setTimeout>
    }
  >()
  // The requester is prepared before author code. Python may later access JS prototypes;
  // no promise resolver or private queue may pass through a replaced collection method.
  const get = captureMethod(pending.get, pending)
  const put = captureMethod(pending.set, pending)
  const drop = captureMethod(pending.delete, pending)
  const each = captureMethod(pending.forEach, pending)
  const clear = captureMethod(pending.clear, pending)
  if (typeof mapSize !== 'function') {
    capturePort(options.port).close()
    throw new TurtleNativeProtocolError()
  }
  const size = captureMethod(mapSize, pending)
  let sequence = 0
  const connection = link(
    options,
    (raw) => {
      const reply = readTurtleNativeReply(raw, identity)
      const request = get(reply.sequence)
      if (
        !request ||
        (reply.result.ok && (request.operation === 'capture') !== (reply.result.token !== null))
      )
        throw new TurtleNativeProtocolError()
      drop(reply.sequence)
      cancelTimer(request.timer)
      request.resolve(reply.result)
    },
    () => {
      each((request) => {
        cancelTimer(request.timer)
        request.reject(new TurtleNativeProtocolError())
      })
      clear()
    },
  )
  connection.activate()
  return seal({
    request(rawCommand: string): Promise<TurtleNativeResult> {
      if (!connection.live() || size() >= maxPending || sequence >= 2 ** 31 - 1)
        return rejectPromise(new TurtleNativeProtocolError())
      const next = sequence + 1
      let raw: string, command: TurtleNativeCommand
      try {
        raw = writeTurtleNativeRequest(rawCommand, identity, next)
        command = readTurtleNativeRequest(raw, identity).command
      } catch {
        return rejectPromise(new TurtleNativeProtocolError())
      }
      sequence = next
      return new NativePromise((resolve, reject) => {
        const timer = schedule(() => connection.close(true), BRIDGE_DEADLINE_MS)
        put(next, { operation: command.op, resolve, reject, timer })
        try {
          connection.send(raw)
        } catch {
          connection.close(true)
        }
      })
    },
    dispose() {
      connection.close()
    },
  })
}

export interface TurtleNativeReceiverOptions extends Options {
  /** Apply the real engine operation. Recheck this signal after every await, before mutation. */
  readonly handle: (
    command: TurtleNativeCommand,
    signal: AbortSignal,
  ) => Promise<TurtleNativeResult>
}
export function createTurtleNativeReceiver(options: TurtleNativeReceiverOptions) {
  const identity = ownedIdentity(options)
  const operations = new AbortController()
  const handle = options.handle
  const queue: TurtleNativeRequest[] = []
  let lastSequence = 0
  let pumping = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const connection = link(
    options,
    (raw) => {
      const request = readTurtleNativeRequest(raw, identity)
      if (request.sequence !== lastSequence + 1 || queue.length + Number(pumping) >= maxPending)
        throw new TurtleNativeProtocolError()
      lastSequence = request.sequence
      queue.push(request)
      void pump()
    },
    () => {
      operations.abort()
      queue.length = 0
      if (timer !== undefined) cancelTimer(timer)
    },
  )
  async function pump() {
    if (pumping || !connection.live()) return
    pumping = true
    try {
      while (queue.length && connection.live()) {
        const request = queue.shift()!
        timer = schedule(() => connection.close(true), BRIDGE_DEADLINE_MS)
        const result = await handle(request.command, operations.signal)
        cancelTimer(timer)
        timer = undefined
        if (!connection.live() || operations.signal.aborted) return
        connection.send(writeTurtleNativeReply(result, identity, request.sequence))
      }
    } catch {
      connection.close(true)
    } finally {
      pumping = false
    }
  }
  connection.activate()
  return seal({
    dispose() {
      connection.close()
    },
  })
}
