import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  AcceptFamilyAdultInvitationSchema,
  AdultPublicIdentitiesRequestSchema,
  AdultPublicIdentityViewSchema,
  FAMILY_PARTICIPATION_TERMS_VERSION,
  FAMILY_REPLACEMENT_COOLDOWN_DAYS,
  familyReplacementAvailableAt,
  IssueFamilyAdultInvitationSchema,
  UpdateAdultPublicIdentitySchema,
} from '../src/family-membership'
import {
  adultNicknameIssue,
  FAMILY_WELCOME_AUDIENCE_LABELS,
  maskFamilyInvitationEmail,
  normalizeAdultNickname,
  purposesForWelcomeAudience,
  welcomeAudienceForPurposes,
} from '../src/family-membership/nickname'

const owner = { email: 'mariana.souza@exemplo.com.br', firstName: 'Mariana', lastName: 'Souza' }
const uuid = '0190f3f0-0000-7000-8000-000000000001'

describe('apelido do adulto', () => {
  test('normaliza espaços e aceita o primeiro nome escolhido pela pessoa', () => {
    expect(normalizeAdultNickname('  Mari   Criadora ')).toBe('Mari Criadora')
    expect(adultNicknameIssue('Mariana', owner)).toBeNull()
    expect(adultNicknameIssue('Mãe da Lia', owner)).toBeNull()
  })

  test('recusa e-mail, nome completo e contato', () => {
    expect(adultNicknameIssue('marianasouza', owner)).toBe('fullName')
    expect(adultNicknameIssue('Mari', { ...owner, email: 'mari@exemplo.com' })).toBe('email')
    expect(adultNicknameIssue('Mari Criadora', { ...owner, email: 'mari@exemplo.com' })).toBeNull()
    expect(adultNicknameIssue('joaosilva83 pai', { ...owner, email: 'joaosilva83@x.com' })).toBe(
      'email',
    )
    expect(adultNicknameIssue('Mariana Souza', owner)).toBe('fullName')
    expect(adultNicknameIssue('Souza Mariana', owner)).toBe('fullName')
    expect(adultNicknameIssue('ana@x', owner)).toBe('contact')
    expect(adultNicknameIssue('zap 119876543', owner)).toBe('contact')
    expect(adultNicknameIssue('site.com', owner)).toBe('contact')
    expect(adultNicknameIssue('Equipe Zero', owner)).toBe('reserved')
    expect(adultNicknameIssue('Suporte da Ana', owner)).toBe('reserved')
    expect(adultNicknameIssue('Sistema Zero BR', owner)).toBe('reserved')
    expect(adultNicknameIssue('Ana da equipe', owner)).toBeNull()
  })

  test('recusa tamanho e caracteres fora da régua', () => {
    expect(adultNicknameIssue('Al')).toBe('length')
    expect(adultNicknameIssue('x'.repeat(25))).toBe('length')
    expect(adultNicknameIssue('-Ana')).toBe('characters')
    expect(adultNicknameIssue('Ana <3')).toBe('characters')
  })

  test('o subpath do apelido não importa nada (roda no navegador)', () => {
    const source = readFileSync(
      new URL('../src/family-membership/nickname.ts', import.meta.url),
      'utf8',
    )
    expect(/^import /m.test(source)).toBe(false)
  })

  test('as respostas das boas-vindas são as da proposta', () => {
    expect(Object.values(FAMILY_WELCOME_AUDIENCE_LABELS)).toEqual([
      'Aprender e criar',
      'Acompanhar uma criança',
      'Acompanhar uma criança mais para frente',
    ])
  })

  test('as marcações das boas-vindas viram a resposta gravada e voltam a ela', () => {
    expect(welcomeAudienceForPurposes(new Set())).toBeNull()
    expect(welcomeAudienceForPurposes(new Set(['aprender', 'criar'] as const))).toBe('just_me')
    expect(welcomeAudienceForPurposes(new Set(['criar', 'acompanhar'] as const))).toBe(
      'me_and_child_now',
    )
    expect([...purposesForWelcomeAudience('me_and_child_now')]).toEqual(['aprender', 'acompanhar'])
    expect([...purposesForWelcomeAudience('child_later')]).toEqual(['aprender', 'acompanhar'])
    expect([...purposesForWelcomeAudience('child_later', ['criar', 'acompanhar'])]).toEqual([
      'criar',
      'acompanhar',
    ])
    expect(welcomeAudienceForPurposes(new Set(['criar']), 'child_later')).toBe('just_me')
    expect(purposesForWelcomeAudience(null).size).toBe(0)
  })
})

