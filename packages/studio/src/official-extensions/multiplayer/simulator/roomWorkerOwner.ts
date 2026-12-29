import { ROOM_CONTROL_DEADLINE_MS } from './roomDeadlines'

export interface RoomWorkerOwner {
  readonly worker: Worker
  /** Resolves only after the owned calculator has been stopped, not just logically revoked. */
  stop(): Promise<void>
}

export function ownDirectRoomWorker(worker: Worker): RoomWorkerOwner {
  let stopped: Promise<void> | null = null
  return {
    worker,
    stop() {
      stopped ??= Promise.resolve().then(() => worker.terminate())
      return stopped
    },
  }
}

/** The page owns the supervisor; a stop acknowledgment proves it has stopped its child first. */
export function createSupervisedRoomWorker(): RoomWorkerOwner {
  const worker = new Worker(new URL('./room-supervisor.worker.ts', import.meta.url), {
    type: 'module',
  })
  let stopped: Promise<void> | null = null
  let finish: (() => void) | null = null
  let cancelGuard = () => {}
  const acknowledge = (event: MessageEvent<unknown>) => {
    const data = event.data
    if (
      !data ||
      typeof data !== 'object' ||
      !('type' in data) ||
      data.type !== 'room-worker-stopped'
    )
      return
    event.stopImmediatePropagation()
    if (!finish) return
    const complete = finish
    finish = null
    cancelGuard()
    worker.removeEventListener('message', acknowledge)
    worker.terminate()
    complete()
  }
  worker.addEventListener('message', acknowledge)
  return {
    worker,
    stop() {
      if (stopped) return stopped
      stopped = new Promise<void>((resolve, reject) => {
        finish = resolve
        const guard = setTimeout(() => {
          finish = null
          worker.removeEventListener('message', acknowledge)
          worker.terminate()
          reject(new Error('O supervisor não confirmou o encerramento do calculador.'))
        }, ROOM_CONTROL_DEADLINE_MS)
        cancelGuard = () => clearTimeout(guard)
        try {
          worker.postMessage({ type: 'room-worker-stop' })
        } catch (error) {
          finish = null
          cancelGuard()
          worker.removeEventListener('message', acknowledge)
          worker.terminate()
          reject(error)
        }
      })
      // The owner may start cleanup synchronously and await it later in dispose().
      void stopped.catch(() => {})
      return stopped
    },
  }
}
