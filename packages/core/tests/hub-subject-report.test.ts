import { describe, expect, test } from 'bun:test'
import {
  HubSubjectReportRequestSchema,
  HubSubjectReportResponseSchema,
} from '../src/hub-subject-report'

const id = '10000000-0000-4000-8000-000000000001'
const sessionId = '10000000-0000-4000-8000-000000000002'
const at = '2026-12-03T10:00:00.000Z'
const until = '2026-12-03T10:00:01.000Z'
const request = {
  purpose: 'admin_inspection',
  operationId: id,
  subject: {
    subjectKind: 'adult_account',
    subjectId: id,
    creatorAccountSnapshotId: id,
    subjectCreatedAt: null,
  },
  window: { checkedAt: at, validUntil: until },
  actor: { userId: id, sessionId, jwtExpiresAt: '2026-12-03T11:00:00.000Z' },
  operator: {
    state: 'resolved',
    request: { purpose: 'own_regular_session', actor: { userId: id, sessionId } },
    accountId: id,
    role: 'admin',
    userVersion: 2,
    checkedAt: at,
    validUntil: until,
  },
  query: { kind: 'activity' },
}
describe('relatório privado Hub: sujeito e janela originais', () => {
  test('staff recebe somente finalidade de uso; inspeção ampla e jogos continuam vedados', () => {
    const team = {
      ...request,
      purpose: 'team_tool_usage',
      operator: { ...request.operator, role: 'staff' },
    }
    expect(HubSubjectReportRequestSchema.safeParse(team).success).toBe(true)
    expect(
      HubSubjectReportRequestSchema.safeParse({ ...team, purpose: 'admin_inspection' }).success,
    ).toBe(false)
    expect(
      HubSubjectReportRequestSchema.safeParse({
        ...team,
        query: {
          kind: 'showcase',
          from: '2026-12-01T00:00:00.000Z',
          to: at,
          after: null,
          limit: 20,
        },
      }).success,
    ).toBe(false)
  })
  test('admin transporta sujeito e prova próprios, sem authorIds ou extras', () => {
    expect(HubSubjectReportRequestSchema.safeParse(request).success).toBe(true)
    expect(HubSubjectReportRequestSchema.safeParse({ ...request, authorIds: [id] }).success).toBe(
      false,
    )
    expect(
      HubSubjectReportRequestSchema.safeParse({
        ...request,
        subject: { ...request.subject, subjectKind: 'learner_profile' },
      }).success,
    ).toBe(false)
  })
  test('não permite janela maior que prova original nem operador de outra sessão', () => {
    expect(
      HubSubjectReportRequestSchema.safeParse({
        ...request,
        window: { checkedAt: at, validUntil: '2026-12-03T10:00:01.500Z' },
      }).success,
    ).toBe(false)
    expect(
      HubSubjectReportRequestSchema.safeParse({
        ...request,
        actor: { ...request.actor, userId: sessionId },
      }).success,
    ).toBe(false)
    expect(
      HubSubjectReportRequestSchema.safeParse({
        ...request,
        operator: { ...request.operator, role: 'staff' },
      }).success,
    ).toBe(false)
  })
  test('responsável exige decisão read_progress positiva da mesma criança; não vira admin ou Study', () => {
    const parent = {
      purpose: 'guardian_read_progress',
      operationId: id,
      subject: {
        subjectKind: 'learner_profile',
        subjectId: id,
        creatorAccountSnapshotId: sessionId,
        subjectCreatedAt: '2026-01-01T00:00:00.000000Z',
      },
      window: request.window,
      guardian: {
        actor: { userId: sessionId, sessionId },
        profileId: id,
        permission: 'read_progress',
        allowed: true,
        authorizationVersion: 1,
        validUntil: until,
      },
      query: { kind: 'showcase', from: '2026-12-01T00:00:00.000Z', to: at, after: null, limit: 20 },
    }
    expect(HubSubjectReportRequestSchema.safeParse(parent).success).toBe(true)
    expect(
      HubSubjectReportRequestSchema.safeParse({ ...parent, query: { kind: 'activity' } }).success,
    ).toBe(false)
    expect(
      HubSubjectReportRequestSchema.safeParse({
        ...parent,
        guardian: { ...parent.guardian, permission: 'communicate' },
      }).success,
    ).toBe(false)
    expect(
      HubSubjectReportRequestSchema.safeParse({
        ...parent,
        guardian: { ...parent.guardian, profileId: sessionId },
      }).success,
    ).toBe(false)
  })
  test('resposta distingue desconhecido de zero e não mistura variante, sujeito ou prazo', () => {
    const body = {
      request,
      checkedAt: at,
      validUntil: until,
      result: {
        kind: 'activity',
        legacyState: 'classification_pending',
        clubThreads: 0,
        clubComments: 0,
        lastClubActivityAt: null,
        showcasePublished: 0,
        showcasePlays: 0,
        lastShowcaseAt: null,
      },
    }
    expect(HubSubjectReportResponseSchema.safeParse(body).success).toBe(true)
    expect(
      HubSubjectReportResponseSchema.safeParse({
        ...body,
        result: { ...body.result, creatorAccountId: id },
      }).success,
    ).toBe(false)
    expect(
      HubSubjectReportResponseSchema.safeParse({ ...body, validUntil: '2026-12-03T10:00:01.500Z' })
        .success,
    ).toBe(false)
    expect(
      HubSubjectReportResponseSchema.safeParse({
        ...body,
        result: { kind: 'showcase', items: [], nextCursor: null, legacyState: 'known' },
      }).success,
    ).toBe(false)
  })
})
