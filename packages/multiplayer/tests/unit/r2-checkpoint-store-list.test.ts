import { expect, test } from 'bun:test'
import { listCheckpointKeys } from '../../src/infrastructure/storage/r2-checkpoint-store'

const prefix = 'rooms/uma/'
const key = `${prefix}g1/checkpoint/1`

test('segue a paginação do diário até o limite e só solicita as chaves que faltam', async () => {
  const requests: unknown[] = []
  const keys = await listCheckpointKeys(
    {
      async list(options) {
        requests.push(options)
        return options?.continuationToken
          ? {
              contents: [{ key: `${prefix}g1/checkpoint/2` }],
              isTruncated: true,
              nextContinuationToken: 'mais',
            }
          : { contents: [{ key }], isTruncated: true, nextContinuationToken: 'outra' }
      },
    },
    prefix,
    2,
  )
  expect(keys).toEqual([key, `${prefix}g1/checkpoint/2`])
  expect(requests).toEqual([
    { prefix, maxKeys: 2 },
    { prefix, maxKeys: 1, continuationToken: 'outra' },
  ])
})

test('recusa páginas sem continuação válida ou com objetos de outra sala', async () => {
  for (const page of [
    { isTruncated: true },
    { isTruncated: true, nextContinuationToken: 'repetido' },
    { contents: [{ key: 'rooms/outra/g1/checkpoint/1' }] },
  ]) {
    await expect(listCheckpointKeys({ list: async () => page }, prefix, 3)).rejects.toThrow()
  }
})
