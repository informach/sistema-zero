import { expect, mock, test } from 'bun:test'
import { createTextureAsset, assetToJson as moldaJson } from '@sistemazero/molda/assets'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { createAsset, assetToJson as pintaJson } from '@sistemazero/pinta/assets'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'

mock.module('server-only', () => ({}))
const { verifiedPedagogicalContent } = await import('../src/server/pedagogical-content-facts')
test('Pinta: bitmap nativo vazio e pintado, sem contar mudança de data como conteúdo', () => {
  const asset = createAsset({ kind: 'pixel-sprite', name: 'Minha ideia', frameSize: 16 })
  if (asset.kind !== 'pixel-sprite') throw Error('Fixture inesperada')
  expect(verifiedPedagogicalContent('pinta', asset, pintaJson(asset)).hasContent).toBe(false)
  asset.animations[0]!.frames[0]![0]!.data[0] = 1
  const painted = verifiedPedagogicalContent('pinta', asset, pintaJson(asset))
  expect(painted.hasContent).toBe(true)
  const dated = { ...asset, updatedAt: asset.updatedAt + 1000 }
  expect(verifiedPedagogicalContent('pinta', dated, pintaJson(dated)).semanticSha256).toBe(
    painted.semanticSha256,
  )
  expect(verifiedPedagogicalContent('pinta', dated, pintaJson(dated)).jsonSha256).not.toBe(
    painted.jsonSha256,
  )
})
test('Molda: textura pintada e cena vazia usam documentos nativos', () => {
  const texture = createTextureAsset({ name: 'Textura', size: 16, now: Date.now() })
  expect(
    verifiedPedagogicalContent('molda', texture, JSON.stringify(moldaJson(texture))).hasContent,
  ).toBe(false)
  texture.bitmap.data[0] = 2
  expect(
    verifiedPedagogicalContent('molda', texture, JSON.stringify(moldaJson(texture))).hasContent,
  ).toBe(true)
  const scene = createLessonSceneDocument({
    start: { kind: 'empty' },
    modelName: 'Minha cena',
    id: 'scene-fixture',
  })
  expect(
    verifiedPedagogicalContent('molda', scene, JSON.stringify(sceneToJson(scene))).hasContent,
  ).toBe(false)
})
test('Estúdio: esqueleto nativo não conta como conteúdo; código salvo conta', () => {
  const blank = createBlankProjectSnapshot('project-fixture', 'Meu projeto')
  expect(verifiedPedagogicalContent('studio', blank, JSON.stringify(blank)).hasContent).toBe(false)
  const authored = {
    ...blank,
    files: { ...blank.files, 'script.js': 'console.log("Minha ideia");' },
  }
  expect(verifiedPedagogicalContent('studio', authored, JSON.stringify(authored)).hasContent).toBe(
    true,
  )
  expect(
    verifiedPedagogicalContent('studio', { kind: 'pro', files: {} }, '{}').hasContent,
  ).toBeNull()
})

const blankPintaInputs = [
  { kind: 'pixel-sprite', name: 'Vazio', frameSize: 16 },
  { kind: 'vector-sprite', name: 'Vazio', frameSize: 16 },
  { kind: 'pixel-background', name: 'Vazio', width: 16, height: 16 },
  { kind: 'vector-background', name: 'Vazio', width: 16, height: 16 },
  { kind: 'tileset', name: 'Vazio', tileSize: 16 },
  { kind: 'vector-tileset', name: 'Vazio', tileSize: 16 },
  { kind: 'tilemap', name: 'Vazio', tilesetId: 'tiles-fixture', cols: 4, rows: 4 },
] satisfies Parameters<typeof createAsset>[0][]
test.each(
  blankPintaInputs,
)('Pinta: a fábrica nativa de $kind não registra conteúdo antes de criar', (input) => {
  const asset = createAsset(input)
  expect(verifiedPedagogicalContent('pinta', asset, pintaJson(asset)).hasContent).toBe(false)
})
