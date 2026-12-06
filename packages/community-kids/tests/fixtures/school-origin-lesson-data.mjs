/**
 * C3b (Sistema Zero Escola): a aula EM CASA do perfil que a família assumiu da escola, a mesma na
 * página da prova (`school-origin-lesson-browser.tsx`), na releitura que o player do Kids faz ao
 * montar para recuperar o progresso (o BFF falso de `tests/escola-casa-browser.mjs` responde
 * `GET /api/members/courses/:curso/lessons/:aula` com ela) e na montagem em happy-dom
 * (`tests/school-origin-lesson-player.test.tsx`). JavaScript puro: a prova roda no `node`.
 *
 * A leitura diz `lessonDraftSource: 'canonical'` (o servidor decide). O curso é o da página
 * (`course` de `member-shell/tests/browser/lesson-parity-data.ts`, slug `ensaio`); a página confere.
 */
export const AULA = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'
export const BLOCO_PINTA = 'c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4'
export const PERFIL = '22222222-cccc-4222-8222-222222222222'
/** O slug do `course` que a página monta (o mesmo da releitura e do endereço da prova). */
export const COURSE_SLUG = 'ensaio'
/** A releitura da aula que o player faz ao montar. */
export const HOME_LESSON_PATH = `/api/members/courses/${COURSE_SLUG}/lessons/${AULA}`

/** @type {import('../../src/lib/types').LessonDetailView} */
export const HOME_LESSON = {
  id: AULA,
  slug: AULA,
  title: 'O farol em casa',
  courseSlug: COURSE_SLUG,
  moduleId: 'modulo',
  estimatedMinutes: 20,
  completed: false,
  positionSeconds: null,
  attachments: [],
  lessonDraftSource: 'canonical',
  blocks: [
    {
      id: 'texto',
      kind: 'rich_text',
      sortOrder: 0,
      content: { kind: 'rich_text', markdown: 'Desenhe a luz do farol do seu jeito.' },
    },
    {
      id: BLOCO_PINTA,
      kind: 'pinta',
      sortOrder: 1,
      blockRevision: 'p'.repeat(32),
      content: { kind: 'pinta', initialAsset: null, purpose: 'submission' },
    },
  ],
}
