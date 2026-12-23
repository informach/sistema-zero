import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import type {
  GuardianAuthorizationDecision,
  GuardianAuthorizationRequest,
} from '@sistemazero/core/family-identity'
import { ForbiddenError, TooManyRequestsError } from '@sistemazero/core/http'
import type { SchoolSessionClaim } from '@sistemazero/core/security'
import { SignJWT } from 'jose'
import { SchoolAccessService } from '../../src/application/school-access/school-access.service'
import type {
  SchoolAccessRepository,
  SchoolTicketRedeemInput,
} from '../../src/domain/ports/school-access-repository.port'
import type { AccessTokenClaims } from '../../src/domain/ports/token-issuer.port'
import {
  SchoolAccessUnavailableError,
  SchoolBadgeInvalidError,
  SchoolDeviceRequiredError,
  SchoolProvisionalHasWorkError,
  SchoolTicketInvalidError,
  SchoolTicketLockedError,
  SchoolTicketUsedError,
} from '../../src/domain/school-access/errors'
import {
  createSchoolCode,
  schoolBadgeValidUntil,
  schoolLearnerRequestHash,
  schoolSecretHash,
} from '../../src/domain/school-access/policy'
import { ParentReauthenticationRequiredError } from '../../src/domain/study-access/errors'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { hs256Signing, TEST_AUDIENCE, TEST_HS256_SECRET, TEST_ISSUER } from '../helpers'

const school = (): SchoolSessionClaim => ({
  kind: 'school',
  sessionId: randomUUID(),
  deviceId: randomUUID(),
  institutionId: randomUUID(),
  badgeId: randomUUID(),
})

const issuer = (valid = true) =>
  createJoseTokenIssuer({
    signing: hs256Signing(),
    issuer: TEST_ISSUER,
    audience: TEST_AUDIENCE,
    accessTtlSeconds: 900,
    validateKidsSession: async () => valid,
  })

async function signed(claims: Record<string, unknown>, subject: string) {
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT({ typ: 'access', role: 'customer', status: 'active', ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(subject)
    .setIssuer(TEST_ISSUER)
    .setAudience(TEST_AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + 600)
    .sign(new TextEncoder().encode(TEST_HS256_SECRET))
}

describe('token da sessão do crachá (E5)', () => {
  test('só o mínimo: o perfil no sub, a claim school, sem e-mail, pfl, inst ou app', async () => {
    const profileId = randomUUID()
    const kids = school()
    const { token, expiresInSeconds } = await issuer().issueSchoolAccessToken({
      profileId,
      kids,
      expiresInSeconds: 600,
    })
    expect(expiresInSeconds).toBe(600)
    const claims = await issuer().verifyAccessToken(token)
    expect(claims).toMatchObject({ sub: profileId, kids, role: 'customer', status: 'active' })
    expect(claims?.email).toBe('')
    expect(claims?.pfl).toBeUndefined()
    expect(claims?.inst).toBeUndefined()
    expect(claims?.app).toBeUndefined()
    // O prazo nunca passa do access token de sempre.
    const short = createJoseTokenIssuer({
      signing: hs256Signing(),
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      accessTtlSeconds: 300,
    })
    expect(
      (await short.issueSchoolAccessToken({ profileId, kids, expiresInSeconds: 600 }))
        .expiresInSeconds,
    ).toBe(300)
  })

  test('sessão encerrada no Auth: o token deixa de valer', async () => {
    const { token } = await issuer().issueSchoolAccessToken({
      profileId: randomUUID(),
      kids: school(),
      expiresInSeconds: 600,
    })
    expect(await issuer(false).verifyAccessToken(token)).toBeNull()
  })

  test('o emissor da conta recusa a claim school; a claim school com pfl, inst ou act não vale', async () => {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create('ana@example.com'),
      passwordHash: 'x',
      firstName: 'Ana',
      lastName: 'Lima',
    })
    expect(
      await issuer()
        .issueAccessToken(user, { kids: school() })
        .then(
          () => 'emitiu',
          () => 'recusou',
        ),
    ).toBe('recusou')
    const profileId = randomUUID()
    const kids = school()
    for (const extra of [
      { pfl: { accountId: randomUUID() } },
      { inst: [{ i: randomUUID(), k: 'escola', r: 'aluno' }] },
      { act: { sub: randomUUID() } },
    ])
      expect(
        await issuer().verifyAccessToken(await signed({ kids, ...extra }, profileId)),
      ).toBeNull()
    expect(await issuer().verifyAccessToken(await signed({ kids }, 'nao-e-uuid'))).toBeNull()
    expect(await issuer().verifyAccessToken(await signed({ kids }, profileId))).not.toBeNull()
    expect(
      await issuer()
        .issueSchoolAccessToken({ profileId: 'x', kids, expiresInSeconds: 600 })
        .then(
          () => 'emitiu',
          () => 'recusou',
        ),
    ).toBe('recusou')
  })
})

