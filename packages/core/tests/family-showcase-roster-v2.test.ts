import { expect, test } from 'bun:test'
import {
  canonicalFamilyShowcaseRosterV2,
  FamilyShowcaseRosterV2RequestSchema,
  FamilyShowcaseRosterV2Schema,
} from '../src/family-membership'

const id = '11111111-1111-4111-8111-111111111111',
  at = '2026-12-04T12:00:00.000Z'
const request = {
  purpose: 'family_showcase_roster_v2' as const,
  operationId: id,
  actor: { userId: id, sessionId: id },
  window: {
    checkedAt: at,
    validUntil: '2026-12-04T12:00:02.000Z',
    sessionExpiresAt: '2026-12-04T13:00:00.000Z',
  },
}
const adult = {
  subjectKind: 'adult_account' as const,
  subjectId: id,
  creatorAccountSnapshotId: id,
  subjectCreatedAt: null,
}
const payload = {
  source: 'auth-family-showcase-roster-v2' as const,
  request,
  decision: { state: 'resolved' as const, subjects: [adult] },
  checkedAt: at,
  validUntil: request.window.validUntil,
}
test('contrato fechado exige janela original <=2s e não aceita dados de nomes/role/licença', () => {
  expect(FamilyShowcaseRosterV2RequestSchema.safeParse(request).success).toBe(true)
  expect(
    FamilyShowcaseRosterV2RequestSchema.safeParse({
      ...request,
      window: { ...request.window, validUntil: '2026-12-04T12:00:02.001Z' },
    }).success,
  ).toBe(false)
  expect(FamilyShowcaseRosterV2RequestSchema.safeParse({ ...request, role: 'admin' }).success).toBe(
    false,
  )
  expect(
    FamilyShowcaseRosterV2Schema.safeParse({
      ...payload,
      snapshotHash: 'a'.repeat(64),
      nickname: 'Nome privado',
    }).success,
  ).toBe(false)
})
test('UUID igual pode ser conta e perfil; geração infantil não pode faltar nem virar milissegundos', () => {
  const parse = (subjects: unknown[]) =>
    FamilyShowcaseRosterV2Schema.safeParse({
      ...payload,
      decision: { state: 'resolved', subjects },
      snapshotHash: 'a'.repeat(64),
    }).success
  const child = {
    ...adult,
    subjectKind: 'learner_profile',
    subjectCreatedAt: '2026-01-01T00:00:00.123456Z',
  }
  expect(parse([adult, child])).toBe(true)
  expect(parse([adult, adult])).toBe(false)
  expect(parse([adult, { ...child, subjectCreatedAt: null }])).toBe(false)
  expect(parse([adult, { ...child, subjectCreatedAt: '2026-01-01T00:00:00.123Z' }])).toBe(false)
})
test('hash canônico inclui o pedido inteiro e a fonte não renova o prazo original', () => {
  expect(canonicalFamilyShowcaseRosterV2(payload)).toContain(request.window.sessionExpiresAt)
  expect(
    FamilyShowcaseRosterV2Schema.safeParse({
      ...payload,
      checkedAt: '2026-12-04T12:00:01.000Z',
      validUntil: '2026-12-04T12:00:03.000Z',
      snapshotHash: 'a'.repeat(64),
    }).success,
  ).toBe(false)
})
