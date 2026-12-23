import { expect, test } from 'bun:test'
import { defaultLessonSection, type LessonSection } from '@sistemazero/core/learning'
import { assertBlockCoherent } from '../../src/application/content-admin/content-admin.service'
import type { StudioBlock } from '../../src/domain/course/lesson-block'
import { studioCheckpointIssues } from '../../src/domain/studio/lesson-project-assets'

const content: StudioBlock = {
  kind: 'studio',
  purpose: 'experiment',
  chain: 'gato-2d',
  initialProject: { formatVersion: 2, installedExtensions: [{ id: 'cena-viva' }] },
  level: 'iniciante-2d',
  allowedModes: ['blocks'],
  allowLevelReveal: false,
}

test('só o experimento da Cena Viva em blocos pode continuar, sem publicar no Mural', () => {
  expect(() => assertBlockCoherent(content)).not.toThrow()
  for (const invalid of [
    { ...content, initialProject: { formatVersion: 2 } },
    { ...content, allowLevelReveal: true },
    { ...content, allowedModes: ['blocks', 'code'] },
    { ...content, showcase: { enabled: true, title: 'Gato', summary: 'Meu gato' } },
  ] satisfies StudioBlock[])
    expect(() => assertBlockCoherent(invalid)).toThrow()
})

test('o editor contínuo exige conferência obrigatória na última parte de montagem', () => {
  const blocks = [{ id: 'jogo', content }]
  const section: LessonSection = {
    ...defaultLessonSection('montar', 'Monte o jogo', ['jogo']),
    workspaceBlockId: 'jogo',
    completion: {
      version: 1,
      blockIds: [],
      projectChecks: [
        {
          id: 'andar',
          label: 'Faça o gato andar',
          rule: { type: 'usesBlock', blockType: 'sz_cv_andar' },
        },
      ],
    },
  }
  expect(studioCheckpointIssues([section], blocks)).toEqual([])
  expect(studioCheckpointIssues([], blocks)).toHaveLength(1)
  expect(
    studioCheckpointIssues([section, { ...section, id: 'outra', blockIds: [] }], blocks),
  ).toHaveLength(1)
  section.completion!.projectChecks![0]!.optional = true
  expect(studioCheckpointIssues([section], blocks)).toHaveLength(1)
})