describe('régua do acesso da escola (E5)', () => {
  test('os códigos usam só o alfabeto da escola e os hashes separam os tipos', () => {
    for (const length of [6, 7, 8, 32])
      expect(createSchoolCode(length)).toMatch(/^[A-HJ-NP-Z2-9]+$/)
    expect(schoolSecretHash('ticket', 'ABC')).not.toBe(schoolSecretHash('badge', 'ABC'))
    expect(schoolLearnerRequestHash(' Theo  Costa ', '2016-03-14')).toBe(
      schoolLearnerRequestHash('Theo Costa', '2016-03-14'),
    )
  })

  test('o crachá vale até o fim do último dia do ano letivo em São Paulo', () => {
    expect(schoolBadgeValidUntil('2027-12-20').toISOString()).toBe('2027-12-21T03:00:00.000Z')
  })
})

describe('SchoolAccessService sem banco (E5)', () => {
  function stub(
    overrides: Partial<SchoolAccessRepository> = {},
    options: {
      clock?: () => Date
      recent?: boolean
      authorize?: (
        request: GuardianAuthorizationRequest,
        now: Date,
      ) => Promise<GuardianAuthorizationDecision>
      provisionalWork?: (profileId: string) => Promise<boolean>
    } = {},
  ) {
    const calls: string[] = []
    const repository = new Proxy({} as SchoolAccessRepository, {
      get(_target, property: string) {
        if (property in overrides) return overrides[property as keyof SchoolAccessRepository]
        return async (keyHash: string) => {
          calls.push(property)
          if (property === 'reserveAttempt') return { keyHash, resetsAt: new Date() }
          return null
        }
      },
    })
    const service = new SchoolAccessService({
      repository,
      tokens: issuer(),
      guardians: {
        resolveParentSession: async (userId, sessionId) => ({
          actor: { actorId: userId, sessionId },
          recentAuthentication: options.recent ?? false,
        }),
      },
      guardianAuthority: {
        authorize: async (request, now) => {
          if (!options.authorize) throw new Error('não deveria autorizar')
          return options.authorize(request, now)
        },
      },
      provisionalWork: {
        hasWork: async (profileId) => {
          if (!options.provisionalWork) throw new Error('não deveria perguntar o trabalho')
          return options.provisionalWork(profileId)
        },
      },
      clock: options.clock,
    })
    return { service, calls }
  }
  const adult = (extra: Partial<AccessTokenClaims> = {}): AccessTokenClaims => ({
    sub: randomUUID(),
    sid: randomUUID(),
    authTime: Math.floor(Date.now() / 1000),
    email: 'mae@example.com',
    firstName: 'Mariana',
    lastName: 'Costa',
    role: 'customer',
    status: 'active',
    ...extra,
  })
  const failure = (promise: Promise<unknown>) =>
    promise.then(
      () => null,
      (error: unknown) => error,
    )

  test('o pedido do perfil usa o cadastro como chave e confere o nascimento', async () => {
    const { service } = stub()
    const registrationId = randomUUID()
    const base = {
      requestId: registrationId,
      institutionId: randomUUID(),
      registrationId,
      fullName: 'Theo Costa',
      birthDate: '2016-03-14',
    }
    expect(
      await failure(service.ensureLearnerProfile({ ...base, requestId: randomUUID() })),
    ).toBeInstanceOf(ValidationError)
    expect(
      await failure(service.ensureLearnerProfile({ ...base, birthDate: '2999-01-01' })),
    ).toBeInstanceOf(ValidationError)
    expect(await failure(service.ensureLearnerProfile({ ...base, fullName: 'Ab' }))).toBeInstanceOf(
      ValidationError,
    )
  })

  test('crachá de ano letivo que já acabou e lote com aluno repetido são recusados', async () => {
    const { service } = stub()
    const registrationId = randomUUID()
    const base = {
      institutionId: randomUUID(),
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: randomUUID(),
    }
    expect(
      await failure(
        service.issueBadges({
          ...base,
          validThrough: '2020-12-20',
          items: [{ registrationId, className: '5º B', fullName: 'Theo Costa' }],
        }),
      ),
    ).toBeInstanceOf(ValidationError)
    expect(
      await failure(
        service.issueTickets({
          ...base,
          items: [
            { registrationId, className: '5º B', fullName: 'Aluno Teste', birthDate: '2016-01-02' },
            { registrationId, className: '5º B', fullName: 'Aluno Teste', birthDate: '2016-01-02' },
          ],
        }),
      ),
    ).toBeInstanceOf(ValidationError)
  })

  test('o bilhete é do Família: Escola e perfil não passam; resgatar pede login recente', async () => {
    const { service, calls } = stub()
    for (const claims of [
      adult({ app: 'escola' }),
      adult({ sid: undefined, pfl: { accountId: randomUUID() } }),
    ])
      expect(
        await failure(service.checkTicket(claims, { code: 'K7QM-4P2X', birthDate: '2016-03-14' })),
      ).toBeInstanceOf(ForbiddenError)
    expect(
      await failure(
        service.redeemTicket(adult(), {
          code: 'K7QM-4P2X',
          birthDate: '2016-03-14',
          mode: 'take_provisional',
        }),
      ),
    ).toBeInstanceOf(ParentReauthenticationRequiredError)
    expect(calls).not.toContain('redeemTicket')
  })

  test('código fora do formato conta como tentativa e não vai ao banco do bilhete', async () => {
    const { service, calls } = stub()
    expect(
      await failure(service.checkTicket(adult(), { code: 'curto', birthDate: '2016-03-14' })),
    ).toBeInstanceOf(SchoolTicketInvalidError)
    expect(calls).toEqual(['reserveAttempt'])
  })

  test('tentativas esgotadas: 429 antes de qualquer conferência', async () => {
    const { service, calls } = stub({ reserveAttempt: async () => null })
    expect(
      await failure(service.checkTicket(adult(), { code: 'K7QM-4P2X', birthDate: '2016-03-14' })),
    ).toBeInstanceOf(TooManyRequestsError)
    expect(calls).not.toContain('checkTicket')
  })

  test('o tablet sem token válido não chega ao crachá; crachá errado conta no tablet', async () => {
    const device = {
      id: randomUUID(),
      institutionId: randomUUID(),
      institutionName: 'Escola',
      label: 'Tablet 07',
      location: null,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 86_400_000),
      lastEntryAt: null,
      lastClassName: null,
      revokedAt: null,
    }
    const { service, calls } = stub({ findDevice: async () => device })
    expect(await failure(service.enter({ deviceToken: 'curto', code: 'QM74P2' }))).toBeInstanceOf(
      SchoolDeviceRequiredError,
    )
    const token = 'a'.repeat(43)
    expect(await failure(service.enter({ deviceToken: token, code: 'QM74P' }))).toBeInstanceOf(
      SchoolBadgeInvalidError,
    )
    expect(calls).toEqual(['reserveAttempt'])
  })

  test('a tentativa é reservada antes de conferir e só o acerto (ou o que não é código errado) a devolve', async () => {
    const device = {
      id: randomUUID(),
      institutionId: randomUUID(),
      institutionName: 'Escola',
      label: 'Tablet 07',
      location: null,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 86_400_000),
      lastEntryAt: null,
      lastClassName: null,
      revokedAt: null,
    }
    const order: string[] = []
    const badge = {
      badgeId: randomUUID(),
      profileId: randomUUID(),
      nickname: 'Theo C.',
      className: '5º B',
      institutionName: 'Escola',
    }
    const { service, calls } = stub({
      findDevice: async () => device,
      reserveAttempt: async (keyHash) => {
        order.push('reserveAttempt')
        return { keyHash, resetsAt: new Date() }
      },
      findBadge: async () => {
        order.push('findBadge')
        return badge
      },
    })
    const token = 'a'.repeat(43)
    expect((await service.previewBadge({ deviceToken: token, code: 'QM74P2' })).badge).toEqual({
      nickname: 'Theo C.',
      className: '5º B',
      institutionName: 'Escola',
    })
    expect(order).toEqual(['reserveAttempt', 'findBadge'])
    expect(calls).toEqual(['releaseAttempt'])
    // O bilhete já usado por outro adulto não é código errado: a tentativa volta.
    const used = stub({ checkTicket: async () => ({ outcome: 'used' }) })
    expect(
      await failure(
        used.service.checkTicket(adult(), { code: 'K7QM-4P2X', birthDate: '2016-03-14' }),
      ),
    ).toBeInstanceOf(SchoolTicketUsedError)
    expect(used.calls).toEqual(['reserveAttempt', 'releaseAttempt'])
    // O bilhete travado (5º nascimento errado) conta.
    const locked = stub({ checkTicket: async () => ({ outcome: 'locked' }) })
    expect(
      await failure(
        locked.service.checkTicket(adult(), { code: 'K7QM-4P2X', birthDate: '2016-03-14' }),
      ),
    ).toBeInstanceOf(SchoolTicketLockedError)
    expect(locked.calls).toEqual(['reserveAttempt'])
  })

  test('o tablet vencido aparece como "Precisa preparar de novo", não como pronto', async () => {
    const now = new Date('2026-12-04T12:00:00.000Z')
    const base = {
      institutionId: randomUUID(),
      institutionName: 'Escola',
      location: null,
      createdAt: new Date('2026-11-01T12:00:00.000Z'),
      lastEntryAt: new Date('2026-12-04T10:00:00.000Z'),
      lastClassName: '5º B',
      revokedAt: null,
    }
    const { service } = stub(
      {
        listDevices: async () => [
          { ...base, id: randomUUID(), label: 'Vencido', expiresAt: now },
          {
            ...base,
            id: randomUUID(),
            label: 'No prazo',
            expiresAt: new Date('2027-11-01T12:00:00.000Z'),
          },
        ],
      },
      { clock: () => now },
    )
    const { devices } = await service.listDevices(randomUUID())
    expect(devices.map((device) => [device.label, device.status, device.statusLabel])).toEqual([
      ['Vencido', 'vencido', 'Precisa preparar de novo'],
      ['No prazo', 'pronto', 'Pronto'],
    ])
  })

  test('o prazo da guarda vale só no ligar e segue o relógio do serviço', async () => {
    // O relógio do serviço fica no passado: o `Date.now()` da máquina não decide nada.
    const at = new Date('2020-01-01T12:00:00.000Z')
    const inputs: SchoolTicketRedeemInput[] = []
    const redeemTicket = async (input: SchoolTicketRedeemInput) => {
      inputs.push(input)
      if (input.authorizationCurrent && !input.authorizationCurrent())
        throw new Error('autorização vencida')
      return {
        outcome: 'redeemed' as const,
        mode: input.mode,
        profileId: input.targetProfileId ?? randomUUID(),
        institutionId: randomUUID(),
        registrationId: randomUUID(),
        replay: false,
      }
    }
    const { service } = stub(
      { redeemTicket },
      {
        clock: () => at,
        recent: true,
        authorize: async (request, now) => ({
          actor: request.actor,
          profileId: request.profileId,
          permission: request.permission,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(now.getTime() + 1500).toISOString(),
        }),
      },
    )
    const claims = adult({ app: 'familia' })
    const base = { code: 'K7QM-4P2X', birthDate: '2016-03-14' }
    await service.redeemTicket(claims, { ...base, mode: 'take_provisional' })
    expect(inputs[0]?.authorizationCurrent).toBeNull()
    const target = randomUUID()
    expect(
      await service.redeemTicket(claims, { ...base, mode: 'link_existing', profileId: target }),
    ).toEqual({ mode: 'link_existing', profileId: target, replay: false })
    expect(inputs[1]?.authorizationCurrent?.()).toBe(true)
  })

  test('revisão final: o provisório com trabalho da escola não é ligado ao perfil da família', async () => {
    const provisional = randomUUID()
    const inputs: SchoolTicketRedeemInput[] = []
    const asked: string[] = []
    let hasWork: boolean | Error = true
    // O repositório falso faz o que o SQL faz: pergunta o trabalho do provisório só no ligar.
    const redeemTicket = async (input: SchoolTicketRedeemInput) => {
      inputs.push(input)
      if (input.mode === 'link_existing') {
        if (!input.provisionalHasWork) return { outcome: 'link_unavailable' as const }
        if (await input.provisionalHasWork(provisional))
          return { outcome: 'provisional_has_work' as const }
      }
      return {
        outcome: 'redeemed' as const,
        mode: input.mode,
        profileId: input.targetProfileId ?? provisional,
        institutionId: randomUUID(),
        registrationId: randomUUID(),
        replay: false,
      }
    }
    const { service } = stub(
      { redeemTicket },
      {
        recent: true,
        authorize: async (request, now) => ({
          actor: request.actor,
          profileId: request.profileId,
          permission: request.permission,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(now.getTime() + 1500).toISOString(),
        }),
        provisionalWork: async (profileId) => {
          asked.push(profileId)
          if (hasWork instanceof Error) throw hasWork
          return hasWork
        },
      },
    )
    const claims = adult({ app: 'familia' })
    const base = { code: 'K7QM-4P2X', birthDate: '2016-03-14' }
    const target = randomUUID()
    const link = () =>
      service.redeemTicket(claims, { ...base, mode: 'link_existing', profileId: target })
    const refused = await failure(link())
    expect(refused).toBeInstanceOf(SchoolProvisionalHasWorkError)
    expect((refused as SchoolProvisionalHasWorkError).code).toBe('SCHOOL_PROVISIONAL_HAS_WORK')
    expect(asked).toEqual([provisional])
    // O Members fora do ar nunca vira "sem trabalho": recusa com a frase de tentar de novo.
    hasWork = new Error('members fora do ar')
    expect(await failure(link())).toBeInstanceOf(SchoolAccessUnavailableError)
    // Sem trabalho, ligar segue como antes.
    hasWork = false
    expect(await link()).toEqual({ mode: 'link_existing', profileId: target, replay: false })
    // Assumir o provisório não pergunta nada: o trabalho segue com ele.
    asked.length = 0
    expect(await service.redeemTicket(claims, { ...base, mode: 'take_provisional' })).toEqual({
      mode: 'take_provisional',
      profileId: provisional,
      replay: false,
    })
    expect(inputs.at(-1)?.provisionalHasWork).toBeNull()
    expect(asked).toEqual([])
  })

  test('lote M: com a junção ligada, o provisório com trabalho abre a junção com a prévia', async () => {
    const provisional = randomUUID()
    const ticketId = randomUUID()
    const redeemTicket = async (input: SchoolTicketRedeemInput) => {
      if (input.mode === 'link_existing' && input.provisionalHasWork)
        if (await input.provisionalHasWork(provisional))
          return { outcome: 'provisional_has_work' as const, ticketId }
      return { outcome: 'link_unavailable' as const }
    }
    const { service } = stub(
      { redeemTicket },
      {
        recent: true,
        authorize: async (request, now) => ({
          actor: request.actor,
          profileId: request.profileId,
          permission: request.permission,
          allowed: true,
          authorizationVersion: 1,
          validUntil: new Date(now.getTime() + 1500).toISOString(),
        }),
        provisionalWork: async () => true,
      },
    )
    const started: { ticketId: string; targetProfileId: string }[] = []
    const merge = { runId: randomUUID(), state: 'preview' } as never
    service.useProfileMerges({
      startFromTicket: async (_actor, input) => {
        started.push(input)
        return merge
      },
    })
    const claims = adult({ app: 'familia' })
    const target = randomUUID()
    const answer = await service.redeemTicket(claims, {
      code: 'K7QM-4P2X',
      birthDate: '2016-03-14',
      mode: 'link_existing',
      profileId: target,
    })
    expect(answer).toEqual({ mode: 'link_existing', profileId: target, replay: false, merge })
    expect(started).toEqual([{ ticketId, targetProfileId: target }])
    // Desligada, a recusa de antes.
    service.useProfileMerges(null)
    expect(
      await failure(
        service.redeemTicket(claims, {
          code: 'K7QM-4P2X',
          birthDate: '2016-03-14',
          mode: 'link_existing',
          profileId: target,
        }),
      ),
    ).toBeInstanceOf(SchoolProvisionalHasWorkError)
  })

  test('lote M: a conferência do bilhete diz que a junção existe só com ela ligada', async () => {
    const checkTicket = async () => ({
      outcome: 'ok' as const,
      fullName: 'Theo Almeida Costa',
      className: '5º ano B',
      institutionName: 'Escola Ipê Amarelo',
      expiresAt: new Date('2026-12-20T12:00:00.000Z'),
    })
    const { service } = stub({ checkTicket } as never)
    const claims = adult({ app: 'familia' })
    const off = await service.checkTicket(claims, { code: 'K7QM-4P2X', birthDate: '2016-03-14' })
    // Desligada, a resposta de antes, sem o campo. A resposta esperada é a do bilhete válido (não a
    // união com a do bilhete já resgatado, que não tem o campo da junção).
    const before = {
      status: 'ok' as const,
      student: {
        name: 'Theo Almeida Costa',
        className: '5º ano B',
        institutionName: 'Escola Ipê Amarelo',
      },
      expiresAt: '2026-12-20T12:00:00.000Z',
    }
    expect(off).toEqual(before)
    service.useProfileMerges({ startFromTicket: async () => ({}) as never })
    const on = await service.checkTicket(claims, { code: 'K7QM-4P2X', birthDate: '2016-03-14' })
    expect(on).toEqual({ ...before, profileMergeAvailable: true })
  })

  test('Multiplayer na escola: a sessão do crachá aberta devolve o tempo do tablet', async () => {
    const asked: unknown[] = []
    const endsAt = new Date('2026-12-23T16:00:00.000Z')
    const open = stub({
      schoolPlaySession: async (input: unknown) => {
        asked.push(input)
        return { endsAt }
      },
    } as never)
    const input = { institutionId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() }
    expect(await open.service.schoolPlaySession(input)).toEqual({
      open: true,
      endsAt: '2026-12-23T16:00:00.000Z',
    })
    expect(asked).toEqual([input])
    const closed = stub({ schoolPlaySession: async () => null } as never)
    expect(await closed.service.schoolPlaySession(input)).toEqual({ open: false })
    // Pedido fora da forma não chega ao banco.
    expect(
      await failure(closed.service.schoolPlaySession({ ...input, sessionId: 'x' })),
    ).toBeInstanceOf(ValidationError)
  })
})
