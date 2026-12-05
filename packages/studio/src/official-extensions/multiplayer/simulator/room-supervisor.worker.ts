import type { RoomWorkerStopped } from './roomDeadlines'
import type { RoomRequest } from './roomProtocol'
import { createRoomSupervisor } from './roomSupervisor'

/** The supervisor alone owns the calculator. No author code executes in either worker. */
const calculator = new Worker(new URL('./room.worker.ts', import.meta.url), { type: 'module' })
const supervisor = createRoomSupervisor(calculator, (message) => self.postMessage(message))
self.addEventListener('error', (event) => {
  event.preventDefault()
  supervisor.fail()
})
self.onmessage = (event: MessageEvent<RoomRequest | { type: 'room-worker-stop' }>) => {
  if ('type' in event.data && event.data.type === 'room-worker-stop') {
    supervisor.dispose()
    self.postMessage({ type: 'room-worker-stopped' } satisfies RoomWorkerStopped)
    self.close()
    return
  }
  if ('method' in event.data) supervisor.submit(event.data)
  else supervisor.fail()
}
