import { validateRules } from '@sistemazero/core/multiplayer'
import {
  CLASSIC_SHELL_MULTIPLAYER,
  CLASSIC_SHELL_PATH,
  classicShellLoadedSeq,
  classicShellMultiplayer,
  isClassicShellLoaded,
} from '@sistemazero/core/studio/classic-shell'
import {
  BRIDGE_DEADLINE_MS,
  type BridgeCloseReason,
  type BridgeHostSink,
  BridgeProtocolError,
  captureBridgeContext,
  captureNativeBridgePortFactory,
  createHostBridge,
  createSandboxBridge,
  type HostBridge,
  observeBridgePromise,
  type SandboxBridge,
} from '@sistemazero/multiplayer-client/bridge'

const PREFIX = 'sz:multiplayer:'
type Kind = 'hello' | 'ready' | 'offer' | 'bound'
function envelope(kind: Kind, nonce: string) {
  return { type: `${PREFIX}${kind}`, version: 1, nonce }
}
function matches(value: unknown, kind: Kind, nonce: string): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const keys = Object.keys(value)
  if (keys.length !== 3 || !keys.every((key) => ['type', 'version', 'nonce'].includes(key)))
    return false
  const descriptors = Object.getOwnPropertyDescriptors(value)
  return (
    descriptors.type?.value === `${PREFIX}${kind}` &&
    descriptors.version?.value === 1 &&
    descriptors.nonce?.value === nonce
  )
}
function parentOrigin(origin: string): string {
  // Parent is the approved host/shell, not an opaque student document.
  try {
    const parsed = new URL(origin)
    if (parsed.origin === origin && (parsed.protocol === 'https:' || parsed.protocol === 'http:'))
      return origin
  } catch {
    throw new BridgeProtocolError()
  }
  throw new BridgeProtocolError()
}
function capturedRules(raw: unknown) {
  const result = validateRules(raw)
  if (!result.ok) throw new BridgeProtocolError()
  return result.value
}
const currentBindings = new WeakMap<HTMLIFrameElement, () => void>()

/**
 * Invoke from the loaded student iframe's owner. The run signal MUST be aborted before the
 * owner changes src/srcdoc or replaces the document; load is an additional revocation fence.
 * This function does not load projects, approve artifacts or open remote connections.
 */
interface FrameBindingOptions {
  readonly frame: HTMLIFrameElement
  readonly owner: Window
  readonly context: unknown
  readonly rules: unknown
  readonly sink: BridgeHostSink
  readonly signal: AbortSignal
  readonly clockMs?: () => number
}
type Route = { kind: 'opaque' } | { kind: 'shell'; origin: string; seq: number }

export function bindLoadedMultiplayerFrame(options: FrameBindingOptions): Promise<HostBridge> {
  if (
    !options.frame.sandbox.contains('allow-scripts') ||
    options.frame.sandbox.contains('allow-same-origin')
  )
    return Promise.reject(new BridgeProtocolError())
  return bindLoadedFrame(options, { kind: 'opaque' })
}

/** Call from the native LOADED listener. Abort the run BEFORE sending the next shell LOAD.
 * The canonical shell must advertise support and echo this execution's attachment; an old
 * shell is refused. This handshake does not attest publication, grant rights or start a room.
 */
export function bindLoadedClassicShellMultiplayerFrame(
  options: FrameBindingOptions & {
    readonly shellUrl: string
    readonly seq: number
    readonly loaded: MessageEvent<unknown>
  },
): Promise<HostBridge> {
  try {
    const url = new URL(options.shellUrl, options.owner.location.href)
    const context = captureBridgeContext(options.context)
    const data = options.loaded.data
    const capability =
      data && typeof data === 'object' && 'multiplayer' in data
        ? classicShellMultiplayer(data.multiplayer)
        : null
    if (
      url.pathname !== CLASSIC_SHELL_PATH ||
      url.search ||
      url.hash ||
      url.username ||
      url.password ||
      !(
        url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
      ) ||
      options.frame.src !== url.href ||
      options.frame.hasAttribute('sandbox') ||
      !options.loaded.isTrusted ||
      options.loaded.source !== options.frame.contentWindow ||
      options.loaded.origin !== url.origin ||
      options.loaded.ports.length !== 0 ||
      !Number.isSafeInteger(options.seq) ||
      options.seq < 1 ||
      classicShellLoadedSeq(data) !== options.seq ||
      capability?.nonce !== context.nonce
    )
      throw new BridgeProtocolError()
    return bindLoadedFrame(options, { kind: 'shell', origin: url.origin, seq: options.seq })
  } catch {
    return Promise.reject(new BridgeProtocolError())
  }
}

