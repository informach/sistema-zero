import type { TeacherThreadSummaryView, TeacherThreadView } from '../../src/lib/types'
import { EU } from './convivio'

/** Os recados de mentira, para os testes e a prova no navegador. */

const BASE = {
  subject: { kind: 'learner_profile', profileId: EU },
  audience: 'kids',
  workflowStatus: 'waiting_student',
  lastMessageSequence: 1,
  contextType: 'general',
  contextRef: null,
  courseId: null,
  lessonId: null,
  title: null,
  unread: false,
  lastMessageAt: '2026-12-24T12:00:00.000Z',
  createdAt: '2026-12-24T12:00:00.000Z',
} as const

export const recado = (id: string, extra: Partial<TeacherThreadSummaryView> = {}) =>
  ({
    ...BASE,
    id,
    lastMessagePreview: null,
    lastMessageRole: 'teacher',
    messageCount: 1,
    ...extra,
  }) as TeacherThreadSummaryView

type Mensagem = TeacherThreadView['messages'][number]

export const mensagem = (
  id: string,
  authorRole: Mensagem['authorRole'],
  body: string,
  extra: Partial<Mensagem> = {},
): Mensagem => ({
  id,
  threadId: 't1',
  authorRole,
  authorId: null,
  authorName: authorRole === 'teacher' ? 'Helena' : null,
  body,
  spoken: false,
  createdAt: '2026-12-24T12:00:00.000Z',
  ...extra,
})

export const conversa = (
  messages: Mensagem[],
  extra: Partial<TeacherThreadView> = {},
): TeacherThreadView =>
  ({
    ...BASE,
    id: 't1',
    studentLastReadAt: null,
    nextCursor: null,
    messages,
    ...extra,
  }) as TeacherThreadView

/** Um pedido que o servidor guardou e ainda não entregou. */
export const pedidoGuardado = (extra: Record<string, unknown> = {}) => ({
  id: 'p1',
  title: 'Preciso de ajuda',
  state: 'route_pending',
  body: 'O som do meu jogo sumiu.',
  version: 4,
  ...extra,
})

/** De que parte da aula veio a dúvida. */
export const PARTE_DA_AULA = {
  courseSlug: 'o-gato',
  lessonId: '20000000-0000-4000-8000-000000000001',
  sectionId: '20000000-0000-4000-8000-000000000002',
  sectionTitle: 'O pulo do gato',
  revision: null,
  pending: [],
}
