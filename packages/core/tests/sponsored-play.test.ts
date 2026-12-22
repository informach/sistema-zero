import { describe, expect, test } from 'bun:test'
import {
  CreateSponsoredGuestSchema,
  parseSponsoredGuestNickname,
  SPONSORED_GUEST_ANIMALS,
  SPONSORED_GUEST_COLORS,
  SPONSORED_GUESTS_MAX,
  SponsoredGuestListSchema,
  SponsoredGuestNicknameSchema,
  sponsoredGuestNickname,
} from '../src/family-identity/sponsored-play'
import {
  HostingAuthorSchema,
  HostingDecisionRequestSchema,
} from '../src/multiplayer/hosting-decision'
import { SubjectStandingRequestSchema } from '../src/multiplayer/subject-standing'
import { parseGuestSessionClaim } from '../src/security'

const ID = '11111111-1111-4111-8111-111111111111'
const ACCOUNT = '22222222-2222-4222-8222-222222222222'

describe('convidado gratuito (5.4): o apelido montado', () => {
  test('recusa apelido fora da forma: texto livre, número fora de 1..99, cor sem concordar', () => {
    for (const value of [
      'Maria Silva',
      'Raposa Roxa',
      'Raposa Roxa 0',
      'Raposa Roxa 100',
      'Raposa Roxa 07',
      'Raposa Roxo 14',
      'Panda Roxa 14',
      'raposa roxa 14',
      'Raposa  Roxa 14',
      ' Raposa Roxa 14',
      'Raposa Roxa 14 ',
      'Dragão Roxo 14',
      'Raposa Lilás 14',
    ])
      expect(parseSponsoredGuestNickname(value)).toBeNull()
    expect(parseSponsoredGuestNickname(14)).toBeNull()
    expect(SponsoredGuestNicknameSchema.safeParse('Maria Silva').success).toBe(false)
  })

  test('recusa partes fora das listas no pedido de criar', () => {
    for (const nickname of [
      { animal: 'dragao', color: 'roxo', number: 14 },
      { animal: 'raposa', color: 'lilas', number: 14 },
      { animal: 'raposa', color: 'roxo', number: 0 },
      { animal: 'raposa', color: 'roxo', number: 100 },
      { animal: 'raposa', color: 'roxo', number: 1.5 },
      { animal: 'raposa', color: 'roxo', number: 14, name: 'Ana' },
    ])
      expect(CreateSponsoredGuestSchema.safeParse({ nickname }).success).toBe(false)
    // Nome real, nascimento, escola ou foto nunca entram no pedido.
    expect(
      CreateSponsoredGuestSchema.safeParse({
        nickname: { animal: 'raposa', color: 'roxo', number: 14 },
        birthDate: '2018-01-01',
      }).success,
    ).toBe(false)
    expect(() =>
      sponsoredGuestNickname({ animal: 'raposa', color: 'roxo', number: 120 } as never),
    ).toThrow(RangeError)
  })

  test('monta com a cor concordando e lê de volta, para todas as combinações', () => {
    expect(sponsoredGuestNickname({ animal: 'raposa', color: 'roxo', number: 14 })).toBe(
      'Raposa Roxa 14',
    )
    expect(sponsoredGuestNickname({ animal: 'panda', color: 'roxo', number: 3 })).toBe(
      'Panda Roxo 3',
    )
    for (const animal of SPONSORED_GUEST_ANIMALS)
      for (const color of SPONSORED_GUEST_COLORS) {
        const parts = { animal: animal.id, color: color.id, number: 99 }
        const nickname = sponsoredGuestNickname(parts)
        expect(nickname.length).toBeLessThanOrEqual(40)
        expect(parseSponsoredGuestNickname(nickname)).toEqual(parts)
      }
  })

  test('a lista do responsável tem no máximo três convidados', () => {
    const guest = (n: number) => ({
      id: `${ID.slice(0, -1)}${n}`,
      nickname: `Raposa Roxa ${n}`,
      createdAt: '2026-12-22T10:00:00.000Z',
      code: null,
    })
    expect(SPONSORED_GUESTS_MAX).toBe(3)
    expect(SponsoredGuestListSchema.safeParse({ guests: [1, 2, 3].map(guest) }).success).toBe(true)
    expect(SponsoredGuestListSchema.safeParse({ guests: [1, 2, 3, 4].map(guest) }).success).toBe(
      false,
    )
  })
})

describe('convidado gratuito (5.4): a claim e os contratos do Multiplayer', () => {
  test('a claim `guest` só vale com sessão, conta e apelido na forma, sem campo a mais', () => {
    const good = { sessionId: ID, accountId: ACCOUNT, nickname: 'Raposa Roxa 14' }
    expect(parseGuestSessionClaim(good)).toEqual(good)
    for (const bad of [
      null,
      [],
      { ...good, nickname: 'Ana Souza' },
      { ...good, sessionId: 'x' },
      { ...good, accountId: 'x' },
      { ...good, deviceId: ID },
      { sessionId: ID, accountId: ACCOUNT },
    ])
      expect(parseGuestSessionClaim(bad)).toBeNull()
  })

  test('o convidado participa (sessão `guest`), mas nunca é autor de sala', () => {
    const participant = { accountId: ACCOUNT, profileId: ID, audience: 'guest' }
    expect(
      HostingDecisionRequestSchema.safeParse({
        purpose: 'participate',
        participant,
        edge: null,
        session: { kind: 'guest', sessionId: ID, accountId: ACCOUNT },
      }).success,
    ).toBe(true)
    expect(HostingAuthorSchema.safeParse(participant).success).toBe(false)
    expect(
      HostingDecisionRequestSchema.safeParse({
        purpose: 'host',
        author: participant,
        language: 'javascript',
        edge: null,
      }).success,
    ).toBe(false)
    expect(
      SubjectStandingRequestSchema.safeParse({
        accountId: ACCOUNT,
        profileId: ID,
        audience: 'guest',
      }).success,
    ).toBe(true)
  })
})
