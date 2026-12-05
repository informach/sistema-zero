import { expect, test } from 'bun:test'
import { DeleteObjectsCommand, ListObjectsV2Command } from '@aws-sdk/client-s3'
import { purgeRecordingPrefix, recordingOccurrencePrefix } from '../src/recording-purge'

const OCCURRENCE = '00000000-0000-4000-8000-000000000001'

/** Um bucket em memória que responde às duas operações da remoção, com páginas pequenas. */
function fakeStorage(keys: string[], options: { pageSize?: number; failDelete?: boolean } = {}) {
  const objects = new Set(keys)
  const calls: string[] = []
  const send = async (command: unknown) => {
    if (command instanceof ListObjectsV2Command) {
      const { Prefix = '', ContinuationToken } = command.input
      // Como o S3: a continuação é a última chave devolvida (lista em ordem lexicográfica).
      const all = [...objects]
        .filter((key) => key.startsWith(Prefix) && (!ContinuationToken || key > ContinuationToken))
        .sort()
      const size = options.pageSize ?? 1000
      const page = all.slice(0, size)
      calls.push(`list:${Prefix}`)
      return {
        Contents: page.map((Key) => ({ Key })),
        IsTruncated: all.length > size,
        NextContinuationToken: page.at(-1),
      }
    }
    if (command instanceof DeleteObjectsCommand) {
      const items = command.input.Delete?.Objects ?? []
      calls.push(`delete:${items.length}`)
      if (options.failDelete) return { Errors: [{ Key: items[0]?.Key, Code: 'AccessDenied' }] }
      for (const item of items) objects.delete(item.Key!)
      return {}
    }
    throw new Error('unexpected command')
  }
  return { storage: { send } as never, objects, calls }
}

test('apaga todos os jobs e gerações do encontro, e só dele', async () => {
  const other = '00000000-0000-4000-8000-000000000002'
  const { storage, objects } = fakeStorage([
    `live/recordings/${OCCURRENCE}/job-a/1/manifest.json`,
    `live/recordings/${OCCURRENCE}/job-a/1/segments/0001.mp4`,
    `live/recordings/${OCCURRENCE}/job-a/2/replay.mp4`,
    `live/recordings/${OCCURRENCE}/job-b/1/replay.mp4`,
    `live/recordings/${other}/job-c/1/replay.mp4`,
  ])
  expect(await purgeRecordingPrefix(storage, 'bucket', OCCURRENCE)).toBe(4)
  expect([...objects]).toEqual([`live/recordings/${other}/job-c/1/replay.mp4`])
})

test('percorre todas as páginas da listagem', async () => {
  const keys = Array.from(
    { length: 7 },
    (_, i) => `live/recordings/${OCCURRENCE}/j/1/segments/${i}.mp4`,
  )
  const { storage, objects, calls } = fakeStorage(keys, { pageSize: 3 })
  expect(await purgeRecordingPrefix(storage, 'bucket', OCCURRENCE)).toBe(7)
  expect(objects.size).toBe(0)
  expect(calls.filter((call) => call.startsWith('delete:'))).toEqual([
    'delete:3',
    'delete:3',
    'delete:1',
  ])
})

test('repetir é seguro: prefixo vazio apaga zero', async () => {
  const { storage, calls } = fakeStorage([])
  expect(await purgeRecordingPrefix(storage, 'bucket', OCCURRENCE)).toBe(0)
  expect(calls).toEqual([`list:live/recordings/${OCCURRENCE}/`])
})

test('falha parcial do armazenamento não é dada como apagada', async () => {
  const { storage } = fakeStorage([`live/recordings/${OCCURRENCE}/j/1/replay.mp4`], {
    failDelete: true,
  })
  await expect(purgeRecordingPrefix(storage, 'bucket', OCCURRENCE)).rejects.toThrow('AccessDenied')
})

test('recusa id de encontro torto (nunca apaga fora da área do encontro)', () => {
  expect(() => recordingOccurrencePrefix('../../x')).toThrow(RangeError)
  expect(() => recordingOccurrencePrefix('')).toThrow(RangeError)
})
