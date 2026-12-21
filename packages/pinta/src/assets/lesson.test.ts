import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { readPintaWorkshopBackup } from '../export/workshopDocument'
import { decodeWorkshopProjectedMap } from '../export/workshopProjection'
import { automapFixture } from '../testing/automapFixture'
import { prepareMapRegions } from '../tiles/regionMap'
import { createAsset } from './index'
import {
  MAX_LESSON_GALLERY_VERSION,
  MAX_PINTA_LESSON_DOCUMENT_BYTES,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from './lesson'
import { pintaAssetFromWire } from './wire'

async function regionalLesson() {
  const { map, sheet, book } = await automapFixture()
  const regional = prepareMapRegions(map)
  if (!regional.ok) throw Error(regional.reason)
  const root = { ...regional.map, schema: 9 as const, automapping: book, updatedAt: 100 }
  const dependency = { ...sheet, updatedAt: 200 }
  const document = await writePintaLessonDocument(root, [dependency])
  if (!document.ok) throw Error(document.reason)
  return { root, dependency, json: document.json }
}

test('o documento regional com regras conserva raiz e folha pelo codec nativo', async () => {
  const { root, dependency, json } = await regionalLesson()
  const envelope = JSON.parse(json)
  // Counterproof: the published one-asset transport cannot admit this regional document.
  expect(pintaAssetFromWire(root)).toBeNull()
  expect(pintaAssetFromWire(envelope)).toBeNull()
  expect(envelope.gallery.assets[0].id).toBe(dependency.id)
  const reopened = await readPintaLessonDocument(json)
  expect(reopened.ok).toBe(true)
  if (!reopened.ok) throw Error(reopened.reason)
  expect(reopened.nativeVersion).toBe(9)
  expect(reopened.root).toEqual(root)
  expect(reopened.root.id).not.toBe(reopened.assets[0]?.id)
  expect(reopened.assets.find((asset) => asset.id === dependency.id)).toEqual(dependency)
  expect(reopened.root.updatedAt).toBeLessThan(dependency.updatedAt)
  const again = await writePintaLessonDocument(reopened.root, reopened.assets)
  expect(again.ok).toBe(true)
  if (!again.ok) throw Error(again.reason)
  expect(await readPintaLessonDocument(again.json)).toEqual(reopened)
})

test('projeções congeladas e seus livros reabrem com todos os dados', async () => {
  const bookGallery = await readPintaWorkshopBackup(
    gunzipSync(
      readFileSync(new URL('../export/__fixtures__/pinta-nativo-9-livro.json.gz', import.meta.url)),
    ).toString('utf8'),
  )
  const sheet = bookGallery.assets[0]
  if (!sheet) throw Error('Fixture sem folha')
  for (const name of ['pinta-nativo-9-projecao.json.gz', 'pinta-nativo-9-projecao-livro.json.gz']) {
    const native = gunzipSync(
      readFileSync(new URL(`../export/__fixtures__/${name}`, import.meta.url)),
    ).toString('utf8')
    const root = decodeWorkshopProjectedMap(JSON.parse(native).assets[0])
    if (!root) throw Error('Fixture sem raiz')
    const written = await writePintaLessonDocument(root, [sheet])
    expect(written.ok).toBe(true)
    if (!written.ok) throw Error(written.reason)
    const reopened = await readPintaLessonDocument(written.json)
    expect(reopened.ok).toBe(true)
    if (!reopened.ok) throw Error(reopened.reason)
    expect(reopened.root).toEqual(root)
    expect(reopened.assets.find((asset) => asset.id === sheet.id)).toEqual(sheet)
  }
})

test('raiz ausente, IDs duplicados e dependência retirada recusam o pacote inteiro', async () => {
  const { json, dependency } = await regionalLesson()
  const envelope = JSON.parse(json)
  for (const broken of [
    { ...envelope, rootId: 'raiz-ausente' },
    {
      ...envelope,
      gallery: {
        ...envelope.gallery,
        assets: [...envelope.gallery.assets, envelope.gallery.assets[0]],
      },
    },
    {
      ...envelope,
      gallery: {
        ...envelope.gallery,
        assets: envelope.gallery.assets.filter((item: { id: string }) => item.id !== dependency.id),
      },
    },
  ]) {
    const result = await readPintaLessonDocument(JSON.stringify(broken))
    expect(result.ok).toBe(false)
    expect(result).not.toHaveProperty('assets')
  }
})

test('desenhos fora do fechamento e catálogo ambíguo não entram no documento da aula', async () => {
  const { root, dependency, json } = await regionalLesson()
  const other = await automapFixture()
  const written = await writePintaLessonDocument(root, [dependency, other.sheet])
  expect(written.ok).toBe(true)
  if (!written.ok) throw Error(written.reason)
  const reopened = await readPintaLessonDocument(written.json)
  expect(reopened.ok && reopened.assets.some((asset) => asset.id === other.sheet.id)).toBe(false)
  expect(await writePintaLessonDocument(root, [dependency, dependency])).toEqual({
    ok: false,
    reason: 'invalid',
  })
  const envelope = JSON.parse(json)
  const extraDocument = await writePintaLessonDocument(other.sheet, [])
  if (!extraDocument.ok) throw Error(extraDocument.reason)
  const extra = JSON.parse(extraDocument.json)
  envelope.gallery.assets.push(extra.gallery.assets[0])
  expect(await readPintaLessonDocument(JSON.stringify(envelope))).toEqual({
    ok: false,
    reason: 'invalid',
  })
})

test('versões futuras, campos desconhecidos e dados cortados não são normalizados', async () => {
  const { json } = await regionalLesson()
  const envelope = JSON.parse(json)
  expect(await readPintaLessonDocument(JSON.stringify({ ...envelope, version: 2 }))).toEqual({
    ok: false,
    reason: 'unsupported',
  })
  expect(
    await readPintaLessonDocument(
      JSON.stringify({ ...envelope, gallery: { ...envelope.gallery, version: 14 } }),
    ),
  ).toEqual({ ok: false, reason: 'unsupported' })
  for (const input of [
    JSON.stringify({ ...envelope, extra: true }),
    JSON.stringify({ ...envelope, rootId: '' }),
    JSON.stringify({ ...envelope, gallery: { ...envelope.gallery, assets: [null] } }),
    json.slice(0, -1),
    'null',
  ]) {
    const result = await readPintaLessonDocument(input)
    expect(result.ok).toBe(false)
    expect(result).not.toHaveProperty('assets')
  }
})

test('o teto do arquivo é conferido antes da interpretação', async () => {
  expect(await readPintaLessonDocument(' '.repeat(MAX_PINTA_LESSON_DOCUMENT_BYTES + 1))).toEqual({
    ok: false,
    reason: 'too-large',
  })
})

test('escritor devolve a admissão canônica usada para nome e impressão da reserva', async () => {
  const root = createAsset({ kind: 'pixel-sprite', name: 'Meu desenho', frameSize: 16 })
  const encoded = await writePintaLessonDocument(root, [])
  if (!encoded.ok) throw Error(encoded.reason)
  expect(encoded.document.root.name).toBe('meu-desenho')
  const reopened = await readPintaLessonDocument(encoded.json)
  if (!reopened.ok) throw Error(reopened.reason)
  expect(encoded.document).toEqual(reopened)
  expect(JSON.parse(encoded.json).gallery.assets[0].name).toBe(root.name)
})

test('o desenho do Inventor (envelope 11) volta na aula; o teto acompanha o envelope do Visionário', async () => {
  // O leitor da aula recusava tudo acima de 10: um personagem do Inventor feito no bloco não abria.
  expect(MAX_LESSON_GALLERY_VERSION).toBe(13)
  const base = createAsset({ kind: 'vector-sprite', name: 'heroi', frameSize: 64 })
  const root = { ...base, credits: [{ id: 'c1', kind: 'mim' as const, text: 'Eu desenhei' }] }
  const encoded = await writePintaLessonDocument(root, [])
  if (!encoded.ok) throw Error(encoded.reason)
  expect(JSON.parse(encoded.json).gallery.version).toBe(11)
  const reopened = await readPintaLessonDocument(encoded.json)
  if (!reopened.ok) throw Error(reopened.reason)
  expect(reopened.nativeVersion).toBe(11)
  expect((reopened.root as unknown as { credits?: unknown }).credits).toEqual(root.credits)
})
