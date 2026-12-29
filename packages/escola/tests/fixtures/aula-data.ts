import type { LessonDetailView, StudyCourseDetailView } from '@sistemazero/member-shell/lib/types'

/**
 * A4: o curso e a aula de exemplo das provas da aula no Escola (a trilha "Mediador de criação"). A
 * primeira aula está feita, a segunda é a de agora e a terceira abre quando a anterior for concluída.
 */
export const AULA_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001'
export const AULA_2 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002'
export const AULA_3 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000003'

export const course: StudyCourseDetailView = {
  viewMode: 'study',
  ratingState: 'known',
  accessPeriod: null,
  slug: 'mediador-de-criacao',
  title: 'Mediador de criação',
  subtitle: 'Perguntar em vez de resolver, testar junto e olhar o processo.',
  description: 'Para mediar a criação dos alunos sem dar a resposta pronta.',
  coverImageUrl: null,
  access: { accessType: 'all_courses', expiresAt: null },
  progress: { completedLessons: 1, totalLessons: 3, percent: 33, lastCompletedAt: null },
  continueLessonId: AULA_2,
  myRating: null,
  salesPageUrl: null,
  materialLessonIds: [AULA_2],
  modules: [
    {
      id: 'modulo-1',
      title: 'O que o aluno aprende criando',
      summary: 'Por que criar um jogo ensina a pensar.',
      sortOrder: 0,
      chest: null,
      lessons: [
        {
          id: AULA_1,
          slug: 'por-que-criar',
          title: 'Por que criar',
          sortOrder: 0,
          estimatedMinutes: 10,
          completed: true,
          locked: false,
        },
        {
          id: AULA_2,
          slug: 'perguntar',
          title: 'Perguntar em vez de resolver',
          sortOrder: 1,
          estimatedMinutes: 12,
          completed: false,
          locked: false,
        },
        {
          id: AULA_3,
          slug: 'testar',
          title: 'Testar com a turma',
          sortOrder: 2,
          estimatedMinutes: 15,
          completed: false,
          locked: true,
        },
      ],
    },
  ],
}

export const lesson: LessonDetailView = {
  id: AULA_2,
  slug: 'perguntar',
  courseSlug: 'mediador-de-criacao',
  moduleId: 'modulo-1',
  title: 'Perguntar em vez de resolver',
  completed: false,
  positionSeconds: null,
  estimatedMinutes: 12,
  attachments: [],
  blocks: [
    {
      id: 'texto',
      kind: 'rich_text',
      sortOrder: 0,
      content: {
        kind: 'rich_text',
        markdown:
          'Quando o aluno trava, pergunte o que ele esperava que o jogo fizesse antes de mostrar o caminho.',
      },
    },
  ],
  sections: [
    {
      id: 'parte-1',
      title: 'Ler e pensar',
      externalTool: null,
      blockIds: ['texto'],
      workspaceBlockId: null,
    },
  ],
}
