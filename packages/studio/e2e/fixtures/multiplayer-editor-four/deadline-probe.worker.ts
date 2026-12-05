import { createRoomSupervisor } from '../../../../src/official-extensions/multiplayer/simulator/roomSupervisor'

/** Real supervisor and native nested worker; only the calculator is a hang fixture. */
const calculator = new Worker(new URL('./blocked-calculator.worker.ts', import.meta.url), {
  type: 'module',
})
let started = 0
const supervisor = createRoomSupervisor(calculator, (message) => {
  if ('type' in message) {
    self.postMessage({ reason: message.reason, elapsed: performance.now() - started })
    self.close()
  } else if (message.id === 1) {
    started = performance.now()
    supervisor.submit({ id: 2, method: 'step', ticks: 1 })
  }
})
// Warm the fixture's module loader before measuring the calculation deadline.
supervisor.submit({ id: 1, method: 'pause' })
