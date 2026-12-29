import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ConversationSummarySchema, ConversationViewSchema } from '../src/conversations'

function view() {
  return {
    id: randomUUID(),
    subject: { kind: 'learner_profile', profileId: randomUUID() },
    audience: 'kids',
    contextType: 'general',
    contextRef: null,
    courseId: null,
    lessonId: null,
    title: 'Uma criação',
    workflowStatus: 'waiting_teacher',
    lastMessageSequence: 0,
    lastMessageAt: '2027-01-10T15:00:00.123456Z',
    createdAt: '2027-01-10T15:00:00.123456Z',
    unread: false,
    studentLastReadAt: null,
    messages: [],
    nextCursor: null,
  }
}
describe('projeção pública canônica de conversas', () => {
  test('mantém sujeito explícito mesmo quando UUID e audiência não o distinguem', () => {
    const child = view(),
      id = child.subject.profileId
    expect(ConversationViewSchema.parse(child).subject).toEqual({
      kind: 'learner_profile',
      profileId: id,
    })
    expect(
      ConversationViewSchema.parse({ ...child, subject: { kind: 'adult_account', accountId: id } })
        .subject,
    ).toEqual({ kind: 'adult_account', accountId: id })
    expect(ConversationViewSchema.safeParse({ ...child, subject: { id } }).success).toBe(false)
  })
  test('recusa coordenadas de autorização e dados privados em vez de encaminhá-los ao navegador', () => {
    for (const extra of [
      { accountId: randomUUID() },
      { creatorAccountSnapshotId: randomUUID() },
      { sessionId: randomUUID() },
      { scopeKey: 'institution:secret' },
      { preparedAuthority: { role: 'admin' } },
    ])
      expect(ConversationViewSchema.safeParse({ ...view(), ...extra }).success).toBe(false)
  })
  test('curso e mensagens preservam texto real sem limites editoriais novos', () => {
    const child = view(),
      title = 'Título do catálogo '.repeat(100)
    expect(ConversationViewSchema.parse({ ...child, courseTitle: title }).courseTitle).toBe(title)
    expect(
      ConversationSummarySchema.parse({
        ...Object.fromEntries(
          Object.entries(child).filter(
            ([key]) => !['messages', 'nextCursor', 'studentLastReadAt'].includes(key),
          ),
        ),
        lastMessagePreview: null,
        lastMessageRole: null,
        messageCount: 0,
        displayName: null,
      }).displayName,
    ).toBeNull()
  })
})