async function bindLoadedFrame(options: FrameBindingOptions, route: Route): Promise<HostBridge> {
  const { frame, owner, signal } = options
  const context = captureBridgeContext(options.context)
  const rules = capturedRules(options.rules)
  if (
    owner !== window ||
    frame.ownerDocument.defaultView !== owner ||
    !frame.isConnected ||
    !frame.contentWindow ||
    signal.aborted
  )
    throw new BridgeProtocolError()
  currentBindings.get(frame)?.()
  const target = frame.contentWindow
  const postWindow = target.postMessage.bind(target)
  const sendWindow = (message: ReturnType<typeof envelope>, ports: Transferable[] = []) => {
    if (route.kind === 'shell')
      postWindow({ type: CLASSIC_SHELL_MULTIPLAYER, seq: route.seq, message }, route.origin, ports)
    else postWindow(message, '*', ports)
  }
  const ports = new MessageChannel()
  const controller = new AbortController()
  let host: HostBridge | undefined
  let transferred = false
  let offered = false
  let settled = false
  let deadline: ReturnType<typeof setTimeout> | undefined
  let readyResolve: ((host: HostBridge) => void) | undefined
  let readyReject: ((error: Error) => void) | undefined

  function detach() {
    if (deadline !== undefined) clearTimeout(deadline)
    owner.removeEventListener('message', receive)
    frame.removeEventListener('load', reload)
    signal.removeEventListener('abort', abort)
    if (currentBindings.get(frame) === replace) currentBindings.delete(frame)
    if (!transferred) ports.port2.close()
  }
  function fail(reason: BridgeCloseReason) {
    if (!settled) {
      settled = true
      readyReject?.(new BridgeProtocolError())
    }
    detach()
    // close() owns bounded transport cleanup. A closed capability never revives on failure.
    if (host) void host.close(reason)
    else ports.port1.close()
    controller.abort()
  }
  function replace() {
    fail('replaced')
  }
  function reload() {
    fail('replaced')
  }
  function abort() {
    fail('disposed')
  }
  function receive(event: MessageEvent<unknown>) {
    if (
      !event.isTrusted ||
      event.source !== target ||
      event.origin !== (route.kind === 'shell' ? route.origin : 'null') ||
      frame.contentWindow !== target ||
      controller.signal.aborted
    )
      return
    let data = event.data
    if (route.kind === 'shell') {
      if (isClassicShellLoaded(data)) {
        fail('replaced')
        return
      }
      if (
        !data ||
        typeof data !== 'object' ||
        Array.isArray(data) ||
        Object.keys(data).length !== 3 ||
        !('type' in data) ||
        data.type !== CLASSIC_SHELL_MULTIPLAYER ||
        !('seq' in data) ||
        data.seq !== route.seq ||
        !('message' in data)
      )
        return
      data = data.message
    }
    if (!offered && matches(data, 'ready', context.nonce) && event.ports.length === 0) {
      offered = true
      try {
        // An opaque origin requires '*'. Exact source + fresh run nonce remain mandatory.
        sendWindow(envelope('offer', context.nonce), [ports.port2])
        transferred = true
      } catch {
        fail('transport')
      }
      return
    }
    if (offered && !settled && matches(data, 'bound', context.nonce) && event.ports.length === 0) {
      if (!host) {
        fail('protocol')
        return
      }
      settled = true
      if (deadline !== undefined) clearTimeout(deadline)
      // The shell listener remains as a revocation fence for inner document navigation.
      if (route.kind === 'opaque') owner.removeEventListener('message', receive)
      readyResolve?.(host)
    }
  }
  currentBindings.set(frame, replace)
  frame.addEventListener('load', reload)
  signal.addEventListener('abort', abort, { once: true })
  try {
    host = await createHostBridge({
      port: ports.port1,
      context,
      rules,
      sink: options.sink,
      signal: controller.signal,
      ...(options.clockMs ? { clockMs: options.clockMs } : {}),
    })
    if (controller.signal.aborted || signal.aborted || frame.contentWindow !== target) {
      fail('disposed')
      await host.close()
      throw new BridgeProtocolError()
    }
    const readiness = new Promise<HostBridge>((resolve, reject) => {
      readyResolve = resolve
      readyReject = reject
    })
    void host.closed.then(() => {
      if (!settled) {
        settled = true
        readyReject?.(new BridgeProtocolError())
      }
      detach()
    })
    owner.addEventListener('message', receive)
    deadline = setTimeout(() => fail('transport'), BRIDGE_DEADLINE_MS)
    sendWindow(envelope('hello', context.nonce))
    return await readiness
  } catch (error) {
    fail('transport')
    if (host) await host.close()
    throw error
  }
}

