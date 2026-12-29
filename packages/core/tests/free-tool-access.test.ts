import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  FreeToolAccessReadReceiptSchema,
  FreeToolAccessRequestSchema,
  FreeToolAccessViewSchema,
} from '../src/creations/free-tool-access'

const start = '2027-04-01T12:00:00.000Z'
function receipt() {
  const profileId = randomUUID()
  return {
    purpose: 'free_tool_access_read_v1',
    request: {
      purpose: 'free_tool_access_v1',
      actor: {
        kind: 'learner_profile',
        actor: { userId: randomUUID(), profileId, sessionId: randomUUID() },
        sessionExpiresAt: '2027-04-01T12:00:30.000Z',
      },
      selection: {
        resource: { kind: 'free_tool', tool: 'pinta' },
        operation: 'reserve',
        catalogAudience: 'kids',
      },
    },
    identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: randomUUID() },
    generationCreatedAt: '2020-01-01T00:00:00.123456Z',
    observationHash: 'a'.repeat(64),
    checkedAt: start,
    validUntil: '2027-04-01T12:00:02.000Z',
  }
}
test('licença livre não aceita ferramenta de aula, pagador ou privilegiado no comando', () => {
  const f = receipt()
  expect(FreeToolAccessRequestSchema.safeParse(f.request).success).toBe(true)
  expect(FreeToolAccessRequestSchema.safeParse({ ...f.request, privileged: true }).success).toBe(
    false,
  )
  expect(FreeToolAccessRequestSchema.safeParse({ ...f.request, payer: randomUUID() }).success).toBe(
    false,
  )
  expect(
    FreeToolAccessRequestSchema.safeParse({
      ...f.request,
      selection: { ...f.request.selection, resource: { kind: 'free_tool', tool: 'lesson-pinta' } },
    }).success,
  ).toBe(false)
})
test('recibo privado correlaciona espécie, sujeito e prazo original; não exige criador igual ao autorizador', () => {
  const f = receipt()
  expect(FreeToolAccessReadReceiptSchema.safeParse(f).success).toBe(true)
  expect(
    FreeToolAccessReadReceiptSchema.safeParse({ ...f, validUntil: '2027-04-01T12:00:02.001Z' })
      .success,
  ).toBe(false)
  expect(
    FreeToolAccessReadReceiptSchema.safeParse({
      ...f,
      identity: { ...f.identity, profileId: randomUUID() },
    }).success,
  ).toBe(false)
  expect(
    FreeToolAccessReadReceiptSchema.safeParse({
      ...f,
      identity: { kind: 'adult_account', accountId: f.identity.profileId },
    }).success,
  ).toBe(false)
  expect(
    FreeToolAccessReadReceiptSchema.safeParse({
      ...f,
      generationCreatedAt: '2020-01-01T00:00:00.123Z',
    }).success,
  ).toBe(false)
})
test('View mantém leitura própria sem assinatura e não promete reserva quando bloqueado', () => {
  const view = {
    mode: 'editor',
    tool: 'pinta',
    catalogAudience: 'kids',
    canReserve: false,
    canReadOwn: true,
    canExportOwn: true,
    blockedBy: 'license',
  }
  expect(FreeToolAccessViewSchema.safeParse(view).success).toBe(true)
  expect(FreeToolAccessViewSchema.safeParse({ ...view, canReserve: true }).success).toBe(false)
  expect(FreeToolAccessViewSchema.safeParse({ ...view, canReadOwn: false }).success).toBe(false)
  expect(
    FreeToolAccessViewSchema.safeParse({
      ...view,
      mode: 'own_library',
      canReserve: null,
      blockedBy: null,
    }).success,
  ).toBe(true)
  expect(
    FreeToolAccessViewSchema.safeParse({
      ...view,
      mode: 'own_library',
      canReserve: true,
      blockedBy: null,
    }).success,
  ).toBe(false)
})
