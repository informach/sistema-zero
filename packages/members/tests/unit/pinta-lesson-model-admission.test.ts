import { expect, test } from 'bun:test'
import type { LessonDraftDocument } from '@sistemazero/core/learning'
import {
  type PintaLessonModel,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { canonicalizeBlockContent } from '../../src/application/content-admin/content-admin.service'
import { assertPintaModelReferences } from '../../src/domain/learning/pinta-lesson-model'

const model: PintaLessonModel = {
  kind: 'pinta-lesson-model',
  version: 1,
  formatVersion: 8,
  bytes: 100,
  sha256: 'a'.repeat(64),
  root: { id: 'mapa', name: 'modelo', kind: 'tilemap' },
  contentFingerprint: 'v2:' + 'b'.repeat(64),
  storageRef: 'r2priv:' + pintaLessonModelKey('a'.repeat(64)),
}
const document = (asset: unknown, blockId = 'block'): LessonDraftDocument => ({
  title: 'aula',
  slug: 'aula',
  estimatedMinutes: null,
  blocks: [
    { id: blockId, content: { kind: 'pinta', initialAsset: asset, allowTools: ['pencil'] } },
  ],
  sections: [],
  attachments: [],
  plannedVideos: [],
})

test('uma chave correta sem admissão do servidor não prova que o modelo foi conferido', () => {
  const before = document({ kind: 'pixel-sprite' }),
    after = document(model)
  expect(() => assertPintaModelReferences(before, after)).toThrow('Confirme o arquivo completo')
  expect(() => assertPintaModelReferences(before, after, [model])).not.toThrow()
  expect(() =>
    assertPintaModelReferences(before, after, [{ ...model, root: { ...model.root, id: 'outro' } }]),
  ).toThrow()
})
test('controles preservam um modelo já aceito, mas movê-lo para outro bloco exige nova conferência', () => {
  const before = document(model),
    after = document(structuredClone(model))
  const block = after.blocks[0]
  if (!block) throw Error('Missing fixture block')
  block.content.allowTools = ['pencil', 'fill']
  expect(() => assertPintaModelReferences(before, after)).not.toThrow()
  expect(() => assertPintaModelReferences(before, document(model, 'outro'))).toThrow()
  expect(() => assertPintaModelReferences(before, document(model, 'outro'), [model])).not.toThrow()
})
test('página antiga não substitui o documento aceito por um asset parcial', () => {
  expect(() =>
    assertPintaModelReferences(document(model), document({ kind: 'pixel-sprite', name: 'velho' })),
  ).toThrow('Atualize o editor')
})
test('referência futura só pode ser preservada inteira; metadado novo ou truncamento exige atualização', () => {
  const future = { ...model, version: 2, futureData: { preserve: true } }
  expect(() =>
    assertPintaModelReferences(document(future), document(structuredClone(future))),
  ).not.toThrow()
  expect(() => assertPintaModelReferences(document(future), document(model), [model])).toThrow(
    'Atualize o editor',
  )
  expect(() => assertPintaModelReferences(document(future), document(null))).toThrow(
    'Atualize o editor',
  )
  expect(() =>
    assertPintaModelReferences(document({ kind: 'pixel-sprite' }), document(future)),
  ).toThrow('Confirme o arquivo completo')
})

test('publicação conserva a referência completa e recusa modelo futuro ou incompleto sem reinterpretar como seed', () => {
  const content = canonicalizeBlockContent({
    kind: 'pinta',
    initialAsset: model,
    chain: '  mapa  ',
    allowTools: ['pencil'],
  })
  expect(content).toEqual({
    kind: 'pinta',
    initialAsset: model,
    chain: 'mapa',
    allowTools: ['pencil'],
  })
  expect(() =>
    canonicalizeBlockContent({ kind: 'pinta', initialAsset: { ...model, version: 2 } }),
  ).toThrow('referência original')
  expect(() =>
    canonicalizeBlockContent({
      kind: 'pinta',
      initialAsset: { ...model, storageRef: 'r2priv:admin/course-publication/outro/document.gz' },
    }),
  ).toThrow('referência original')
  expect(() => canonicalizeBlockContent({ kind: 'pinta', initialAsset: null })).toThrow(
    'guarde o desenho completo',
  )
})

test('escritor legado só preserva o seed existente; criação e alteração exigem documento completo', () => {
  const seed = { kind: 'pixel-sprite', name: 'histórico', layers: [{ id: 'camada' }] }
  const before = document(seed)
  const controls = document(structuredClone(seed))
  controls.blocks[0]!.content.allowTools = ['fill']
  expect(() => assertPintaModelReferences(before, controls)).not.toThrow()
  expect(() =>
    assertPintaModelReferences(before, document({ ...seed, name: 'edição parcial' })),
  ).toThrow('guardar o desenho completo')
  expect(() => assertPintaModelReferences(document(null), document(seed))).toThrow(
    'guardar o desenho completo',
  )
  expect(() => assertPintaModelReferences(before, document(null))).toThrow(
    'guardar o desenho completo',
  )
  expect(() => assertPintaModelReferences(before, document(model), [model])).not.toThrow()
  expect(before.blocks[0]?.content.initialAsset).toEqual(seed)
})
