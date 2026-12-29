import { describe, expect, test } from 'bun:test'
import {
  type ParentLearnerDirectoryEntry,
  ParentLearnerDirectoryEntrySchema,
  ParentLearnerDirectoryPageSchema,
  parentDirectoryProfileId,
} from '../src/family-identity/parent-directory'

const id = '11111111-1111-4111-8111-111111111111'
const guarded = {
  kind: 'guarded_profile',
  profile: {
    profileId: id,
    label: 'Criança acompanhada',
    avatarUrl: null,
    admission: 'pending',
    custodyKind: 'family_account',
    guardian: { role: 'companion', permissions: ['read_progress'], authorizationVersion: 2 },
  },
}
const legacy: ParentLearnerDirectoryEntry = {
  kind: 'legacy_profile',
  profile: {
    id,
    admissionState: 'ready',
    name: 'Lua',
    fullName: 'Lua Teste',
    publicNickname: 'Lua',
    identityConfirmed: true,
    avatarUrl: null,
    whatsapp: null,
    birthDate: '2016-04-10',
    publicProfileEnabled: false,
    voiceInputEnabled: false,
    sortOrder: 0,
  },
}

describe('diretório parental discriminado', () => {
  test('conserva os dois contratos sem inventar cadastro privado no resumo por guarda', () => {
    const native = ParentLearnerDirectoryEntrySchema.parse(guarded)
    expect(parentDirectoryProfileId(native)).toBe(id)
    expect(ParentLearnerDirectoryEntrySchema.parse(legacy)).toEqual(legacy)
    for (const key of ['birthDate', 'whatsapp', 'fullName', 'publicProfileEnabled', 'sortOrder'])
      expect(
        ParentLearnerDirectoryEntrySchema.safeParse({
          ...guarded,
          profile: { ...guarded.profile, [key]: null },
        }).success,
      ).toBe(false)
  })

  test('não aceita duplicata do mesmo perfil, inclusive através dos dois namespaces do diretório', () => {
    for (const profiles of [
      [guarded, guarded],
      [guarded, legacy],
    ])
      expect(
        ParentLearnerDirectoryPageSchema.safeParse({ profiles, nextCursor: null }).success,
      ).toBe(false)
  })

  test('cursor só pode referir a última entrada da página e a ordem é UUID estável', () => {
    expect(
      ParentLearnerDirectoryPageSchema.safeParse({
        profiles: [
          { ...legacy, profile: { ...legacy.profile, id: '22222222-2222-4222-8222-222222222222' } },
          guarded,
        ],
        nextCursor: null,
      }).success,
    ).toBe(false)
    expect(
      ParentLearnerDirectoryPageSchema.parse({ profiles: [guarded], nextCursor: id }).nextCursor,
    ).toBe(id)
    expect(
      ParentLearnerDirectoryPageSchema.safeParse({ profiles: [], nextCursor: id }).success,
    ).toBe(false)
    expect(
      ParentLearnerDirectoryPageSchema.safeParse({
        profiles: [guarded],
        nextCursor: '22222222-2222-4222-8222-222222222222',
      }).success,
    ).toBe(false)
  })
})
