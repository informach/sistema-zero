import { afterEach, expect, mock, test } from 'bun:test'
import { pensaBoardNode } from '@sistemazero/core/pensa'
import { PENSA_FAISCA_SLOTS } from '@sistemazero/core/pensa/faisca'
import { type PintaWorkshopAsset, sanitizePintaAsset } from '@sistemazero/pinta/assets'
import { openPensaSketchInPinta } from '../src/lib/pensa-pinta-sketch'

const boardId = '0a1b2c3d-4e5f-4071-8899-aabbccddeeff'
const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

test('Caprichar cria um vetor editável e reencontra a mesma cópia na segunda vez', async () => {
  const groups = PENSA_FAISCA_SLOTS.map((slot) => ({
    ...pensaBoardNode('group', 30, 45),
    labels: [`faisca:${slot}`],
  }))
  let who = {
    ...pensaBoardNode('drawing', 30, 60),
    groupId: groups[0]?.id,
    strokes: [
      [{ x: 20, y: 20 }],
      [
        { x: 10, y: 20 },
        { x: 30, y: 45 },
      ],
    ],
  }
  globalThis.fetch = Object.assign(
    async () =>
      Response.json({
        id: boardId,
        revision: 1,
        updatedAt: '2026-12-20T10:00:00.000Z',
        document: {
          version: 1,
          title: 'Minha ideia',
          nodes: [...groups, who],
          links: [],
        },
      }),
    originalFetch,
  )
  const saved = new Map<string, PintaWorkshopAsset>()
  const persistAsset = mock(async (asset: PintaWorkshopAsset) => {
    saved.set(asset.id, asset)
  })
  const options = {
    boardId,
    viewerId: 'viewer',
    signal: new AbortController().signal,
    persistence: {
      persistAsset,
      persistAssets: async () => {},
      deleteAsset: async () => {},
      loadAssetById: async (id: string) => saved.get(id) ?? null,
      listAllAssets: async () => [...saved.values()],
    },
  }
  const id = await openPensaSketchInPinta(options)
  const drawing = sanitizePintaAsset(saved.get(id))
  expect(drawing?.kind).toBe('vector-sprite')
  if (drawing?.kind !== 'vector-sprite') throw Error('Personagem vetorial ausente')
  expect(drawing.animations[0]?.frames[0]).toMatchObject([
    { type: 'path', fill: 'none', stroke: { color: '#0f1a33', width: 5 } },
    { type: 'path', fill: 'none', stroke: { color: '#0f1a33', width: 5 } },
  ])
  saved.set(id, { ...drawing, name: 'meu-personagem-colorido' })
  expect(await openPensaSketchInPinta(options)).toBe(id)
  expect(persistAsset).toHaveBeenCalledTimes(1)
  expect(saved.get(id)?.name).toBe('meu-personagem-colorido')

  who = {
    ...who,
    strokes: [
      [
        { x: 80, y: 20 },
        { x: 100, y: 70 },
        { x: 50, y: 35 },
      ],
    ],
  }
  const newId = await openPensaSketchInPinta(options)
  expect(newId).not.toBe(id)
  expect(persistAsset).toHaveBeenCalledTimes(2)
  expect(saved.get(id)?.name).toBe('meu-personagem-colorido')

  who = {
    ...who,
    kind: 'image',
    strokes: [],
    labels: [`pinta:${id}`],
    image: 'data:image/webp;base64,UklGRgAAAA',
  }
  expect(await openPensaSketchInPinta(options)).toBe(id)
  expect(persistAsset).toHaveBeenCalledTimes(2)
})
