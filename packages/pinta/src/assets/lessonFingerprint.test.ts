import { expect, test } from 'bun:test'
import { pintaContentFingerprint } from '@sistemazero/core/creations'
import { createPixelSpriteAsset } from '../core/project'
import { automapFixture } from '../testing/automapFixture'
import { prepareMapRegions } from '../tiles/regionMap'
import { readPintaLessonDocument, writePintaLessonDocument } from './lesson'
import { pintaLessonDocumentFingerprint } from './lessonFingerprint'
import { pintaAssetToWire } from './wire'

async function admitted(
  root: Parameters<typeof writePintaLessonDocument>[0],
  catalog: Parameters<typeof writePintaLessonDocument>[1],
) {
  const encoded = await writePintaLessonDocument(root, catalog)
  if (!encoded.ok) throw Error(encoded.reason)
  const result = await readPintaLessonDocument(encoded.json)
  if (!result.ok) throw Error(result.reason)
  return result
}

test('migrar o desenho legado isolado conserva exatamente a impressão histórica v1', async () => {
  const asset = createPixelSpriteAsset({ name: 'desenho', frameSize: 16 })
  const document = await admitted(asset, [])
  expect(await pintaLessonDocumentFingerprint(document)).toBe(
    await pintaContentFingerprint(pintaAssetToWire(asset)),
  )
})

test('raiz, referências e conteúdo de uma peça entram na impressão do documento inteiro', async () => {
  const { map, sheet } = await automapFixture()
  const prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const document = await admitted(prepared.map, [sheet])
  const before = await pintaLessonDocumentFingerprint(document)
  expect(before).toMatch(/^v2:[a-f0-9]{64}$/)
  const edited = structuredClone(sheet)
  edited.tiles[0]!.data[0] = 42
  const after = await admitted(prepared.map, [edited])
  expect(await pintaLessonDocumentFingerprint(after)).not.toBe(before)
  const reordered = { ...document, assets: [...document.assets].reverse() }
  expect(await pintaLessonDocumentFingerprint(reordered)).toBe(before)
  const changedRoot = { ...document, root: sheet }
  expect(await pintaLessonDocumentFingerprint(changedRoot)).not.toBe(before)
})

test('renomear e mudar relógios dos assets não altera a impressão; nomes de camadas e regras alteram', async () => {
  const { map, sheet, book } = await automapFixture()
  const prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book }
  const document = await admitted(root, [sheet])
  const before = await pintaLessonDocumentFingerprint(document)
  const renamed = await admitted({ ...root, name: 'outro-nome', updatedAt: root.updatedAt + 1 }, [
    { ...sheet, name: 'outra-folha', updatedAt: sheet.updatedAt + 1 },
  ])
  expect(await pintaLessonDocumentFingerprint(renamed)).toBe(before)
  const namedRule = structuredClone(root)
  namedRule.automapping.rules[0]!.name = 'Outra regra'
  expect(await pintaLessonDocumentFingerprint(await admitted(namedRule, [sheet]))).not.toBe(before)
  const namedLayer = structuredClone(root)
  namedLayer.layers[0]!.name = 'Outro chão'
  expect(await pintaLessonDocumentFingerprint(await admitted(namedLayer, [sheet]))).not.toBe(before)
})
