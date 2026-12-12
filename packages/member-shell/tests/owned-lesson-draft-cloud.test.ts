import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import { createAsset } from '@sistemazero/pinta/assets'
import { writePintaLessonDocument } from '@sistemazero/pinta/assets/lesson'
import { createCreationsCloud } from '../src/lib/creations-cloud'

test('Pinta historical draft keeps the account viewer and decodes only the selected physical profile file', async () => {
  const accountId = randomUUID(),
    profileId = randomUUID(),
    blockId = randomUUID(),
    root = createAsset({ kind: 'pixel-sprite', name: 'Histórico próprio', frameSize: 16 }),
    file = await writePintaLessonDocument(root, [])
  if (!file.ok) throw new Error(file.reason)
  const bytes = gzipSync(file.json),
    sent: { url: string; viewer: string | null }[] = [],
    physicalKey = pintaLessonDraftSealedKey(profileId, blockId, 1, 'kids')
  let key = physicalKey
  const cloud = createCreationsCloud({
    tool: 'lesson-pinta',
    viewerId: accountId,
    audience: 'adult',
    selectedProfileId: profileId,
    fetch: async (input, init) => {
      const url = String(input)
      sent.push({ url, viewer: new Headers(init?.headers).get('x-sz-viewer') })
      if (url.startsWith('/api/'))
        return Response.json({
          pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL,
          downloadUrl: `https://ugc.example/${key}?signature=synthetic`,
          revision: 1,
          bytes: bytes.byteLength,
          parts: [],
          item: {
            tool: 'lesson-pinta',
            itemId: blockId,
            revision: 1,
            formatVersion: 8,
            name: root.name,
            kind: root.kind,
            itemUpdatedAt: new Date().toISOString(),
            bytes: bytes.byteLength,
            thumb: null,
            syncedAt: new Date().toISOString(),
          },
        })
      return new Response(bytes)
    },
  })
  try {
    const read = await cloud.peek(blockId)
    if (!read) throw new Error('Expected the historical draft')
    expect((await read.load()).json).toBe(file.json)
    expect(sent[0]?.viewer).toBe(accountId)
    expect(sent[1]).toEqual({
      url: `https://ugc.example/${physicalKey}?signature=synthetic`,
      viewer: null,
    })
    key = pintaLessonDraftSealedKey(accountId, blockId, 1, 'adult')
    const wrong = await cloud.peek(blockId)
    if (!wrong) throw new Error('Expected the deliberately mismatched response')
    await expect(wrong.load()).rejects.toThrow()
    expect(sent.filter((call) => call.url.startsWith('https://'))).toHaveLength(1)
  } finally {
    await cloud.dispose()
  }
})
