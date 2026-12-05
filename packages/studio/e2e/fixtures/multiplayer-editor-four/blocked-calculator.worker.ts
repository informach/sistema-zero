import type { RoomRequest } from '../../../src/official-extensions/multiplayer/simulator/roomProtocol'

/** Fault fixture only: a non-yielding calculation, with no real room or author data. */
self.onmessage = (event: MessageEvent<RoomRequest>) => {
  if (event.data.method === 'step') {
    self.postMessage({ type: 'room-worker-started', id: event.data.id })
    const end = performance.now() + 10_000
    while (performance.now() < end) {
      // Deliberately cannot receive a cooperative stop while calculating.
    }
  }
  self.postMessage({ id: event.data.id, ok: true, snapshot: null })
}
