import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ActivityMeasurement } from '@sistemazero/core/activity-attempts'
import { createMeasurementQueue, createStepTimer } from '../src/lib/activity-measurement'

const step = randomUUID()
const round = (): ActivityMeasurement => ({
  kind: 'round',
  stepId: step,
  correct: true,
  firstTry: false,
})

test('a fila manda o lote cheio na hora e o resto no flush, em lotes de até 60', () => {
  const sent: { size: number; keepalive: boolean }[] = []
  const queue = createMeasurementQueue(async (items, options) => {
    sent.push({ size: items.length, keepalive: options.keepalive === true })
  })
  for (let i = 0; i < 59; i++) queue.push(round())
  expect(sent.length).toBe(0)
  queue.push(round())
  expect(sent).toEqual([{ size: 60, keepalive: false }])
  for (let i = 0; i < 5; i++) queue.push(round())
  queue.flush(true)
  expect(sent[1]).toEqual({ size: 5, keepalive: true })
  expect(queue.size).toBe(0)
  queue.flush()
  expect(sent.length).toBe(2)
})

test('falha ao mandar não lança nem volta para a fila', async () => {
  const queue = createMeasurementQueue(() => Promise.reject(new Error('rede')))
  queue.push(round())
  queue.flush()
  await Promise.resolve()
  expect(queue.size).toBe(0)
})

test('o relógio da etapa corta em 30 minutos e ignora menos de 1 segundo', () => {
  let now = 0
  const timer = createStepTimer(() => now)
  timer.start(step)
  now = 999
  expect(timer.stop()).toBeNull()
  timer.start(step)
  now += 45_400
  expect(timer.stop()).toEqual({ kind: 'time', stepId: step, seconds: 45 })
  timer.start(step)
  now += 3 * 3_600_000
  expect(timer.stop()).toEqual({ kind: 'time', stepId: step, seconds: 1800 })
  expect(timer.stop()).toBeNull()
  expect(timer.stepId).toBeNull()
})