/** Install in the official bootstrap BEFORE any authored script; start it only after await.
 * The transferred port is intercepted in capture phase and never exposed to author listeners.
 * The caller supplies the approved context/rules and its run's mandatory cancellation signal.
 */
export async function receiveMultiplayerFrame(options: {
  readonly scope: Window
  readonly expectedParentOrigin: string
  readonly context: unknown
  readonly rules: unknown
  readonly signal: AbortSignal
}): Promise<SandboxBridge> {
  const { scope, signal } = options
  const context = captureBridgeContext(options.context)
  const rules = capturedRules(options.rules)
  const origin = parentOrigin(options.expectedParentOrigin)
  const parent = scope.parent
  if (scope !== window || parent === scope || signal.aborted) throw new BridgeProtocolError()
  const sendWindow = parent.postMessage.bind(parent)
  const nativePortPrototype = MessagePort.prototype
  const capturePort = captureNativeBridgePortFactory(nativePortPrototype)
  const stopPropagation = Event.prototype.stopImmediatePropagation
  const apply = Reflect.apply
  const getPrototypeOf = Object.getPrototypeOf
  const readSource = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'source')?.get
  const readOrigin = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'origin')?.get
  const readData = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data')?.get
  const readPorts = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'ports')?.get
  if (!readSource || !readOrigin || !readData || !readPorts) throw new BridgeProtocolError()
  const controller = new AbortController()
  let sandbox: SandboxBridge | undefined
  let offered = false
  let settled = false
  let deadline: ReturnType<typeof setTimeout> | undefined
  let resolveReady: (bridge: SandboxBridge) => void = () => {}
  let rejectReady: (error: Error) => void = () => {}
  const readiness = new Promise<SandboxBridge>((resolve, reject) => {
    resolveReady = resolve
    rejectReady = reject
  })
  function detach() {
    if (deadline !== undefined) clearTimeout(deadline)
    scope.removeEventListener('message', receive, true)
    scope.removeEventListener('pagehide', abort)
    signal.removeEventListener('abort', abort)
  }
  function fail() {
    controller.abort()
    sandbox?.dispose()
    detach()
    if (!settled) {
      settled = true
      rejectReady(new BridgeProtocolError())
    }
  }
  function abort() {
    fail()
  }
  function receive(event: MessageEvent<unknown>) {
    if (!event.isTrusted || controller.signal.aborted) return
    // Native getters are captured before author code. Reading event.source/data/ports through
    // an author-modified MessageEvent prototype would hand it the real transfer event.
    if (apply(readSource, event, []) !== parent || apply(readOrigin, event, []) !== origin) return
    const data: unknown = apply(readData, event, [])
    const ports: readonly MessagePort[] = apply(readPorts, event, [])
    if (!offered && matches(data, 'hello', context.nonce) && ports.length === 0) {
      apply(stopPropagation, event, [])
      try {
        sendWindow(envelope('ready', context.nonce), origin)
      } catch {
        fail()
      }
      return
    }
    if (!offered && matches(data, 'offer', context.nonce) && ports.length === 1) {
      apply(stopPropagation, event, [])
      const port = ports[0]
      // Do not invoke a mutable constructor's Symbol.hasInstance with the physical port.
      if (!port || getPrototypeOf(port) !== nativePortPrototype) {
        fail()
        return
      }
      offered = true
      void observeBridgePromise(
        createSandboxBridge({
          port: capturePort(port),
          context,
          rules,
          signal: controller.signal,
        }),
        (bridge) => {
          if (controller.signal.aborted) {
            bridge.dispose()
            return
          }
          sandbox = bridge
          try {
            sendWindow(envelope('bound', context.nonce), origin)
            settled = true
            if (deadline !== undefined) clearTimeout(deadline)
            scope.removeEventListener('message', receive, true)
            void observeBridgePromise(bridge.closed, detach)
            resolveReady(bridge)
          } catch {
            fail()
          }
        },
        () => fail(),
      )
    }
  }
  scope.addEventListener('message', receive, true)
  scope.addEventListener('pagehide', abort, { once: true })
  signal.addEventListener('abort', abort, { once: true })
  deadline = setTimeout(fail, BRIDGE_DEADLINE_MS)
  if (signal.aborted) fail()
  return readiness
}
