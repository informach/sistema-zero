import {
  type KernelSupervision,
  runKernelInvocation,
} from '@sistemazero/multiplayer-sim/supervision'
import type { RoomRequest } from '../../../src/official-extensions/multiplayer/simulator/roomProtocol'

// Fault fixture only: a real WASM export with an infinite loop and no host imports.
const instance = new WebAssembly.Instance(
  new WebAssembly.Module(
    new Uint8Array([
      0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 7, 8, 1, 4, 104, 97, 110, 103, 0,
      0, 10, 9, 1, 7, 0, 3, 64, 12, 0, 11, 11,
    ]),
  ),
)
let sequence = 0
const supervision: KernelSupervision = {
  begin(operation) {
    const callId = ++sequence
    self.postMessage({ type: 'room-kernel-started', callId, operation })
    return (durationMs) => self.postMessage({ type: 'room-kernel-finished', callId, durationMs })
  },
}
self.onmessage = (event: MessageEvent<RoomRequest>) => {
  if (event.data.method === 'step')
    // A game step that never returns: only the wall-clock hang detector can stop it.
    runKernelInvocation(supervision, 'sz_step', () => {
      const hang = instance.exports.hang
      if (typeof hang !== 'function') throw Error('Fault export missing')
      hang()
    })
  self.postMessage({ id: event.data.id, ok: true, snapshot: null })
}
