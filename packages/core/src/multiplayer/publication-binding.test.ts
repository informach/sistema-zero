import { expect, test } from 'bun:test'
import { PublicationBindingSchema } from './publication-binding'

const binding = {
  publicationId: '11111111-1111-4111-a111-111111111111',
  revision: 'a'.repeat(64),
  accountId: '22222222-2222-4222-a222-222222222222',
  profileId: '33333333-3333-4333-a333-333333333333',
  audience: 'kids',
  ownershipVersion: 1,
  space: { kind: 'public', id: null },
}
test('o contrato exige os campos de conta e perfil, sem completar pelo autor legado', () => {
  const parsed = PublicationBindingSchema.safeParse({
    ...binding,
    publicationId: binding.publicationId.toUpperCase(),
  })
  expect(parsed.success && parsed.data.publicationId).toBe(binding.publicationId)
  const { accountId: _account, ...withoutAccount } = binding
  const { profileId: _profile, ...withoutProfile } = binding
  expect(PublicationBindingSchema.safeParse(withoutAccount).success).toBe(false)
  expect(PublicationBindingSchema.safeParse(withoutProfile).success).toBe(false)
  expect(
    PublicationBindingSchema.safeParse({ ...withoutAccount, authorId: binding.profileId }).success,
  ).toBe(false)
})
test('o espaço da publicação é explícito e não transforma sala em descoberta pública', () => {
  expect(
    PublicationBindingSchema.safeParse({
      ...binding,
      space: { kind: 'family', id: binding.accountId },
    }).success,
  ).toBe(true)
  expect(
    PublicationBindingSchema.safeParse({
      ...binding,
      space: { kind: 'institution', id: binding.accountId },
    }).success,
  ).toBe(true)
  for (const space of [
    { kind: 'public', id: binding.accountId },
    { kind: 'family', id: null },
    { kind: 'institution', id: null },
    { kind: 'public', id: null, publicRooms: true },
  ])
    expect(PublicationBindingSchema.safeParse({ ...binding, space }).success).toBe(false)
})
test('o vínculo recusa versão imprecisa, revisão ilimitada e campos de autorização inventados', () => {
  for (const value of [
    { ...binding, ownershipVersion: 0 },
    { ...binding, ownershipVersion: Number.MAX_SAFE_INTEGER + 1 },
    { ...binding, ownershipVersion: 1.5 },
    { ...binding, revision: '' },
    { ...binding, revision: 'a'.repeat(161) },
    { ...binding, allowed: true },
  ])
    expect(PublicationBindingSchema.safeParse(value).success).toBe(false)
})
