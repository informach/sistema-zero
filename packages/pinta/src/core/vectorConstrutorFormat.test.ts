/**
 * Formato do Construtor no personagem e no cenário vetoriais (17/12/2026): camadas com nome
 * (`vectorLayers`), versões (`versions`), o carimbo `PINTA_VECTOR_SCHEMA` e o envelope 10.
 */
import { expect, test } from 'bun:test'
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import { assetFromJson, assetToJson } from '../export/assetJson'
import {
  envelopeVersionFor,
  GalleryBackupSizeCache,
  galleryBackupByteLength,
  galleryToPintaJson,
  importPintaJson,
} from '../export/projectJson'
import { DEFAULT_STYLE, makeRect } from '../vector/shapes'
import {
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  PINTA_VECTOR_INVENTOR_SCHEMA,
  PINTA_VECTOR_MAX_SCHEMA,
  PINTA_VECTOR_SCHEMA,
  pintaAssetSchema,
  sanitizePintaAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
  withPintaSchemaStamp,
} from './project'

const rect = (groupId?: string) => ({
  ...makeRect({ x: 2, y: 2 }, { x: 10, y: 10 }, DEFAULT_STYLE),
  ...(groupId ? { groupId } : {}),
})

function cenario(): VectorBackgroundAsset {
  const asset = createVectorBackgroundAsset({ name: 'quarto', width: 64, height: 48, now: 1 })
  return { ...asset, shapes: [rect('ceu'), rect('casa')] }
}

function personagem(): VectorSpriteAsset {
  const asset = createVectorSpriteAsset({ name: 'gato', frameSize: 32, now: 1 })
  const [first] = asset.animations
  return { ...asset, animations: [{ ...first!, frames: [[rect('corpo')]] }] }
}

const roundTrip = (asset: unknown) => sanitizePintaAsset(structuredClone(asset))

test('desenho sem os campos novos continua byte a byte como era (sem carimbo, envelope 1)', () => {
  for (const asset of [cenario(), personagem()]) {
    const read = roundTrip(asset)
    expect(read).toEqual(asset)
    expect(read && 'schema' in read).toBe(false)
    expect(pintaAssetSchema(asset)).toBe(0)
    expect(withPintaSchemaStamp(asset)).toBe(asset)
    expect(envelopeVersionFor([asset])).toBe(1)
  }
})

test('camadas com nome sobrevivem ao sanitizador, com carimbo', () => {
  const asset = {
    ...cenario(),
    vectorLayers: [
      { id: 'ceu', name: '  Céu  ' },
      { id: 'casa', name: 'Casa', locked: true },
    ],
  }
  const read = roundTrip(asset)
  expect(read).toMatchObject({
    kind: 'vector-background',
    schema: PINTA_VECTOR_SCHEMA,
    vectorLayers: [
      { id: 'ceu', name: 'Céu' },
      { id: 'casa', name: 'Casa', locked: true },
    ],
  })
  expect(read && pintaAssetSchema(read)).toBe(PINTA_VECTOR_SCHEMA)
  // Lido de novo, fica igual.
  expect(roundTrip(read)).toEqual(read)
})

test('camadas tortas caem uma a uma; o leitor aceita até 12 (o Inventor)', () => {
  const read = roundTrip({
    ...personagem(),
    vectorLayers: [
      { id: 'com espaço', name: 'Ruim' },
      { id: 'a', name: '   ' },
      { id: 'b', name: 'B', locked: 'sim' },
      { id: 'b', name: 'B de novo' },
      'lixo',
      { id: 'c', name: 'x'.repeat(80) },
      { id: 'd', name: 'D' },
      { id: 'e', name: 'E' },
      { id: 'f', name: 'F' },
      { id: 'g', name: 'G' },
      { id: 'h', name: 'H' },
      ...['i', 'j', 'k', 'l', 'm', 'n'].map((id) => ({ id, name: id.toUpperCase() })),
    ],
  }) as VectorSpriteAsset
  expect(read.vectorLayers?.map((layer) => layer.id)).toEqual([
    'b',
    'c',
    'd',
    'e',
    'f',
    'g',
    'h',
    'i',
    'j',
    'k',
    'l',
    'm',
  ])
  // Mais de 6 camadas já é formato do Inventor: carimbo 2.
  expect(read.schema).toBe(PINTA_VECTOR_INVENTOR_SCHEMA)
  expect(read.vectorLayers?.[0]).toEqual({ id: 'b', name: 'B' })
  expect(read.vectorLayers?.[1]?.name).toHaveLength(40)
  // Lista que ficou vazia some (e o carimbo junto).
  const sem = personagem()
  expect(roundTrip({ ...sem, vectorLayers: [{ id: '!', name: 'x' }] })).toEqual(sem)
})

