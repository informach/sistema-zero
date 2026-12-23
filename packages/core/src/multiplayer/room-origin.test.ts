import { expect, test } from 'bun:test'
import { RoomOriginSchema, roomOriginAuthor } from './room-origin'

const saved = {
  kind: 'saved-project',
  projectId: '01JF8ZQ2V3X4Y5Z6A7B8C9D0EF',
  revision: 7,
  sourceHash: 'a'.repeat(64),
  accountId: '22222222-2222-4222-a222-222222222222',
  profileId: '33333333-3333-4333-a333-333333333333',
  audience: 'kids',
} as const

const binding = {
  publicationId: '11111111-1111-4111-a111-111111111111',
  revision: 'b'.repeat(64),
  accountId: '22222222-2222-4222-a222-222222222222',
  profileId: '33333333-3333-4333-a333-333333333333',
  audience: 'adult',
  ownershipVersion: 1,
  space: { kind: 'public', id: null },
} as const

test('a origem é um dos tipos explícitos, sem tipo implícito nem campo a mais', () => {
  expect(RoomOriginSchema.safeParse(saved).success).toBe(true)
  expect(RoomOriginSchema.safeParse({ kind: 'publication', binding }).success).toBe(true)
  const { kind: _kind, ...withoutKind } = saved
  expect(RoomOriginSchema.safeParse(withoutKind).success).toBe(false)
  expect(RoomOriginSchema.safeParse({ ...saved, kind: 'remix' }).success).toBe(false)
  expect(
    RoomOriginSchema.safeParse({ ...saved, publicationId: binding.publicationId }).success,
  ).toBe(false)
  // A publicação continua sendo o vínculo de sempre, inteiro; nada de vínculo solto no topo.
  expect(RoomOriginSchema.safeParse({ kind: 'publication', ...binding }).success).toBe(false)
})

test('o projeto salvo exige revisão exata e o hash da cópia selada, nunca um id derivado', () => {
  for (const revision of [0, -1, 1.5, '7'])
    expect(RoomOriginSchema.safeParse({ ...saved, revision }).success).toBe(false)
  for (const sourceHash of ['A'.repeat(64), 'a'.repeat(63), ''])
    expect(RoomOriginSchema.safeParse({ ...saved, sourceHash }).success).toBe(false)
  for (const projectId of ['', 'a/b', 'x'.repeat(65), '../projeto'])
    expect(RoomOriginSchema.safeParse({ ...saved, projectId }).success).toBe(false)
  expect(RoomOriginSchema.safeParse({ ...saved, audience: 'school' }).success).toBe(false)
  expect(RoomOriginSchema.safeParse({ ...saved, profileId: 'perfil' }).success).toBe(false)
})

test('o autor sai da origem nos dois tipos, com os ids normalizados', () => {
  const parsed = RoomOriginSchema.parse({ ...saved, profileId: saved.profileId.toUpperCase() })
  expect(roomOriginAuthor(parsed)).toEqual({
    accountId: saved.accountId,
    profileId: saved.profileId,
    audience: 'kids',
  })
  expect(roomOriginAuthor(RoomOriginSchema.parse({ kind: 'publication', binding }))).toEqual({
    accountId: binding.accountId,
    profileId: binding.profileId,
    audience: 'adult',
  })
})

const draft = {
  kind: 'school-lesson-draft',
  institutionId: '44444444-4444-4444-a444-444444444444',
  classId: '77777777-7777-4777-a777-777777777777',
  lessonId: '55555555-5555-4555-a555-555555555555',
  blockId: '66666666-6666-4666-a666-666666666666',
  revision: 3,
  sourceHash: 'c'.repeat(64),
  profileId: '33333333-3333-4333-a333-333333333333',
} as const

test('o rascunho da aula da escola recusa campo a mais, conta, público e revisão fora da forma', () => {
  expect(RoomOriginSchema.safeParse(draft).success).toBe(true)
  // O aluno da escola não tem conta nem público: o perfil é o autor, sempre no Kids.
  expect(RoomOriginSchema.safeParse({ ...draft, accountId: draft.profileId }).success).toBe(false)
  expect(RoomOriginSchema.safeParse({ ...draft, audience: 'kids' }).success).toBe(false)
  expect(RoomOriginSchema.safeParse({ ...draft, projectId: 'abc' }).success).toBe(false)
  for (const field of ['institutionId', 'classId', 'lessonId', 'blockId', 'profileId'] as const) {
    expect(RoomOriginSchema.safeParse({ ...draft, [field]: 'não-é-uuid' }).success).toBe(false)
    const { [field]: _gone, ...without } = draft
    expect(RoomOriginSchema.safeParse(without).success).toBe(false)
  }
  for (const revision of [0, -1, 1.5, '3'])
    expect(RoomOriginSchema.safeParse({ ...draft, revision }).success).toBe(false)
  for (const sourceHash of ['C'.repeat(64), 'c'.repeat(63), ''])
    expect(RoomOriginSchema.safeParse({ ...draft, sourceHash }).success).toBe(false)
})

test('no rascunho da aula o perfil do aluno é o autor e a conta do slot, no público Kids', () => {
  const parsed = RoomOriginSchema.parse({ ...draft, profileId: draft.profileId.toUpperCase() })
  expect(roomOriginAuthor(parsed)).toEqual({
    accountId: draft.profileId,
    profileId: draft.profileId,
    audience: 'kids',
  })
})
