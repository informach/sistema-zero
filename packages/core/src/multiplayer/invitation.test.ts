import { expect, test } from 'bun:test'
import {
  ADMISSION_REFUSAL_REASONS,
  ADMISSION_REFUSAL_TEXT,
  AdmissionRequestViewSchema,
  GUARDIAN_PENDING_ADMISSIONS_MAX,
  GuardianAdmissionDecisionSchema,
  GuardianAdmissionsSchema,
  InvitationCodeSchema,
  InvitationResolvedSchema,
  MAX_TRUSTED_PLAY_LINKS,
  newInvitationCode,
  PendingAdmissionsSchema,
  PlayPeopleRequestSchema,
  PlayPeopleResponseSchema,
  TrustedPlayLinksSchema,
} from './invitation'

test('o código novo tem 32 bytes de entropia em base64url e nunca se repete', () => {
  const codes = new Set(Array.from({ length: 200 }, () => newInvitationCode()))
  expect(codes.size).toBe(200)
  for (const code of codes) expect(InvitationCodeSchema.safeParse(code).success).toBe(true)
  // Código curto, com caractere fora do alfabeto ou com preenchimento: recusado.
  for (const bad of ['abc', `${'a'.repeat(42)}=`, `${'a'.repeat(42)}+`, 'a'.repeat(44)])
    expect(InvitationCodeSchema.safeParse(bad).success).toBe(false)
})

test('a consulta do convite só diz o público e o prazo', () => {
  const ok = { invitation: { audience: 'kids', expiresAt: '2027-01-01T00:00:00.000Z' } }
  expect(InvitationResolvedSchema.safeParse(ok).success).toBe(true)
  for (const extra of [{ roomId: 'x' }, { hostName: 'Ana' }, { players: 2 }])
    expect(
      InvitationResolvedSchema.safeParse({ invitation: { ...ok.invitation, ...extra } }).success,
    ).toBe(false)
})

test('o pedido só mostra a sala depois de aprovado', () => {
  const id = '11111111-1111-4111-a111-111111111111'
  expect(
    AdmissionRequestViewSchema.safeParse({ request: { id, status: 'pending', room: null } })
      .success,
  ).toBe(true)
  expect(
    AdmissionRequestViewSchema.safeParse({
      request: { id, status: 'approved', room: { roomId: id, generation: 1 } },
    }).success,
  ).toBe(true)
  expect(
    AdmissionRequestViewSchema.safeParse({ request: { id, status: 'maybe', room: null } }).success,
  ).toBe(false)
})

test('a lista de quem hospeda tem no máximo oito pedidos e só o nome de exibição', () => {
  const item = {
    id: '11111111-1111-4111-a111-111111111111',
    label: 'Gabriel',
    createdAt: '2027-01-01T00:00:00.000Z',
  }
  expect(PendingAdmissionsSchema.safeParse({ requests: Array(8).fill(item) }).success).toBe(true)
  expect(PendingAdmissionsSchema.safeParse({ requests: Array(9).fill(item) }).success).toBe(false)
  expect(
    PendingAdmissionsSchema.safeParse({ requests: [{ ...item, email: 'x@y.z' }] }).success,
  ).toBe(false)
})

test('o pedido cancelado por quem pediu (MP-45) nunca mostra a sala', () => {
  const id = '11111111-1111-4111-a111-111111111111'
  expect(
    AdmissionRequestViewSchema.safeParse({ request: { id, status: 'cancelled', room: null } })
      .success,
  ).toBe(true)
  expect(
    AdmissionRequestViewSchema.safeParse({
      request: { id, status: 'cancelled', room: { roomId: id, generation: 1 } },
    }).success,
  ).toBe(false)
})

// Etapa 5.3b: outra família, a decisão do responsável e o vínculo de confiança.
test('o pedido de outra família espera o responsável antes de quem hospeda', () => {
  const id = '11111111-1111-4111-a111-111111111111'
  expect(
    AdmissionRequestViewSchema.safeParse({
      request: { id, status: 'guardian_pending', room: null },
    }).success,
  ).toBe(true)
  // Esperando o responsável, a sala nunca aparece.
  expect(
    AdmissionRequestViewSchema.safeParse({
      request: { id, status: 'guardian_pending', room: { roomId: id, generation: 1 } },
    }).success,
  ).toBe(false)
})