describe('comandos da pertença familiar', () => {
  test('a atualização exige um campo e devolve o apelido normalizado', () => {
    expect(
      UpdateAdultPublicIdentitySchema.safeParse({ expectedVersion: 0, requestId: uuid }).success,
    ).toBe(false)
    const parsed = UpdateAdultPublicIdentitySchema.parse({
      nickname: '  Leo  Pai ',
      expectedVersion: 0,
      requestId: uuid,
    })
    expect(parsed.nickname).toBe('Leo Pai')
  })

  test('lote 6: as marcações das boas-vindas vão em ordem, sem repetir e coerentes com a resposta', () => {
    const base = { expectedVersion: 0, requestId: uuid }
    const parsed = UpdateAdultPublicIdentitySchema.parse({
      ...base,
      welcomePurposes: ['criar', 'acompanhar'],
    })
    expect(parsed.welcomePurposes).toEqual(['criar', 'acompanhar'])
    expect(
      UpdateAdultPublicIdentitySchema.safeParse({
        ...base,
        welcomePurposes: ['acompanhar', 'aprender'],
        welcomeAudience: 'me_and_child_now',
      }).success,
    ).toBe(true)
    for (const wrong of [
      { welcomePurposes: [] },
      { welcomePurposes: ['criar', 'criar'] },
      { welcomePurposes: ['jogar'] },
      { welcomePurposes: ['aprender', 'criar', 'acompanhar', 'aprender'] },
      { welcomePurposes: ['criar'], welcomeAudience: 'me_and_child_now' },
    ])
      expect(UpdateAdultPublicIdentitySchema.safeParse({ ...base, ...wrong }).success).toBe(false)
    const view = { nickname: null, welcomeAudience: null, nicknameModerated: false, version: 0 }
    // Sem marcações gravadas o Auth não manda o campo: o Família de antes segue lendo.
    expect(AdultPublicIdentityViewSchema.safeParse(view).success).toBe(true)
    expect(
      AdultPublicIdentityViewSchema.parse({
        ...view,
        welcomeAudience: 'just_me',
        welcomePurposes: ['criar', 'aprender'],
      }).welcomePurposes,
    ).toEqual(['criar', 'aprender'])
  })

  test('o convite normaliza o e-mail', () => {
    expect(
      IssueFamilyAdultInvitationSchema.parse({
        recipientEmail: ' Ana@Exemplo.COM ',
        requestId: uuid,
      }).recipientEmail,
    ).toBe('ana@exemplo.com')
  })

  test('aceitar exige os Termos da versão vigente', () => {
    const token = 'a'.repeat(43)
    const base = { token, requestId: uuid, termsVersion: FAMILY_PARTICIPATION_TERMS_VERSION }
    expect(
      AcceptFamilyAdultInvitationSchema.safeParse({ ...base, acceptTerms: true }).success,
    ).toBe(true)
    expect(
      AcceptFamilyAdultInvitationSchema.safeParse({ ...base, acceptTerms: false }).success,
    ).toBe(false)
    expect(
      AcceptFamilyAdultInvitationSchema.safeParse({
        ...base,
        termsVersion: 'outra',
        acceptTerms: true,
      }).success,
    ).toBe(false)
  })

  test('a consulta interna recusa ids repetidos', () => {
    expect(AdultPublicIdentitiesRequestSchema.safeParse({ userIds: [uuid, uuid] }).success).toBe(
      false,
    )
  })

  test('a espera da substituição comum é de 30 dias', () => {
    const exit = new Date('2026-12-04T12:00:00.000Z')
    expect(familyReplacementAvailableAt(null)).toBeNull()
    expect(familyReplacementAvailableAt(exit)?.toISOString()).toBe('2027-01-03T12:00:00.000Z')
    expect(FAMILY_REPLACEMENT_COOLDOWN_DAYS).toBe(30)
  })

  test('a dica do e-mail esconde o nome', () => {
    expect(maskFamilyInvitationEmail('paula@exemplo.com.br')).toBe('pa***@exemplo.com.br')
    expect(maskFamilyInvitationEmail('ana@x.com')).toBe('a***@x.com')
  })
})
