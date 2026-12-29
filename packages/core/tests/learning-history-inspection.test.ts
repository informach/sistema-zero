import { expect, test } from 'bun:test'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionRequestSchema,
  HistoryIdentityInspectionSchema,
} from '../src/learning-identity/history-inspection'

const id = 'ABCDEF01-1234-1234-1234-123456789ABC',
  actor = {
    userId: 'abcdef02-1234-1234-1234-123456789abc',
    sessionId: 'abcdef03-1234-1234-1234-123456789abc',
  },
  at = '2026-12-01T00:00:00.123456Z'
function fixture() {
  const request = HistoryIdentityInspectionRequestSchema.parse({ actor, ids: [id] })
  return {
    request,
    operator: {
      state: 'resolved' as const,
      request: { actor, action: 'manage' as const },
      role: 'admin' as const,
      userVersion: 0,
      checkedAt: '2026-12-01T00:00:00.000Z',
      validUntil: '2026-12-01T00:00:02.000Z',
    },
    records: [
      {
        id: request.ids[0],
        account: {
          id: request.ids[0],
          createdAt: at,
          status: 'active',
          version: 0,
          removalMarked: false,
        },
        profile: {
          id: request.ids[0],
          recordCreatorAccountId: actor.userId,
          createdAt: at,
          status: 'active',
          detailsVersion: 1,
        },
        creation: null,
      },
    ],
    snapshotHash: 'a'.repeat(64),
  }
}

test('inspeção histórica normaliza IDs e recusa repetição, excesso e autoridade no pedido', () => {
  const request = HistoryIdentityInspectionRequestSchema.parse({ actor, ids: [id] })
  expect(request.ids).toEqual([id.toLowerCase()])
  expect(
    HistoryIdentityInspectionRequestSchema.safeParse({ actor, ids: [id, id.toLowerCase()] })
      .success,
  ).toBe(false)
  expect(HistoryIdentityInspectionRequestSchema.safeParse({ actor, ids: [] }).success).toBe(false)
  const many = Array.from(
    { length: 201 },
    (_, index) => `00000000-0000-0000-0000-${index.toString(16).padStart(12, '0')}`,
  )
  expect(HistoryIdentityInspectionRequestSchema.safeParse({ actor, ids: many }).success).toBe(false)
  expect(
    HistoryIdentityInspectionRequestSchema.safeParse({ actor, ids: many.slice(0, 200) }).success,
  ).toBe(true)
  expect(
    HistoryIdentityInspectionRequestSchema.safeParse({ ...request, privileged: true }).success,
  ).toBe(false)
})

test('inspeção histórica conserva conta e perfil coexistentes e ausência explícita sem escolher namespace', () => {
  const value = fixture()
  expect(HistoryIdentityInspectionSchema.safeParse(value).success).toBe(true)
  const missing = {
    ...value,
    records: [{ id: value.request.ids[0], account: null, profile: null, creation: null }],
  }
  expect(HistoryIdentityInspectionSchema.safeParse(missing).success).toBe(true)
  expect(canonicalHistoryIdentityRecords(value.records)).toContain(at)
  expect(canonicalHistoryIdentityRecords(value.records)).not.toContain('learner_profile')
})

test('inspeção histórica correlaciona operador/pedido e todas as fontes sem devolver dado privado', () => {
  const value = fixture()
  for (const change of [
    { records: [] },
    { operator: { ...value.operator, role: 'staff' } },
    { operator: { ...value.operator, request: { ...value.operator.request, action: 'read' } } },
    {
      operator: {
        ...value.operator,
        request: { actor: { ...actor, sessionId: actor.userId }, action: 'manage' },
      },
    },
    { records: [{ ...value.records[0], id: actor.userId }] },
    {
      records: [
        {
          ...value.records[0],
          account: { ...value.records[0]?.account, email: 'private@example.invalid' },
        },
      ],
    },
  ])
    expect(HistoryIdentityInspectionSchema.safeParse({ ...value, ...change }).success).toBe(false)
})