test('quem hospeda sabe que o pedido é de outra família, sem nome real', () => {
  const item = {
    id: '11111111-1111-4111-a111-111111111111',
    label: 'Raio Azul',
    otherFamily: true,
    createdAt: '2027-01-01T00:00:00.000Z',
  }
  expect(PendingAdmissionsSchema.safeParse({ requests: [item] }).success).toBe(true)
  for (const extra of [{ fullName: 'Ana Souza' }, { school: 'Escola X' }, { city: 'Recife' }])
    expect(PendingAdmissionsSchema.safeParse({ requests: [{ ...item, ...extra }] }).success).toBe(
      false,
    )
})

test('o responsável vê só os pedidos das suas crianças, com o apelido de quem convida', () => {
  const id = '11111111-1111-4111-a111-111111111111'
  const item = {
    id,
    profileId: id,
    hostLabel: 'Raio Azul',
    audience: 'kids',
    createdAt: '2027-01-01T00:00:00.000Z',
    expiresAt: '2027-01-01T00:10:00.000Z',
  }
  expect(GuardianAdmissionsSchema.safeParse({ requests: [item] }).success).toBe(true)
  expect(
    GuardianAdmissionsSchema.safeParse({ requests: [{ ...item, hostName: 'Ana Souza' }] }).success,
  ).toBe(false)
  expect(
    GuardianAdmissionsSchema.safeParse({
      requests: Array(GUARDIAN_PENDING_ADMISSIONS_MAX + 1).fill(item),
    }).success,
  ).toBe(false)
})

test('a decisão do responsável só aceita confiar, nada de identidade no corpo', () => {
  expect(GuardianAdmissionDecisionSchema.safeParse({}).success).toBe(true)
  expect(GuardianAdmissionDecisionSchema.safeParse({ trust: true }).success).toBe(true)
  for (const bad of [{ trust: 'sim' }, { profileId: 'x' }, { guardianAccountId: 'x' }])
    expect(GuardianAdmissionDecisionSchema.safeParse(bad).success).toBe(false)
})

test('os vínculos de confiança mostram só o apelido da criança amiga', () => {
  const id = '11111111-1111-4111-a111-111111111111'
  const link = { id, profileId: id, friendLabel: 'Raio Azul', createdAt: '2027-01-01T00:00:00Z' }
  expect(TrustedPlayLinksSchema.safeParse({ links: [link] }).success).toBe(true)
  expect(
    TrustedPlayLinksSchema.safeParse({ links: [{ ...link, friendProfileId: id }] }).success,
  ).toBe(false)
  expect(
    TrustedPlayLinksSchema.safeParse({ links: Array(MAX_TRUSTED_PLAY_LINKS + 1).fill(link) })
      .success,
  ).toBe(false)
})

test('a pergunta ao Members leva só ids e devolve só o apelido público e a guarda', () => {
  const id = '11111111-1111-4111-a111-111111111111'
  expect(
    PlayPeopleRequestSchema.safeParse({ op: 'public-nicknames', profileIds: [id] }).success,
  ).toBe(true)
  expect(
    PlayPeopleRequestSchema.safeParse({ op: 'guardianship', accountId: id, profileId: id }).success,
  ).toBe(true)
  expect(
    PlayPeopleRequestSchema.safeParse({ op: 'public-nicknames', profileIds: Array(17).fill(id) })
      .success,
  ).toBe(false)
  expect(
    PlayPeopleResponseSchema.safeParse({
      op: 'public-nicknames',
      nicknames: [{ profileId: id, publicNickname: null }],
    }).success,
  ).toBe(true)
  // O nome real nunca viaja.
  expect(
    PlayPeopleResponseSchema.safeParse({
      op: 'public-nicknames',
      nicknames: [{ profileId: id, publicNickname: 'Raio', name: 'Ana Souza' }],
    }).success,
  ).toBe(false)
  expect(
    PlayPeopleResponseSchema.safeParse({
      op: 'guardianship',
      accountId: id,
      profileId: id,
      guardian: true,
    }).success,
  ).toBe(true)
})

test('as recusas de outra família têm motivo e frase próprios', () => {
  for (const reason of ADMISSION_REFUSAL_REASONS)
    expect(ADMISSION_REFUSAL_TEXT[reason].length).toBeGreaterThan(10)
  expect(ADMISSION_REFUSAL_TEXT.public_nickname_required).toContain('apelido')
})
