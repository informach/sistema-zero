import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ConversationSummarySchema, ConversationViewSchema } from '../src/conversations'
import { FamilyProfileAllocationPageSchema } from '../src/profile-admission'
import {
  GuardianConversationSummarySchema,
  GuardianConversationWithdrawCommandSchema,
} from '../src/support-routing'

/** Mesa da família, lote 6: recados, cancelamento e vagas. Tudo novo é OPCIONAL. */
const at = '2026-12-16T12:00:00.000Z'
const guardianSummary = {
  id: randomUUID(),
  title: 'Pulo do sapo · Parte 2',
  contextType: 'lesson_section',
  owner: { kind: 'platform' },
  workflowStatus: 'waiting_teacher',
  lastMessageAt: at,
  createdAt: at,
} as const

describe('recado do filho para o responsável', () => {
  test('o members antigo, sem os campos novos, continua valendo', () => {
    expect(GuardianConversationSummarySchema.safeParse(guardianSummary).success).toBe(true)
  })

  test('os campos novos são aceitos e conferidos', () => {
    const full = {
      ...guardianSummary,
      lastMessagePreview: 'Não entendi o pulo',
      lastMessageRole: 'student' as const,
      courseTitle: 'Jogos com o Zappy',
      lessonId: randomUUID(),
      lessonLabel: 'aula 3',
      lastMessageSequence: 1,
      withdrawable: true,
    }
    expect(GuardianConversationSummarySchema.parse(full)).toEqual(full)
    expect(
      GuardianConversationSummarySchema.safeParse({
        ...guardianSummary,
        lastMessagePreview: null,
        lastMessageRole: null,
        courseTitle: null,
        lessonId: null,
        lessonLabel: null,
      }).success,
    ).toBe(true)
    for (const wrong of [
      { lastMessageRole: 'guardian' },
      { lessonId: 'aula-3' },
      { lessonLabel: 'a'.repeat(41) },
      { lastMessageSequence: -1 },
      { withdrawable: 'sim' },
      { desconhecido: true },
    ])
      expect(
        GuardianConversationSummarySchema.safeParse({ ...guardianSummary, ...wrong }).success,
      ).toBe(false)
  })

  test('o cancelamento compara o estado que o responsável viu, sem campo a mais', () => {
    const ok = { expected: { lastMessageSequence: 4, workflowStatus: 'waiting_teacher' as const } }
    expect(GuardianConversationWithdrawCommandSchema.parse(ok)).toEqual(ok)
    for (const wrong of [
      {},
      { expected: { lastMessageSequence: 4 } },
      { expected: { lastMessageSequence: -1, workflowStatus: 'waiting_teacher' } },
      { expected: { lastMessageSequence: 1.5, workflowStatus: 'waiting_teacher' } },
      { expected: { lastMessageSequence: 4, workflowStatus: 'canceled' } },
      { ...ok, profileId: randomUUID() },
      { expected: { ...ok.expected, conversationId: randomUUID() } },
    ])
      expect(GuardianConversationWithdrawCommandSchema.safeParse(wrong).success).toBe(false)
  })
})

describe('conversa do adulto com a aula', () => {
  const base = {
    id: randomUUID(),
    subject: { kind: 'adult_account', accountId: randomUUID() },
    audience: 'adult',
    contextType: 'lesson_section',
    contextRef: null,
    courseId: randomUUID(),
    lessonId: randomUUID(),
    title: null,
    workflowStatus: 'waiting_teacher',
    lastMessageSequence: 1,
    lastMessageAt: at,
    createdAt: at,
    unread: false,
  } as const
  const summary = {
    ...base,
    lastMessagePreview: null,
    lastMessageRole: null,
    messageCount: 1,
  }
  const view = { ...base, studentLastReadAt: null, messages: [], nextCursor: null }

  test('sem lessonLabel e lessonTitle (members antigo) e com eles', () => {
    expect(ConversationSummarySchema.safeParse(summary).success).toBe(true)
    expect(ConversationViewSchema.safeParse(view).success).toBe(true)
    const lesson = { lessonLabel: 'aula 2', lessonTitle: 'O pulo do sapo' }
    expect(ConversationSummarySchema.parse({ ...summary, ...lesson })).toMatchObject(lesson)
    expect(ConversationViewSchema.parse({ ...view, ...lesson })).toMatchObject(lesson)
    expect(
      ConversationSummarySchema.safeParse({ ...summary, lessonLabel: null, lessonTitle: null })
        .success,
    ).toBe(true)
    expect(
      ConversationSummarySchema.safeParse({ ...summary, lessonLabel: 'a'.repeat(41) }).success,
    ).toBe(false)
  })
})

describe('vagas do perfil', () => {
  const page = (allocation: Record<string, unknown>) => ({
    familyId: randomUUID(),
    profileId: randomUUID(),
    allocations: [
      {
        id: allocation.id,
        version: 1,
        source: { kind: 'purchase', id: randomUUID(), version: 1 },
        ...allocation,
      },
    ],
    page: { limit: 20, nextCursor: null },
  })

  test('startsAt é opcional e, quando vem, é um instante', () => {
    const id = randomUUID()
    expect(FamilyProfileAllocationPageSchema.safeParse(page({ id })).success).toBe(true)
    expect(
      FamilyProfileAllocationPageSchema.parse(page({ id, startsAt: at })).allocations[0]?.startsAt,
    ).toBe(at)
    expect(
      FamilyProfileAllocationPageSchema.safeParse(page({ id, startsAt: 'ontem' })).success,
    ).toBe(false)
  })
})
