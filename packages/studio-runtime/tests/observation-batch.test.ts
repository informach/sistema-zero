import { expect, test } from 'bun:test'
import { readObservationBatch } from '../runtime/check-observation-batch.mjs'

test('nine checkpoint values use two bounded page snapshots and preserve every position', async () => {
  const targets = Array.from({ length: 9 }, (_, index) => ({
    kind: 'value',
    path: `state.v${index}`,
  }))
  const batches: unknown[][] = []
  let individualReads = 0
  const result = await readObservationBatch(
    targets,
    async (target) => {
      individualReads++
      return { found: true, value: target.path }
    },
    async (batch) => {
      batches.push([...batch])
      return batch.map((target) => ({ found: true, value: target.path }))
    },
  )
  expect(individualReads).toBe(0)
  expect(batches.map((batch) => batch.length)).toEqual([6, 3])
  expect(batches.flat()).toEqual(targets)
  expect(result).toEqual(targets.map((target) => ({ found: true, value: target.path })))
})

test('text and console retain their separate readers and their original positions', async () => {
  const targets = [
    { kind: 'value', path: 'start' },
    { kind: 'moduleValue', module: 'game', path: 'score' },
    { kind: 'text', selector: '#notice' },
    { kind: 'console' },
    { kind: 'game', field: 'score' },
  ]
  const reads: string[] = []
  const result = await readObservationBatch(
    targets,
    async (target) => {
      reads.push(target.kind)
      return { found: true, value: target.kind }
    },
    async (batch) => {
      reads.push(`page:${batch.map((target) => target.kind).join(',')}`)
      return batch.map((target) => ({ found: true, value: target.kind }))
    },
  )
  expect(reads).toEqual(['page:value,moduleValue', 'text', 'console', 'page:game'])
  expect(result.map((value) => value.value)).toEqual(targets.map((target) => target.kind))
})

test('a missing observation or failed page read never falls back to individual reads', async () => {
  const targets = [{ kind: 'value', path: 'score' }]
  let individualReads = 0
  const readOne = async () => {
    individualReads++
    return { found: false }
  }
  await expect(readObservationBatch(targets, readOne, async () => [])).rejects.toThrow(
    'Observação em lote incompleta.',
  )
  const failure = new Error('page unavailable')
  await expect(
    readObservationBatch(targets, readOne, async () => {
      throw failure
    }),
  ).rejects.toBe(failure)
  expect(individualReads).toBe(0)
})

test('no checkpoints perform no observation reads', async () => {
  const unavailable = async () => {
    throw new Error('No page read expected')
  }
  expect(await readObservationBatch([], unavailable, unavailable)).toEqual([])
})
