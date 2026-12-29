import { expect, test } from 'bun:test'
import {
  ConversationDeliveryLifecycleRequestSchema,
  ConversationDeliveryLifecycleSchema,
  canonicalConversationDeliveryLifecycle,
} from '../src/learning-identity/conversation-delivery-lifecycle'

const id = 'abcdef01-1234-1234-1234-123456789abc',
  other = 'abcdef02-1234-1234-1234-123456789abc',
  operationId = 'abcdef03-1234-1234-1234-123456789abc'
function fixture() {
  const request = ConversationDeliveryLifecycleRequestSchema.parse({
    purpose: 'conversation_delivery',
    operationId,
    profileIds: [id, other],
  })
  return {
    source: 'auth-conversation-delivery-lifecycle-v1',
    request,
    records: [
      {
        profileId: id,
        profile: {
          profileId: id,
          creatorAccountSnapshotId: other,
          status: 'archived',
          admissionState: 'pending',
          detailsVersion: 1,
          createdAt: '2026-11-29T00:00:00.123456Z',
          custody: null,
        },
      },
      { profileId: other, profile: null },
    ],
    checkedAt: '2026-12-01T00:00:00.000Z',
    validUntil: '2026-12-01T00:00:02.000Z',
    snapshotHash: 'a'.repeat(64),
  }
}
test('estado de destinatários exige operação e propósito próprios com IDs limitados sem ator ou flags', () => {
  const f = fixture()
  expect(
    ConversationDeliveryLifecycleRequestSchema.parse({
      ...f.request,
      profileIds: [id.toUpperCase()],
    }).profileIds,
  ).toEqual([id])
  for (const change of [
    { purpose: 'study' },
    { actor: { userId: id, sessionId: other } },
    { allowDeleted: true },
    { profileIds: [] },
    { profileIds: [id, id.toUpperCase()] },
    {
      profileIds: Array.from(
        { length: 51 },
        (_, index) => `00000000-0000-0000-0000-${index.toString(16).padStart(12, '0')}`,
      ),
    },
  ])
    expect(
      ConversationDeliveryLifecycleRequestSchema.safeParse({ ...f.request, ...change }).success,
    ).toBe(false)
})
test('estado de destinatários conserva archived, pending, ausência e µs sem transformar fatos em autorização', () => {
  const f = fixture()
  expect(ConversationDeliveryLifecycleSchema.safeParse(f).success).toBe(true)
  const canonical = canonicalConversationDeliveryLifecycle(f)
  expect(canonical).toContain('2026-11-29T00:00:00.123456Z')
  expect(canonical).not.toContain('allowed')
  expect(canonical).not.toBe(
    canonicalConversationDeliveryLifecycle({ ...f, request: { ...f.request, operationId: other } }),
  )
  expect(
    ConversationDeliveryLifecycleSchema.safeParse({ ...f, records: [...f.records].reverse() })
      .success,
  ).toBe(false)
})
test('estado de destinatários recusa janela inconsistente e dados pessoais ou autoridade no corpo', () => {
  const f = fixture(),
    record = f.records[0]
  if (!record?.profile) throw new Error('Perfil ausente.')
  for (const change of [
    { validUntil: f.checkedAt },
    { validUntil: '2026-12-01T00:00:02.001Z' },
    { actorId: id },
  ])
    expect(ConversationDeliveryLifecycleSchema.safeParse({ ...f, ...change }).success).toBe(false)
  for (const field of ['displayName', 'email', 'birthDate', 'payerId'])
    expect(
      ConversationDeliveryLifecycleSchema.safeParse({
        ...f,
        records: [{ ...record, profile: { ...record.profile, [field]: 'privado' } }, f.records[1]],
      }).success,
    ).toBe(false)
})
