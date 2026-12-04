import { captureBridgeContext } from '@sistemazero/multiplayer-client/bridge'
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
const controller = new AbortController()
const waiting = receiveMultiplayerFrame({
  scope: window,
  expectedParentOrigin: raw.parentOrigin,
  context: raw.context,
  rules: raw.rules,
  signal: controller.signal,
})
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
let stolen = 0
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
waiting.then(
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
