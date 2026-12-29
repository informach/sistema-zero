import { expect, test } from 'bun:test'
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import { DEFAULT_STYLE, makeRect } from '../vector/shapes'
import {
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  PINTA_VECTOR_SCHEMA,
  sanitizePintaAsset,
  type VectorBackgroundAsset,
  type VectorSpriteAsset,
} from './project'
import { restoreVectorVersion, saveVectorVersion, snapshotVectorAsset } from './vectorVersions'

const rect = (x: number) => makeRect({ x, y: 2 }, { x: x + 8, y: 10 }, DEFAULT_STYLE)

function cenario(): VectorBackgroundAsset {
  const asset = createVectorBackgroundAsset({ name: 'quarto', width: 64, height: 48, now: 1 })
  return { ...asset, shapes: [rect(2)], vectorLayers: [{ id: 'ceu', name: 'Céu' }] }
}

function personagem(): VectorSpriteAsset {
  return createVectorSpriteAsset({ name: 'gato', frameSize: 32, now: 1 })
}

test('o retrato guarda o desenho sem versões e é uma cópia funda', () => {
  const asset = cenario()
  const snapshot = snapshotVectorAsset(asset)
  expect(snapshot).toEqual({
    kind: 'vector-background',
    width: 64,
    height: 48,
    shapes: asset.shapes,
    vectorLayers: asset.vectorLayers,
  })
  expect(snapshot).not.toHaveProperty('versions')
  if (snapshot.kind !== 'vector-background') throw new Error('tipo')
  expect(snapshot.shapes).not.toBe(asset.shapes)
  const sprite = snapshotVectorAsset(personagem())
  expect(Object.keys(sprite).sort()).toEqual(['animations', 'frameHeight', 'frameWidth', 'kind'])
})

test('guardar versão acrescenta no fim, com carimbo, e o sanitizador lê igual', () => {
  const asset = cenario()
  const saved = saveVectorVersion(asset, { name: '  Com sol ', now: 50, id: 'v1' })
  expect(saved?.versions).toEqual([
    { id: 'v1', name: 'Com sol', createdAt: 50, snapshot: snapshotVectorAsset(asset) },
  ])
  expect(saved?.schema).toBe(PINTA_VECTOR_SCHEMA)
  expect(saved?.id).toBe(asset.id)
  expect(saved?.updatedAt).toBe(asset.updatedAt)
  expect(sanitizePintaAsset(structuredClone(saved))).toEqual(saved as never)
  // A de entrada não muda.
  expect(asset.versions).toBeUndefined()
})

test('nome vazio, nome longo, id ruim ou repetido: null', () => {
  const asset = cenario()
  expect(saveVectorVersion(asset, { name: '   ', now: 1, id: 'v1' })).toBeNull()
  const longo = 'x'.repeat(CREATION_VERSION_LIMITS.nameMax + 1)
  expect(saveVectorVersion(asset, { name: longo, now: 1, id: 'v1' })).toBeNull()
  expect(saveVectorVersion(asset, { name: 'A', now: 1, id: 'com espaço' })).toBeNull()
  const saved = saveVectorVersion(asset, { name: 'A', now: 1, id: 'v1' })
  expect(saved && saveVectorVersion(saved, { name: 'B', now: 2, id: 'v1' })).toBeNull()
})

test('mais de 12 versões: sai a mais antiga', () => {
  let asset: VectorSpriteAsset = personagem()
  for (let i = 0; i < 13; i++) {
    const next = saveVectorVersion(asset, { name: `V${i}`, now: i, id: `v${i}` })
    if (!next) throw new Error('não guardou')
    asset = next
  }
  expect(asset.versions).toHaveLength(12)
  expect(asset.versions?.[0]?.id).toBe('v1')
})

test('voltar a uma versão guarda antes o agora e troca o conteúdo; id, nome e datas ficam', () => {
  const original = cenario()
  const saved = saveVectorVersion(original, { name: 'Com sol', now: 10, id: 'v1' })
  if (!saved) throw new Error('não guardou')
  const editado: VectorBackgroundAsset = {
    ...saved,
    name: 'quarto-novo',
    updatedAt: 99,
    width: 80,
    shapes: [rect(20), rect(30)],
    vectorLayers: undefined,
  }
  const restored = restoreVectorVersion(editado, 'v1', { now: 100, newId: 'v2' })
  expect(restored).toMatchObject({
    id: original.id,
    name: 'quarto-novo',
    updatedAt: 99,
    width: 64,
    shapes: original.shapes,
    vectorLayers: original.vectorLayers,
    schema: PINTA_VECTOR_SCHEMA,
  })
  expect(restored?.versions?.map((version) => [version.id, version.name])).toEqual([
    ['v1', 'Com sol'],
    ['v2', 'Antes de voltar a Com sol'],
  ])
  expect(restored?.versions?.[1]?.snapshot).toEqual(snapshotVectorAsset(editado))
  // O conteúdo voltado não é a mesma referência do retrato guardado.
  if (restored?.kind !== 'vector-background') throw new Error('tipo')
  expect(restored.shapes).not.toBe((restored.versions?.[0]?.snapshot as { shapes: unknown }).shapes)
  expect(sanitizePintaAsset(structuredClone(restored))).toEqual(restored)
})

test('voltar sem camadas tira as camadas de agora', () => {
  const sem: VectorBackgroundAsset = { ...cenario(), vectorLayers: undefined }
  const saved = saveVectorVersion(sem, { name: 'Sem camadas', now: 1, id: 'v1' })
  if (!saved) throw new Error('não guardou')
  const comCamada = { ...saved, vectorLayers: [{ id: 'a', name: 'A' }] }
  const restored = restoreVectorVersion(comCamada, 'v1', { now: 2, newId: 'v2' })
  expect(restored).not.toHaveProperty('vectorLayers')
})

test('versão desconhecida ou newId que já existe: null', () => {
  const saved = saveVectorVersion(personagem(), { name: 'A', now: 1, id: 'v1' })
  if (!saved) throw new Error('não guardou')
  expect(restoreVectorVersion(saved, 'zzz', { now: 2, newId: 'v2' })).toBeNull()
  expect(restoreVectorVersion(saved, 'v1', { now: 2, newId: 'v1' })).toBeNull()
  expect(restoreVectorVersion(saved, 'v1', { now: 2, newId: 'id ruim' })).toBeNull()
})
