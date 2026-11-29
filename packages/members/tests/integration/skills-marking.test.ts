import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LessonDraftDocument } from '@sistemazero/core/learning'
import { isManifestQuiz, projectLessonManifestDraft } from '@sistemazero/core/learning'
import { blockRevisionFingerprint } from '../../src/domain/course/block-revision'
import type { LessonBlockContent } from '../../src/domain/course/lesson-block'
import { quizGateFingerprint, validateQuizAuthoring } from '../../src/domain/course/quiz'
import { publishDraft, readDraft } from '../draft-authoring-helpers'
import { buildApp, grantAllKidsCourses, seedSampleCourse } from '../helpers'

// Mapa de habilidades (Famílias e Escolas, lote 5): a marcação `skills` viaja do manifesto ao
// rascunho e à aula publicada, nunca chega à criança e não muda as revisões (quem já passou continua
// passado).

const ADMIN = {
  'content-type': 'application/json',
  'x-auth-user-id': '11111111-1111-1111-1111-111111111111',
  'x-auth-user-role': 'admin',
  'x-auth-user-status': 'active',
}

const quiz = (skills?: string[]): LessonBlockContent =>
  ({
    kind: 'quiz',
    passingScore: 100,
    questions: [
      {
        id: 'q1',
        prompt: 'Quantas vezes o bloco repete?',
        choices: [
          { id: 'a', label: 'Três' },
          { id: 'b', label: 'Uma' },
        ],
        correctChoiceIds: ['a'],
        ...(skills ? { skills } : {}),
      },
    ],
  }) as LessonBlockContent

describe('habilidades no manifesto', () => {
  test('a importação guarda a marcação da parte e da questão; a criança não recebe nenhuma', async () => {
    const env = buildApp({ requireAdmin: true })
    const course = seedSampleCourse(env.courses, 'habilidades', 'published', 'kids')
    const lessonId = course.lessonIds[0] as string
    const textId = randomUUID()
    const quizId = randomUUID()
    const sectionId = randomUUID()
    const lessonSlug = env.courses.lessons.find((lesson) => lesson.id === lessonId)?.slug as string
    const document: LessonDraftDocument = {
      title: 'Repetir',
      slug: lessonSlug,
      estimatedMinutes: null,
      blocks: [
        { id: textId, content: { kind: 'rich_text', markdown: 'O laço repete.' } },
        { id: quizId, content: quiz(['passos', 'testar']) as never },
      ],
      sections: [
        {
          id: sectionId,
          title: 'Laços',
          objective: 'Entender a repetição.',
          intent: 'explanation',
          blockIds: [textId, quizId],
          workspaceBlockId: null,
          externalTool: null,
          pendingMedia: [],
          completion: { version: 1, blockIds: [quizId] },
          skills: ['passos'],
        },
      ],
      attachments: [],
      plannedVideos: [],
    }
    const { manifest } = projectLessonManifestDraft(document, 'habilidades')
    const call = (action: string, body: unknown) =>
      env.app.handle(
        new Request(`http://localhost/members/admin/lessons/${lessonId}/${action}`, {
          method: 'POST',
          headers: ADMIN,
          body: JSON.stringify(body),
        }),
      )
    const preview = await call('import-preview', { document: manifest })
    expect(preview.status, await preview.clone().text()).toBe(200)
    const { fingerprint } = (await preview.json()) as { fingerprint: string }
    const applied = await call('import-learning', {
      document: manifest,
      expectedFingerprint: fingerprint,
      operationId: randomUUID(),
    })
    expect(applied.status, await applied.clone().text()).toBe(200)

    const draft = await readDraft(env.app, lessonId)
    expect(draft.document.sections[0]?.skills).toEqual(['passos'])
    const draftQuiz = draft.document.blocks.find((block) => block.content.kind === 'quiz')
    if (!draftQuiz || !isManifestQuiz(draftQuiz.content))
      throw new Error('A importação não guardou um quiz válido no rascunho')
    expect(draftQuiz.content.questions[0]?.skills).toEqual(['passos', 'testar'])

    const published = await publishDraft(env.app, lessonId)
    expect(published.status, await published.clone().text()).toBe(200)
    expect(env.learningRepository.structures.get(lessonId)?.sections[0]?.skills).toEqual(['passos'])

    // A criança abre a aula publicada: a parte e a questão chegam, a marcação não.
    const ACCOUNT = '77777777-7777-7777-7777-777777777777'
    const CHILD = '88888888-8888-8888-8888-888888888888'
    grantAllKidsCourses(env.entitlements, { userId: ACCOUNT })
    const res = await env.app.handle(
      new Request(
        `http://localhost/members/courses/habilidades/lessons/${lessonId}?audience=kids`,
        {
          headers: { 'x-auth-user-id': CHILD, 'x-auth-account-id': ACCOUNT },
        },
      ),
    )
    expect(res.status, await res.clone().text()).toBe(200)
    const text = await res.text()
    expect(text).toContain('Laços')
    expect(text).toContain('Quantas vezes o bloco repete?')
    expect(text).not.toContain('"skills"')
  })
})

test('a questão com habilidade inválida é recusada com o id dela', () => {
  const issue = validateQuizAuthoring(quiz(['voar']) as never)
  expect(issue).toContain('A questão q1:')
  expect(issue).toContain('habilidades')
  expect(validateQuizAuthoring(quiz(['passos']) as never)).toBeNull()
})

describe('as revisões não dependem da marcação', () => {
  test('marcar a questão não muda a impressão do quiz nem a revisão do bloco', () => {
    expect(quizGateFingerprint(quiz(['passos']))).toBe(quizGateFingerprint(quiz()))
    expect(blockRevisionFingerprint(quiz(['passos']))).toBe(blockRevisionFingerprint(quiz()))
    // Mudar a pergunta continua mudando as duas.
    const outra = { ...quiz(), passingScore: 50 } as LessonBlockContent
    expect(quizGateFingerprint(outra)).not.toBe(quizGateFingerprint(quiz()))
    expect(blockRevisionFingerprint(outra)).not.toBe(blockRevisionFingerprint(quiz()))
  })
})
