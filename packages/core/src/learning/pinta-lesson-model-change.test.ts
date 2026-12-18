import { expect, test } from 'bun:test'
import { applyLessonDraftChange, type LessonDraftDocument } from './authoring'
import { defaultLessonSection, isLearningManifest, projectLessonManifestDraft } from './index'
import { type PintaLessonModel, pintaLessonModelKey } from './pinta-lesson-model'

const model: PintaLessonModel = {
  kind: 'pinta-lesson-model',
  version: 1,
  formatVersion: 8,
  sha256: 'a'.repeat(64),
  bytes: 100,
  contentFingerprint: 'v2:' + 'b'.repeat(64),
  root: { id: 'drawing', name: 'desenho', kind: 'tilemap' },
  storageRef: 'r2priv:' + pintaLessonModelKey('a'.repeat(64)),
}
const document = (): LessonDraftDocument => ({
  title: 'aula',
  slug: 'aula',
  estimatedMinutes: null,
  blocks: [
    {
      id: 'pinta',
      content: {
        kind: 'pinta',
        initialAsset: { kind: 'pixel-sprite' },
        chain: 'inicial',
        allowTools: ['pencil'],
      },
    },
    { id: 'outro', content: { kind: 'rich_text', markdown: 'outro bloco' } },
  ],
  sections: [],
  attachments: [],
  plannedVideos: [],
})

test('o modelo terminado depois dos controles mantém a configuração atual e as outras peças da aula', () => {
  const old = document(),
    block = old.blocks[0]
  if (!block) throw Error('Missing fixture')
  const edited = applyLessonDraftChange(old, {
    type: 'block',
    block: {
      ...block,
      content: { ...block.content, chain: 'atualizada', allowTools: ['pencil', 'fill'] },
    },
  })
  const editedBlock = edited.blocks[0]
  if (!editedBlock) throw Error('Missing edited fixture')
  const next = applyLessonDraftChange(edited, { type: 'pinta-model', blockId: block.id, model })
  expect(next.blocks[0]?.content).toEqual({ ...editedBlock.content, initialAsset: model })
  expect(next.blocks[1]).toBe(edited.blocks[1])
  expect(next.sections).toBe(edited.sections)
  expect(next.attachments).toBe(edited.attachments)
  expect(old.blocks[0]?.content.initialAsset).toEqual({ kind: 'pixel-sprite' })
})
test('bloco ausente, outra ferramenta e galeria não recebem um modelo por acidente', () => {
  const cases: Array<[LessonDraftDocument, string]> = [
    [document(), 'ausente'],
    [document(), 'outro'],
    [
      {
        ...document(),
        blocks: [
          { id: 'pinta', content: { kind: 'pinta', gallery: { minItems: 1, maxItems: 2 } } },
        ],
      },
      'pinta',
    ],
  ]
  for (const [doc, blockId] of cases)
    expect(() => applyLessonDraftChange(doc, { type: 'pinta-model', blockId, model })).toThrow()
})
test('modelo inválido não é convertido numa edição do bloco', () => {
  const invalid = { ...model, storageRef: 'r2priv:creations/private.gz' }
  expect(() =>
    applyLessonDraftChange(document(), { type: 'pinta-model', blockId: 'pinta', model: invalid }),
  ).toThrow()
})

test('o manifesto admite a referência estrita e mantém futuras/incompatíveis fora do documento', () => {
  const manifest = (content: { kind: string; [key: string]: unknown }) => {
    const id = '11111111-1111-4111-8111-111111111111'
    const sectionId = '22222222-2222-4222-8222-222222222222'
    const doc: LessonDraftDocument = {
      ...document(),
      blocks: [{ id, content }],
      sections: [
        {
          ...defaultLessonSection(sectionId, 'Criar', [id]),
          workspaceBlockId: id,
          completion: { version: 1, blockIds: [] },
        },
      ],
    }
    return projectLessonManifestDraft(doc, 'curso').manifest
  }
  expect(
    isLearningManifest(
      manifest({ kind: 'pinta', initialAsset: { id: 'legado', name: 'legado', kind: 'tilemap' } }),
    ),
  ).toBe(true)
  expect(isLearningManifest(manifest({ kind: 'pinta', initialAsset: model }))).toBe(true)
  expect(
    isLearningManifest(manifest({ kind: 'pinta', initialAsset: { ...model, version: 2 } })),
  ).toBe(false)
  expect(
    isLearningManifest(
      manifest({ kind: 'pinta', initialAsset: model, gallery: { minItems: 1, maxItems: 2 } }),
    ),
  ).toBe(false)
  // A Proposta da parte (Visionário, 18/12/2026): opcional, conferida inteira.
  const brief = { publico: 'A turma do 6º ano', criterios: ['Dá para ver'], pedirTeste: true }
  expect(isLearningManifest(manifest({ kind: 'pinta', initialAsset: model, brief }))).toBe(true)
  expect(
    isLearningManifest(
      manifest({ kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 2 }, brief }),
    ),
  ).toBe(true)
  for (const torto of [{}, { publico: ' x' }, { objetivo: 'x' }, { pedirTeste: false }])
    expect(isLearningManifest(manifest({ kind: 'pinta', initialAsset: model, brief: torto }))).toBe(
      false,
    )
})
