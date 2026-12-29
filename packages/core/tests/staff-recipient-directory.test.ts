import { expect, test } from 'bun:test'
import {
  canonicalStaffRecipientDirectorySnapshot,
  StaffRecipientDirectoryRequestSchema,
  StaffRecipientDirectorySchema,
} from '../src/staff/recipient-directory'

const id = 'abcdef01-1234-1234-1234-123456789abc',
  other = 'abcdef02-1234-1234-1234-123456789abc',
  actor = {
    userId: 'abcdef03-1234-1234-1234-123456789abc',
    sessionId: 'abcdef04-1234-1234-1234-123456789abc',
  }
function fixture() {
  const request = StaffRecipientDirectoryRequestSchema.parse({
    actor,
    query: { kind: 'select', profileIds: [id, other] },
  })
  return {
    source: 'staff-recipient-directory-v1' as const,
    request,
    operator: {
      state: 'resolved' as const,
      request: { actor, action: 'read' as const },
      role: 'staff' as const,
      userVersion: 0,
      checkedAt: '2026-12-01T00:00:00.000Z',
      validUntil: '2026-12-01T00:00:02.000Z',
    },
    records: [
      {
        profileId: id,
        profile: {
          profileId: id,
          creatorAccountSnapshotId: other,
          displayName: 'Criador(a)',
          status: 'active' as const,
          admissionState: 'pending' as const,
          detailsVersion: 1,
          createdAt: '2026-11-29T00:00:00.123456Z',
          custody: null,
          familyState: null,
        },
      },
      { profileId: other, profile: null },
    ],
    page: { total: 1, nextCursor: null },
    snapshotHash: 'a'.repeat(64),
  }
}
test('diretório da equipe normaliza IDs e exige consulta limitada sem autoridade no pedido', () => {
  expect(
    StaffRecipientDirectoryRequestSchema.parse({
      actor,
      query: { kind: 'search', q: '  apelido  ' },
    }).query,
  ).toEqual({ kind: 'search', q: 'apelido', after: null, limit: 50 })
  expect(
    StaffRecipientDirectoryRequestSchema.parse({
      actor,
      query: { kind: 'select', profileIds: [id.toUpperCase()] },
    }).query,
  ).toEqual({ kind: 'select', profileIds: [id] })
  for (const query of [
    { kind: 'select', profileIds: [] },
    { kind: 'select', profileIds: [id, id.toUpperCase()] },
    { kind: 'search', limit: 101 },
    { kind: 'search', q: 'a'.repeat(201) },
  ])
    expect(StaffRecipientDirectoryRequestSchema.safeParse({ actor, query }).success).toBe(false)
  expect(
    StaffRecipientDirectoryRequestSchema.safeParse({ ...fixture().request, privileged: true })
      .success,
  ).toBe(false)
})
test('diretório da equipe conserva seleção, ausência e custódiaNULL sem inferir conta ou família', () => {
  const f = fixture()
  expect(StaffRecipientDirectorySchema.safeParse(f).success).toBe(true)
  expect(canonicalStaffRecipientDirectorySnapshot(f)).toContain('2026-11-29T00:00:00.123456Z')
  for (const change of [
    { records: f.records.slice(0, 1) },
    { records: [...f.records].reverse() },
    { page: { total: 2, nextCursor: null } },
    { operator: { ...f.operator, request: { actor, action: 'manage' } } },
  ])
    expect(StaffRecipientDirectorySchema.safeParse({ ...f, ...change }).success).toBe(false)
})
test('diretório da equipe recusa campos privados e fatos de outra identidade ou família inventada', () => {
  const f = fixture(),
    record = f.records[0]
  if (!record?.profile) throw new Error('Perfil ausente.')
  for (const profile of [
    { ...record.profile, email: 'private@example.invalid' },
    { ...record.profile, birthDate: '2018-01-01' },
    { ...record.profile, profileId: other },
    { ...record.profile, familyState: 'active' },
  ])
    expect(
      StaffRecipientDirectorySchema.safeParse({
        ...f,
        records: [{ ...record, profile }, f.records[1]],
      }).success,
    ).toBe(false)
  expect(
    StaffRecipientDirectorySchema.safeParse({
      ...f,
      operator: {
        ...f.operator,
        request: { actor: { ...actor, sessionId: other }, action: 'read' },
      },
    }).success,
  ).toBe(false)
})
test('diretório da equipe confere ordem, limite e cursor da busca e inclui paginação no documento canônico', () => {
  const f = fixture(),
    profile = f.records[0]
  if (!profile?.profile) throw new Error('Perfil ausente.')
  const search = {
    ...f,
    request: StaffRecipientDirectoryRequestSchema.parse({
      actor,
      query: { kind: 'search', limit: 1 },
    }),
    records: [profile],
    page: { total: 2, nextCursor: id },
  }
  expect(StaffRecipientDirectorySchema.safeParse(search).success).toBe(true)
  expect(canonicalStaffRecipientDirectorySnapshot(search)).not.toBe(
    canonicalStaffRecipientDirectorySnapshot({ ...search, page: { total: 2, nextCursor: null } }),
  )
  for (const change of [
    { page: { total: 1, nextCursor: id } },
    { page: { total: 2, nextCursor: other } },
    { records: [{ ...profile, profile: { ...profile.profile, status: 'archived' } }] },
  ])
    expect(StaffRecipientDirectorySchema.safeParse({ ...search, ...change }).success).toBe(false)
})