test('versões: o retrato passa pela régua do tipo e versão torta cai', () => {
  const base = personagem()
  const retrato = {
    kind: 'vector-sprite',
    frameWidth: base.frameWidth,
    frameHeight: base.frameHeight,
    animations: base.animations,
    vectorLayers: [{ id: 'corpo', name: 'Corpo' }],
  }
  const read = roundTrip({
    ...base,
    versions: [
      { id: 'v1', name: ' Primeira ', createdAt: 10, snapshot: retrato },
      { id: 'v1', name: 'Repetida', createdAt: 11, snapshot: retrato },
      { id: 'v 2', name: 'Id ruim', createdAt: 12, snapshot: retrato },
      { id: 'v3', name: '', createdAt: 13, snapshot: retrato },
      { id: 'v4', name: 'Sem data', snapshot: retrato },
      {
        id: 'v5',
        name: 'Outro tipo',
        createdAt: 15,
        snapshot: { ...retrato, kind: 'vector-background' },
      },
      { id: 'v6', name: 'Quebrada', createdAt: 16, snapshot: { ...retrato, frameWidth: -1 } },
      { id: 'v7', name: 'Sem animação', createdAt: 17, snapshot: { ...retrato, animations: [] } },
      { id: 'v8', name: 'Boa', createdAt: 18, snapshot: { ...retrato, versions: [{ id: 'x' }] } },
    ],
  }) as VectorSpriteAsset
  expect(read.schema).toBe(PINTA_VECTOR_SCHEMA)
  expect(read.versions?.map((version) => [version.id, version.name])).toEqual([
    ['v1', 'Primeira'],
    ['v8', 'Boa'],
  ])
  // O retrato nunca guarda versões dentro.
  expect(read.versions?.[1]?.snapshot).not.toHaveProperty('versions')
  expect(read.versions?.[0]?.snapshot).toEqual(retrato as never)
})

test('acima de 12 versões, saem as mais antigas', () => {
  const base = cenario()
  const snapshot = { kind: 'vector-background', width: 64, height: 48, shapes: base.shapes }
  const versions = Array.from({ length: 15 }, (_, i) => ({
    id: `v${i}`,
    name: `Versão ${i}`,
    createdAt: i,
    snapshot,
  }))
  const read = roundTrip({ ...base, versions }) as VectorBackgroundAsset
  expect(read.versions).toHaveLength(CREATION_VERSION_LIMITS.max)
  expect(read.versions?.[0]?.id).toBe('v3')
})

test('carimbo mais novo do que este código conhece: recusa, não corta', () => {
  for (const asset of [cenario(), personagem()]) {
    expect(roundTrip({ ...asset, schema: PINTA_VECTOR_MAX_SCHEMA + 1 })).toBeNull()
    expect(roundTrip({ ...asset, schema: 99 })).toBeNull()
    expect(roundTrip({ ...asset, schema: 1.5 })).toBeNull()
    expect(roundTrip({ ...asset, schema: '1' })).toBeNull()
    // O carimbo conhecido sem os campos é aceito e some (acompanha o conteúdo).
    expect(roundTrip({ ...asset, schema: PINTA_VECTOR_SCHEMA })).toEqual(asset)
  }
  // O tipo antigo `vector` também confere o carimbo antes de migrar.
  expect(roundTrip({ ...cenario(), kind: 'vector', schema: 5 })).toBeNull()
})

test('o carimbo é recalculado na gravação: entra com os campos e sai sem eles', () => {
  const comCamada: VectorBackgroundAsset = {
    ...cenario(),
    vectorLayers: [{ id: 'ceu', name: 'Céu' }],
  }
  expect(withPintaSchemaStamp(comCamada).schema).toBe(PINTA_VECTOR_SCHEMA)
  const { vectorLayers: _layers, ...semCamada } = { ...comCamada, schema: PINTA_VECTOR_SCHEMA }
  expect('schema' in withPintaSchemaStamp(semCamada)).toBe(false)
})

test('envelope 10: o arquivo com os campos novos sai e volta inteiro; o medidor conta o dígito', () => {
  const asset: VectorBackgroundAsset = {
    ...cenario(),
    vectorLayers: [{ id: 'ceu', name: 'Céu' }],
  }
  expect(envelopeVersionFor([asset])).toBe(10)
  expect(envelopeVersionFor([cenario(), asset])).toBe(10)
  const text = assetToJson(asset)
  expect(JSON.parse(text).version).toBe(10)
  const back = assetFromJson(text)
  expect(back.warnings).toEqual([])
  expect(back.asset).toEqual({ ...asset, schema: PINTA_VECTOR_SCHEMA })
  // Um leitor que só conhece até 7 recusaria o arquivo inteiro (aqui, simulado pelo número).
  expect(importPintaJson(text.replace('"version": 10', '"version": 13')).assets).toEqual([])

  const galeria = [personagem(), asset]
  const json = galleryToPintaJson(galeria)
  const bytes = new TextEncoder().encode(json).byteLength
  expect(galleryBackupByteLength(galeria)).toBe(bytes)
  const cache = new GalleryBackupSizeCache()
  cache.seed([personagem()])
  expect(cache.totalBytes()).toBe(galleryBackupByteLength([personagem()]))
  expect(cache.projectedBytes([asset])).toBe(bytes)
  cache.commit([asset])
  expect(cache.totalBytes()).toBe(bytes)
})
