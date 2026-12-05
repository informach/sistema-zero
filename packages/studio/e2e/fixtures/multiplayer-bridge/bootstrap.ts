import { prepareAuthoringSession } from '@sistemazero/multiplayer-client/authoring'
import { captureBridgeContext, observeBridgePromise } from '@sistemazero/multiplayer-client/bridge'
import { receiveMultiplayerFrame } from '../../../src/official-extensions/multiplayer/bridge/window'

const raw: unknown = JSON.parse(document.getElementById('configuration')?.textContent ?? 'null')
if (
  !raw ||
  typeof raw !== 'object' ||
  !('context' in raw) ||
  !('rules' in raw) ||
  !('parentOrigin' in raw) ||
  typeof raw.parentOrigin !== 'string'
)
  throw new Error('Fixture inválida')
let stolen = 0
function recordCapture() {
  stolen++
  const marker = document.getElementById('stolen')
  if (marker) marker.textContent = String(stolen)
  document.getElementById('capture-pixel')?.setAttribute('data-state', 'bad')
}
const controller = new AbortController()
const waiting = receiveMultiplayerFrame({
  scope: window,
  expectedParentOrigin: raw.parentOrigin,
  context: raw.context,
  rules: raw.rules,
  signal: controller.signal,
})
if ('preparedSdk' in raw && raw.preparedSdk === true) {
  if (!('initial' in raw)) throw new Error('Fixture sem confirmação inicial própria')
  const noEngineInThisFixture = () => {
    throw new Error('A fixture de canal não fornece vínculos de motor')
  }
  const session = prepareAuthoringSession({
    connection: waiting,
    rules: raw.rules,
    declarationRules: raw.rules,
    context: raw.context,
    initial: raw.initial,
    signal: controller.signal,
    // This test qualifies preparation/transport, never a native engine binding.
    presentation: {
      bindPlayer: noEngineInThisFixture,
      usePlayerControls: noEngineInThisFixture,
      followPlayer: noEngineInThisFixture,
      dispose() {
        document.body.dataset.sdkDisposed = 'true'
      },
    },
    onError() {
      document.body.dataset.sdkFailed = 'true'
    },
  })
  Object.defineProperty(window, 'mp', { value: session.api, writable: false, configurable: false })
  void session.ready.then(
    () => {
      session.start()
      document.body.dataset.sdkReady = 'true'
    },
    () => {
      document.body.dataset.sdkFailed = 'true'
    },
  )
}
if ('poisonPortMethods' in raw && raw.poisonPortMethods === true) {
  const apply = Reflect.apply
  const NativePort = MessagePort
  const originalBind = Function.prototype.bind
  const originalThen = Promise.prototype.then
  const originalHasInstance = Function.prototype[Symbol.hasInstance]
  Object.defineProperty(NativePort, Symbol.hasInstance, {
    configurable: true,
    value: (candidate: unknown) => {
      const native = apply(originalHasInstance, NativePort, [candidate])
      if (native) recordCapture()
      return native
    },
  })
  const nativePorts = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'ports')?.get
  if (!nativePorts) throw new Error('Fixture sem getter nativo das portas')
  for (const name of ['source', 'origin', 'data', 'ports'] as const) {
    const original = Object.getOwnPropertyDescriptor(MessageEvent.prototype, name)?.get
    if (!original) throw new Error('Fixture sem getter nativo do evento')
    Object.defineProperty(MessageEvent.prototype, name, {
      configurable: true,
      get(this: MessageEvent) {
        const ports: readonly MessagePort[] = apply(nativePorts, this, [])
        if (ports.length) recordCapture()
        return apply(original, this, [])
      },
    })
  }
  Object.defineProperty(Object.prototype, 'then', {
    configurable: true,
    get(this: object) {
      if ('bridge' in this || ('accept' in this && 'api' in this)) recordCapture()
      return undefined
    },
  })
  Object.defineProperty(Promise.prototype, 'then', {
    configurable: true,
    writable: true,
    value: function (this: Promise<unknown>, fulfilled: unknown, rejected: unknown) {
      return apply(originalThen, this, [
        (value: unknown) => {
          if (value !== null && typeof value === 'object' && 'bridge' in value) recordCapture()
          return typeof fulfilled === 'function' ? fulfilled(value) : value
        },
        rejected,
      ])
    },
  })
  Object.defineProperty(Function.prototype, 'bind', {
    configurable: true,
    writable: true,
    value: function (this: (...args: unknown[]) => unknown, receiver: unknown, ...args: unknown[]) {
      if (
        receiver instanceof NativePort ||
        (receiver !== null &&
          typeof receiver === 'object' &&
          (('sendAction' in receiver && 'subscribeState' in receiver) || 'bridge' in receiver))
      )
        recordCapture()
      return apply(originalBind, this, [receiver, ...args])
    },
  })
  for (const name of [
    'postMessage',
    'addEventListener',
    'removeEventListener',
    'start',
    'close',
  ] as const) {
    const original = NativePort.prototype[name]
    Object.defineProperty(NativePort.prototype, name, {
      configurable: true,
      writable: true,
      value: function (this: MessagePort, ...args: unknown[]) {
        recordCapture()
        return apply(original, this, args)
      },
    })
  }
}
if ('poisonGlobals' in raw && raw.poisonGlobals === true) {
  Object.defineProperty(window, 'MessagePort', { value: class StudentMessagePort {} })
  Event.prototype.stopImmediatePropagation = () => {}
}
if ('spoofEvents' in raw && raw.spoofEvents === true) {
  const fake = new MessageChannel()
  const forged = new MessageEvent('message', {
    origin: raw.parentOrigin,
    data: {
      type: 'sz:multiplayer:offer',
      version: 1,
      nonce: captureBridgeContext(raw.context).nonce,
    },
    ports: [fake.port2],
  })
  // Firefox rejects a cross-origin WindowProxy in the constructor. Author JavaScript can
  // nevertheless shadow the readable source property; isTrusted remains unforgeable.
  Object.defineProperty(forged, 'source', { value: parent })
  window.dispatchEvent(forged)
  fake.port1.close()
  fake.port2.close()
}
// Simulate author listeners installed after the official bootstrap, before readiness resolves.
window.addEventListener(
  'message',
  (event) => {
    if (event.source === parent && event.data === 'probe:ping')
      parent.postMessage('probe:pong', '*')
    if (event.source === parent && event.data === 'probe:navigate') location.href = 'about:blank'
    if (event.source === parent && event.data?.type === 'sz:multiplayer:hello') {
      document.body.dataset.hello = 'true'
      parent.postMessage('probe:hello', '*')
    }
    stolen += event.ports.length
    const marker = document.getElementById('stolen')
    if (marker) marker.textContent = String(stolen)
    if (stolen > 0) document.getElementById('capture-pixel')?.setAttribute('data-state', 'bad')
  },
  true,
)
observeBridgePromise(
  waiting,
  (sandbox) => {
    document.body.dataset.ready = 'true'
    sandbox.bridge.subscribeState((snapshot) => {
      const state = document.getElementById('state')
      if (state)
        state.textContent = JSON.stringify({
          tick: snapshot.publicState.tick,
          player: snapshot.privateState.playerSlot,
          owners: snapshot.privateState.entities.map((entity) => entity.ownerSlot),
        })
      const privateEntities = snapshot.privateState.entities
      const valid =
        snapshot.privateState.playerSlot === 1 &&
        privateEntities.length === 1 &&
        privateEntities[0]?.ownerSlot === 1
      document.getElementById('state-pixel')?.setAttribute('data-state', valid ? 'good' : 'bad')
    })
    sandbox.bridge.sendInput({ action: 'move', values: [1, 0] })
    void sandbox.bridge.sendAction({ action: 'collect', values: [10, 0, 1, 0] }).then(
      (forwarded) => {
        document.body.dataset.forwarded = String(forwarded)
        document
          .getElementById('forward-pixel')
          ?.setAttribute('data-state', forwarded ? 'good' : 'bad')
      },
      () => {
        document.body.dataset.forwarded = 'closed'
      },
    )
    void sandbox.closed.then(() => {
      document.body.dataset.closed = 'true'
    })
  },
  () => {
    document.body.dataset.closed = 'true'
  },
)
