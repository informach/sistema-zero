import { expect, test } from 'bun:test'
import { SKILL_LIST_ISSUE } from '../skills'
import type { LessonDraftDocument } from './authoring'
import { projectLessonManifestDraft } from './authoring-manifest-projection'
import {
  isLearningManifest,
  isManifestQuiz,
  type LessonSection,
  validateLessonSections,
} from './index'
import { isSectionCompletion, type SectionCompletion } from './section-progression'

// Mapa de habilidades (Famílias e Escolas, lote 5): a marcação `skills` na parte, no objetivo e na
// questão é opcional, conferida pela lista do core, e viaja no manifesto exportado.

const blockId = '11111111-1111-4111-8111-111111111111'
const sectionId = '22222222-2222-4222-8222-222222222222'
const section = (extra: Partial<LessonSection> = {}): LessonSection => ({
  id: sectionId,
  title: 'Criar',
  objective: '',
  intent: 'application',
  blockIds: [blockId],
  workspaceBlockId: null,
  externalTool: null,
  pendingMedia: [],
  completion: { version: 1, blockIds: [] },
  ...extra,
})

test('a parte aceita de 1 a 6 habilidades conhecidas e recusa o resto', () => {
  const blocks = [{ id: blockId, kind: 'rich_text' }]
  expect(validateLessonSections([section()], blocks)).toBeNull()
  expect(validateLessonSections([section({ skills: ['dividir', 'passos'] })], blocks)).toBeNull()
  for (const skills of [[], ['voar'], ['passos', 'passos']])
    expect(validateLessonSections([section({ skills: skills as never })], blocks)).toBe(
      SKILL_LIST_ISSUE,
    )
})

test('o manifesto exportado leva as habilidades da parte, e o validador do manifesto as confere', () => {
  const document: LessonDraftDocument = {
    title: 'Criar',
    slug: 'meu-jogo',
    estimatedMinutes: null,
    blocks: [{ id: blockId, content: { kind: 'rich_text', markdown: 'Oi' } }],
    sections: [section({ skills: ['testar'] })],
    attachments: [],
    plannedVideos: [],
  }
  const { manifest } = projectLessonManifestDraft(document, 'meu-curso')
  expect(isLearningManifest(manifest)).toBe(true)
  const sections = (manifest as { sections: Array<Record<string, unknown>> }).sections
  expect(sections[0]?.skills).toEqual(['testar'])

  // Sem marcação, o manifesto fica como antes (sem a chave).
  const plain = projectLessonManifestDraft({ ...document, sections: [section()] }, 'meu-curso')
  expect('skills' in ((plain.manifest as { sections: object[] }).sections[0] ?? {})).toBe(false)

  const ruim = { ...manifest, sections: [{ ...sections[0], skills: ['voar'] }] }
  expect(isLearningManifest(ruim)).toBe(false)
})

test('o objetivo em JavaScript aceita a marcação e recusa a inválida', () => {
  // `as unknown as SectionCompletion`: a marcação inválida (['voar'], []) é de propósito.
  const check = (skills?: unknown) =>
    ({
      version: 1 as const,
      blockIds: [],
      projectChecks: [
        {
          id: 'a',
          label: 'Use um laço',
          rule: { type: 'usesLoop' },
          ...(skills ? { skills } : {}),
        },
      ],
    }) as unknown as SectionCompletion
  expect(isSectionCompletion(check())).toBe(true)
  expect(isSectionCompletion(check(['passos']))).toBe(true)
  expect(isSectionCompletion(check(['voar']))).toBe(false)
  expect(isSectionCompletion(check([]))).toBe(false)

  // Na parte, quem monta a aula lê o recado das habilidades, não "critérios inválidos".
  const blocks = [{ id: blockId, kind: 'rich_text' }]
  expect(validateLessonSections([section({ completion: check(['voar']) })], blocks)).toBe(
    SKILL_LIST_ISSUE,
  )
})

test('a questão do quiz aceita a marcação e recusa a inválida', () => {
  const quiz = (skills?: unknown) => ({
    kind: 'quiz',
    passingScore: 100,
    questions: [
      {
        id: 'q',
        prompt: 'O que vai acontecer?',
        choices: [
          { id: 'a', label: 'Isto.' },
          { id: 'b', label: 'Aquilo.' },
        ],
        correctChoiceIds: ['a'],
        ...(skills ? { skills } : {}),
      },
    ],
  })
  expect(isManifestQuiz(quiz())).toBe(true)
  expect(isManifestQuiz(quiz(['passos', 'testar']))).toBe(true)
  expect(isManifestQuiz(quiz(['voar']))).toBe(false)
})
