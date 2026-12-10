import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { TooManyRequestsError } from '@sistemazero/core/http'
import { normalizeSchoolTicketCode } from '@sistemazero/core/institutions'
import { SchoolLearningScopeSchema } from '@sistemazero/core/learning-identity'
import { parseKidsSessionClaim } from '@sistemazero/core/security'
import { eq, inArray, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import { decodeJwt } from 'jose'
import { ReadAccessIdentityService } from '../../src/application/internal/read-access-identity.service'
import { ReadSchoolLearningScopeService } from '../../src/application/internal/read-school-learning-scope.service'
import { CreateProfileService } from '../../src/application/profiles/create-profile.service'
import { ProfileAdmissionService } from '../../src/application/profiles/profile-admission.service'
import { SchoolAccessService } from '../../src/application/school-access/school-access.service'
import type { SchoolAccessRepository } from '../../src/domain/ports/school-access-repository.port'
import type { AccessTokenClaims } from '../../src/domain/ports/token-issuer.port'
import { ProfileLimitReachedError } from '../../src/domain/profile/profile.errors'
import {
  SchoolBadgeInvalidError,
  SchoolDeviceCodeInvalidError,
  SchoolDeviceRequiredError,
  SchoolLinkConflictError,
  SchoolProvisionalHasWorkError,
  SchoolSessionInvalidError,
  SchoolTicketInvalidError,
  SchoolTicketLockedError,
  SchoolTicketUsedError,
} from '../../src/domain/school-access/errors'
import { schoolAttemptKey, schoolSecretHash } from '../../src/domain/school-access/policy'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { DrizzleAccessIdentityRepository } from '../../src/infrastructure/persistence/drizzle/access-identity.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { readLearnerProfileLifecycleFacts } from '../../src/infrastructure/persistence/drizzle/learner-profile-lifecycle'
import { readLearnerStorageProvenance } from '../../src/infrastructure/persistence/drizzle/learner-storage-provenance'
import { DrizzleProfileRepository } from '../../src/infrastructure/persistence/drizzle/profile.repository'
import { DrizzleProfileAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/profile-admission.repository'
import {
  institutionAccessTickets,
  institutionBadges,
  institutionLearnerProfiles,
  institutionSchoolSessions,
  profileAdmissionAttempts,
  profileAdmissions,
  profileCreationIntents,
  profiles,
  studyAttempts,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolAccessRepository } from '../../src/infrastructure/persistence/drizzle/school-access.repository'
import { DrizzleSchoolLearningScopeRepository } from '../../src/infrastructure/persistence/drizzle/school-learning-scope.repository'
import { readSubjectFinancialFactsOn } from '../../src/infrastructure/persistence/drizzle/subject-financial-facts.reader'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { accessIdentityRoutes } from '../../src/interfaces/http/routes/access-identity.routes'
import { schoolAccessRoutes } from '../../src/interfaces/http/routes/school-access.routes'
import { schoolLearningScopeRoutes } from '../../src/interfaces/http/routes/school-learning-scope.routes'
import { silentLogger } from '../fakes/in-memory'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER } from '../helpers'

/**
 * E5 (Sistema Zero Escola) no PostgreSQL real: o perfil provisório sem conta (CHECK), a
 * idempotência pela matrícula, o bilhete de uso único com reemissão e trava, o resgate nos dois
 * modos (atômico e repetível), o tablet, o crachá e a sessão conferida a cada pedido. Banco próprio
 * de teste (`TEST_DATABASE_URL`, com "test" no nome); sem ele a suíte se pula.
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const INTERNAL_TOKEN = 'internal-token-for-school-tests'
const STAFF = '33333333-3333-4333-8333-333333333333'

const privateHttpApp = () =>
  new Elysia().onError({ as: 'global' }, ({ code, error, set }) => {
    const result = buildErrorResponse({ code, error, logger: silentLogger })
    set.status = result.status
    return result.body
  })

/** A falha de uma promessa (o `expect().rejects` do Bun trava com o postgres.js nesta suíte). */
const failure = (promise: PromiseLike<unknown>) =>
  Promise.resolve(promise).then(
    () => null,
    (error: unknown) => error,
  )

describe.skipIf(!databaseUrl)('Acesso da escola no PostgreSQL real (E5)', () => {
  let conn: DbConnection
  let repository: DrizzleSchoolAccessRepository
  let users: DrizzleUserRepository
  let adult: UserAggregate
  let otherAdult: UserAggregate
  let allowLink = true
  // Revisão final: o trabalho do provisório no Members (dublê: a leitura real é provada no Members).
  let provisionalHasWork = false
  let askedWork: string[] = []
  // Cada teste com as suas escolas: o banco é compartilhado entre os testes, sem truncar.
  let SCHOOL_A = randomUUID()
  let SCHOOL_B = randomUUID()
  const issuer = () =>
    createJoseTokenIssuer({
      signing: hs256Signing(),
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
      accessTtlSeconds: 900,
      validateKidsSession: (claims) =>
        claims.kids?.kind === 'school'
          ? repository.validateSession(claims.kids, claims.sub, new Date())
          : Promise.resolve(false),
    })
  const service = (options: { repository?: SchoolAccessRepository; clock?: () => Date } = {}) =>
    new SchoolAccessService({
      repository: options.repository ?? repository,
      clock: options.clock,
      tokens: issuer(),
      guardians: {
        resolveParentSession: async (userId, sessionId) => ({
          actor: { actorId: userId, sessionId },
          recentAuthentication: true,
        }),
      },
      guardianAuthority: {
        authorize: async (request) => ({
          actor: request.actor,
          profileId: request.profileId,
          permission: request.permission,
          allowed: allowLink,
          authorizationVersion: allowLink ? 1 : null,
          validUntil: new Date(Date.now() + 1500).toISOString(),
        }),
      },
      provisionalWork: {
        hasWork: async (profileId) => {
          askedWork.push(profileId)
          return provisionalHasWork
        },
      },
    })

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('TEST_DATABASE_URL é obrigatório para esta suíte')
    if (!new URL(databaseUrl).pathname.includes('test'))
      throw new Error('Use banco dedicado de teste')
    conn = createDbConnection(databaseUrl, { max: 8 })
    await conn.sql`set client_min_messages = warning`
    await migrate(conn.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    repository = new DrizzleSchoolAccessRepository(conn.db)
    users = new DrizzleUserRepository(conn.db)
  })
  afterAll(async () => {
    await conn?.close()
  })
  beforeEach(async () => {
    allowLink = true
    provisionalHasWork = false
    askedWork = []
    SCHOOL_A = randomUUID()
    SCHOOL_B = randomUUID()
    adult = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`familia-${randomUUID()}@example.com`),
      passwordHash: 'unused-test-hash',
      firstName: 'Mariana',
      lastName: 'Costa',
      role: 'customer',
    })
    otherAdult = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`outra-${randomUUID()}@example.com`),
      passwordHash: 'unused-test-hash',
      firstName: 'Outra',
      lastName: 'Pessoa',
      role: 'customer',
    })
    await users.create(adult)
    await users.create(otherAdult)
  })

  /** O repositório de verdade, contando quantas vezes cada conferência de código chegou ao banco. */
  function counting() {
    const checks = new Map<string, number>()
    const counted = new Proxy(repository, {
      get(target, property: string, receiver) {
        const value = Reflect.get(target, property, receiver)
        if (typeof value !== 'function') return value
        return (...args: unknown[]) => {
          checks.set(property, (checks.get(property) ?? 0) + 1)
          return value.apply(target, args)
        }
      },
    })
    return { repository: counted as SchoolAccessRepository, checks }
  }

  /** Quantas vezes cada desfecho apareceu entre pedidos ao mesmo tempo. */
  async function outcomes(promises: Promise<unknown>[]) {
    const settled = await Promise.allSettled(promises)
    const tally = new Map<string, number>()
    for (const result of settled) {
      const name =
        result.status === 'fulfilled' ? 'ok' : ((result.reason as Error)?.constructor?.name ?? '?')
      tally.set(name, (tally.get(name) ?? 0) + 1)
    }
    return Object.fromEntries(tally)
  }

  async function attemptCount(key: string) {
    const [row] = await conn.db
      .select({ count: studyAttempts.count })
      .from(studyAttempts)
      .where(eq(studyAttempts.keyHash, key))
    return row?.count ?? 0
  }

  function claimsOf(user: UserAggregate): AccessTokenClaims {
    return {
      sub: user.id,
      sid: randomUUID(),
      authTime: Math.floor(Date.now() / 1000),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      status: user.status,
      app: 'familia',
    }
  }

  // A escola aceita qualquer id que o Postgres aceita (a revisão do C3 usa um fora do RFC).
  async function learner(registrationId = randomUUID(), institutionId: string = SCHOOL_A) {
    const receipt = await service().ensureLearnerProfile({
      requestId: registrationId,
      institutionId,
      registrationId,
      fullName: 'Theo Almeida Costa',
      birthDate: '2016-03-14',
    })
    return { registrationId, institutionId, profileId: receipt.profileId }
  }

  async function ticket(registrationId: string, institutionId: string = SCHOOL_A) {
    const { tickets } = await service().issueTickets({
      institutionId,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: STAFF,
      items: [
        {
          registrationId,
          className: '5º ano B',
          fullName: 'Theo Almeida Costa',
          birthDate: '2016-03-14',
        },
      ],
    })
    const issued = tickets[0]
    if (issued?.outcome !== 'issued') throw new Error('Bilhete não saiu')
    return issued.code
  }

  async function badge(registrationId: string, institutionId: string = SCHOOL_A) {
    const { badges } = await service().issueBadges({
      institutionId,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: STAFF,
      validThrough: '2099-12-20',
      items: [{ registrationId, className: '5º ano B', fullName: 'Theo Almeida Costa' }],
    })
    const issued = badges[0]
    if (issued?.outcome !== 'issued') throw new Error('Crachá não saiu')
    return issued
  }

  async function tablet(institutionId: string = SCHOOL_A) {
    const { code } = await service().createDeviceCode({
      institutionId,
      institutionName: 'Escola Ipê Amarelo',
      createdBy: STAFF,
      label: 'Tablet 07',
      location: 'Sala de informática',
    })
    return (await service().registerDevice({ code, ip: '10.0.0.1' })).deviceToken
  }

  async function legacyChild(owner: UserAggregate) {
    const id = randomUUID()
    const now = new Date()
    await conn.db.insert(profiles).values({
      id,
      accountUserId: owner.id,
      name: 'Theo da família',
      publicNickname: 'Raio Azul',
      birthDate: '2016-03-14',
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    return id
  }

  test('o perfil sem conta só existe com a guarda provisória da escola (CHECK)', async () => {
    const now = new Date()
    const insert = (values: Partial<typeof profiles.$inferInsert>) =>
      Promise.resolve(
        conn.db.insert(profiles).values({
          id: randomUUID(),
          accountUserId: null,
          name: 'Sem conta',
          createdAt: now,
          updatedAt: now,
          ...values,
        }),
      )
    expect(await failure(insert({}))).toBeInstanceOf(Error)
    expect(
      await failure(insert({ custodyKind: 'recovery_pending', recoveryCaseId: randomUUID() })),
    ).toBeInstanceOf(Error)
    await insert({
      custodyKind: 'institutional_provisional',
      custodyInstitutionId: SCHOOL_A,
      custodyRegistrationId: randomUUID(),
    })
    // O leitor de perfil da família não enxerga o provisório.
    const created = await learner()
    expect(await new DrizzleProfileRepository(conn.db).findById(created.profileId)).toBeNull()
  })

  test('a matrícula é a chave: repetir devolve o mesmo perfil e a correção da secretaria segue', async () => {
    const registrationId = randomUUID()
    const input = {
      requestId: registrationId,
      institutionId: SCHOOL_A,
      registrationId,
      fullName: 'Theo  Almeida Costa',
      birthDate: '2016-03-14',
    }
    const [first, second] = await Promise.all([
      service().ensureLearnerProfile(input),
      service().ensureLearnerProfile(input),
    ])
    expect(first.profileId).toBe(second.profileId)
    expect([first.created, second.created].sort()).toEqual([false, true])
    expect(first.provisional).toBe(true)
    const [row] = await conn.db.select().from(profiles).where(eq(profiles.id, first.profileId))
    expect(row).toMatchObject({
      accountUserId: null,
      custodyKind: 'institutional_provisional',
      custodyInstitutionId: SCHOOL_A,
      custodyRegistrationId: registrationId,
      name: 'Theo Almeida Costa',
      admissionState: 'ready',
      publicProfileEnabled: false,
      voiceInputEnabled: false,
    })
    // A secretaria corrige o nascimento: o mesmo perfil provisório acompanha (versão da idade nova).
    const fixed = await service().ensureLearnerProfile({ ...input, birthDate: '2016-03-15' })
    expect(fixed).toEqual({ profileId: first.profileId, provisional: true, created: false })
    const [after] = await conn.db.select().from(profiles).where(eq(profiles.id, first.profileId))
    expect(after?.birthDate).toBe('2016-03-15')
    expect(after?.ageVersion).toBe((row?.ageVersion ?? 0) + 1)
    // O bilhete leva o cadastro de agora: a família digita o nascimento corrigido.
    const code = await ticket(registrationId)
    expect(
      (await service().checkTicket(claimsOf(adult), { code, birthDate: '2016-03-14' })).status,
    ).toBe('ok')
  })

  test('o bilhete guarda só o hash, reemitir troca o anterior e o banco segura um aberto por aluno', async () => {
    const student = await learner()
    const first = await ticket(student.registrationId)
    const second = await ticket(student.registrationId)
    expect(first).not.toBe(second)
    const rows = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.registrationId, student.registrationId))
    expect(rows.map((row) => [row.generation, row.state]).sort()).toEqual([
      [1, 'replaced'],
      [2, 'pending'],
    ])
    expect(JSON.stringify(rows)).not.toContain(normalizeSchoolTicketCode(first) ?? '#')
    const claims = claimsOf(adult)
    expect(
      await failure(service().checkTicket(claims, { code: first, birthDate: '2016-03-14' })),
    ).toBeInstanceOf(SchoolTicketInvalidError)
    expect(
      await service().checkTicket(claims, { code: second, birthDate: '2016-03-14' }),
    ).toMatchObject({
      status: 'ok',
      student: {
        name: 'Theo Almeida Costa',
        className: '5º ano B',
        institutionName: 'Escola Ipê Amarelo',
      },
    })
    const pending = rows.find((row) => row.state === 'pending')
    expect(
      await failure(
        Promise.resolve(
          conn.db.insert(institutionAccessTickets).values({
            ...(pending as typeof institutionAccessTickets.$inferInsert),
            id: randomUUID(),
            generation: 3,
            codeHash: schoolSecretHash('ticket', 'OUTROCOD'),
          }),
        ),
      ),
    ).toBeInstanceOf(Error)
  })

  test('nascimento errado conta no bilhete e na 5ª vez trava; a escola emite outro', async () => {
    const student = await learner()
    const code = await ticket(student.registrationId)
    const claims = claimsOf(adult)
    for (let i = 1; i <= 4; i++)
      expect(
        await failure(service().checkTicket(claims, { code, birthDate: '2016-03-15' })),
      ).toBeInstanceOf(SchoolTicketInvalidError)
    expect(
      await failure(
        service().redeemTicket(claims, { code, birthDate: '2016-03-15', mode: 'take_provisional' }),
      ),
    ).toBeInstanceOf(SchoolTicketLockedError)
    expect(
      await failure(
        service().redeemTicket(claims, { code, birthDate: '2016-03-14', mode: 'take_provisional' }),
      ),
    ).toBeInstanceOf(SchoolTicketLockedError)
    const [row] = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.registrationId, student.registrationId))
    expect(row?.failedAttempts).toBe(5)
    expect(row?.lockedAt).not.toBeNull()
    const fresh = await ticket(student.registrationId)
    expect(
      (await service().checkTicket(claimsOf(otherAdult), { code: fresh, birthDate: '2016-03-14' }))
        .status,
    ).toBe('ok')
  })

  test('o adulto que erra o bilhete 10 vezes em 10 minutos espera, mesmo com o código certo', async () => {
    const student = await learner()
    const code = await ticket(student.registrationId)
    const claims = claimsOf(adult)
    for (let i = 0; i < 10; i++)
      expect(
        await failure(
          service().checkTicket(claims, { code: 'ZZZZ-ZZZZ', birthDate: '2016-03-14' }),
        ),
      ).toBeInstanceOf(SchoolTicketInvalidError)
    expect(
      await failure(service().checkTicket(claims, { code, birthDate: '2016-03-14' })),
    ).toBeInstanceOf(TooManyRequestsError)
  })

  test('assumir o provisório: vira filho da conta com admissão, uso único e repetição igual', async () => {
    const student = await learner()
    const code = await ticket(student.registrationId)
    const claims = claimsOf(adult)
    const first = await service().redeemTicket(claims, {
      code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    expect(first).toEqual({ mode: 'take_provisional', profileId: student.profileId, replay: false })
    const replay = await service().redeemTicket(claims, {
      code,
      birthDate: '2016-03-14',
      mode: 'link_existing',
      profileId: randomUUID(),
    })
    expect(replay).toEqual({ mode: 'take_provisional', profileId: student.profileId, replay: true })
    expect(
      await failure(
        service().redeemTicket(claimsOf(otherAdult), {
          code,
          birthDate: '2016-03-14',
          mode: 'take_provisional',
        }),
      ),
    ).toBeInstanceOf(SchoolTicketUsedError)
    const [profile] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.profileId))
    expect(profile).toMatchObject({
      accountUserId: adult.id,
      custodyKind: null,
      custodyInstitutionId: null,
      custodyRegistrationId: null,
      admissionState: 'pending',
      status: 'active',
    })
    const [admission] = await conn.db
      .select()
      .from(profileAdmissions)
      .where(eq(profileAdmissions.profileId, student.profileId))
    expect(admission).toMatchObject({ accountUserId: adult.id, status: 'pending' })
    const [link] = await conn.db
      .select()
      .from(institutionLearnerProfiles)
      .where(eq(institutionLearnerProfiles.registrationId, student.registrationId))
    expect(link).toMatchObject({ profileId: student.profileId, linkMode: 'take_provisional' })
    // Depois do primeiro acesso, a escola não imprime outro bilhete do aluno.
    const again = await service().issueTickets({
      institutionId: SCHOOL_A,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: STAFF,
      items: [
        {
          registrationId: student.registrationId,
          className: '5º ano B',
          fullName: 'Outro Nome',
          birthDate: '2016-03-01',
        },
      ],
    })
    expect(again.tickets[0]?.outcome).toBe('redeemed')
    // Depois do resgate, o perfil é da família: o cadastro da escola não muda o nome dele.
    const [kept] = await conn.db.select().from(profiles).where(eq(profiles.id, student.profileId))
    expect(kept?.name).toBe('Theo Almeida Costa')
  })

  test('ligar o perfil da família: a matrícula passa, o provisório arquiva, o crachá segue e a sessão acaba', async () => {
    const student = await learner()
    const code = await ticket(student.registrationId)
    const issued = await badge(student.registrationId)
    const device = await tablet()
    const entered = await service().enter({ deviceToken: device, code: issued.code })
    const target = await legacyChild(adult)
    const result = await service().redeemTicket(claimsOf(adult), {
      code,
      birthDate: '2016-03-14',
      mode: 'link_existing',
      profileId: target,
    })
    expect(result).toEqual({ mode: 'link_existing', profileId: target, replay: false })
    const [provisional] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.profileId))
    expect(provisional?.status).toBe('archived')
    expect(provisional?.accountUserId).toBeNull()
    expect(
      (
        await service().resolve({
          institutionId: SCHOOL_A,
          registrationIds: [student.registrationId],
        })
      ).links,
    ).toEqual([
      {
        institutionId: SCHOOL_A,
        registrationId: student.registrationId,
        profileId: target,
        provisional: false,
      },
    ])
    const [moved] = await conn.db
      .select()
      .from(institutionBadges)
      .where(eq(institutionBadges.id, issued.badgeId))
    expect(moved?.profileId).toBe(target)
    // A sessão aberta do provisório acabou; o mesmo crachá entra agora com o perfil da família.
    const claim = decodeJwt(entered.tokens.accessToken)
    expect(await issuer().verifyAccessToken(entered.tokens.accessToken)).toBeNull()
    expect(claim.sub).toBe(student.profileId)
    const again = await service().enter({ deviceToken: device, code: issued.code })
    expect(again.profile).toEqual({ id: target, nickname: 'Raio Azul' })
    // O mesmo perfil não representa outro aluno da mesma escola.
    const sibling = await learner()
    const siblingCode = await ticket(sibling.registrationId)
    expect(
      await failure(
        service().redeemTicket(claimsOf(adult), {
          code: siblingCode,
          birthDate: '2016-03-14',
          mode: 'link_existing',
          profileId: target,
        }),
      ),
    ).toBeInstanceOf(SchoolLinkConflictError)
    // Sem autoridade sobre o perfil escolhido, nada muda.
    allowLink = false
    const stranger = await legacyChild(otherAdult)
    expect(
      await failure(
        service().redeemTicket(claimsOf(adult), {
          code: siblingCode,
          birthDate: '2016-03-14',
          mode: 'link_existing',
          profileId: stranger,
        }),
      ),
    ).toBeInstanceOf(Error)
    const [siblingTicket] = await conn.db
      .select({ state: institutionAccessTickets.state })
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.registrationId, sibling.registrationId))
    expect(siblingTicket?.state).toBe('pending')
  })

  test('revisão final: o provisório com trabalho da escola não é ligado; nada é arquivado e assumir segue', async () => {
    const student = await learner()
    const code = await ticket(student.registrationId)
    const issued = await badge(student.registrationId)
    const device = await tablet()
    const entered = await service().enter({ deviceToken: device, code: issued.code })
    const target = await legacyChild(adult)
    provisionalHasWork = true
    expect(
      await failure(
        service().redeemTicket(claimsOf(adult), {
          code,
          birthDate: '2016-03-14',
          mode: 'link_existing',
          profileId: target,
        }),
      ),
    ).toBeInstanceOf(SchoolProvisionalHasWorkError)
    expect(askedWork).toEqual([student.profileId])
    // Nada mudou: o provisório ativo, a matrícula nele, o crachá nele, o bilhete aberto e a sessão viva.
    const [provisional] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.profileId))
    expect([provisional?.status, provisional?.accountUserId]).toEqual(['active', null])
    expect(
      (
        await service().resolve({
          institutionId: SCHOOL_A,
          registrationIds: [student.registrationId],
        })
      ).links,
    ).toEqual([
      {
        institutionId: SCHOOL_A,
        registrationId: student.registrationId,
        profileId: student.profileId,
        provisional: true,
      },
    ])
    const [kept] = await conn.db
      .select({ profileId: institutionBadges.profileId })
      .from(institutionBadges)
      .where(eq(institutionBadges.id, issued.badgeId))
    expect(kept?.profileId).toBe(student.profileId)
    const [open] = await conn.db
      .select({ state: institutionAccessTickets.state })
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.registrationId, student.registrationId))
    expect(open?.state).toBe('pending')
    expect(await issuer().verifyAccessToken(entered.tokens.accessToken)).not.toBeNull()
    // A família usa o perfil da escola: o mesmo bilhete, o mesmo perfil, com o trabalho dele.
    askedWork = []
    expect(
      await service().redeemTicket(claimsOf(adult), {
        code,
        birthDate: '2016-03-14',
        mode: 'take_provisional',
      }),
    ).toEqual({ mode: 'take_provisional', profileId: student.profileId, replay: false })
    expect(askedWork).toEqual([])
    // Sem trabalho, ligar segue como antes (o provisório arquiva).
    provisionalHasWork = false
    const fresh = await learner()
    const freshCode = await ticket(fresh.registrationId)
    const freshTarget = await legacyChild(adult)
    expect(
      await service().redeemTicket(claimsOf(adult), {
        code: freshCode,
        birthDate: '2016-03-14',
        mode: 'link_existing',
        profileId: freshTarget,
      }),
    ).toEqual({ mode: 'link_existing', profileId: freshTarget, replay: false })
    expect(askedWork).toEqual([fresh.profileId])
    const [archived] = await conn.db
      .select({ status: profiles.status })
      .from(profiles)
      .where(eq(profiles.id, fresh.profileId))
    expect(archived?.status).toBe('archived')
  })

  test('dois resgates ao mesmo tempo: um vence, o outro vê o bilhete usado', async () => {
    const student = await learner()
    const code = await ticket(student.registrationId)
    const results = await Promise.allSettled([
      service().redeemTicket(claimsOf(adult), {
        code,
        birthDate: '2016-03-14',
        mode: 'take_provisional',
      }),
      service().redeemTicket(claimsOf(otherAdult), {
        code,
        birthDate: '2016-03-14',
        mode: 'take_provisional',
      }),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const failed = results.find((result) => result.status === 'rejected')
    expect((failed as PromiseRejectedResult).reason).toBeInstanceOf(SchoolTicketUsedError)
  })

  test('o tablet: código de uso único, crachá só da escola dele e sessão conferida a cada pedido', async () => {
    const student = await learner()
    const issued = await badge(student.registrationId)
    const { code } = await service().createDeviceCode({
      institutionId: SCHOOL_A,
      institutionName: 'Escola Ipê Amarelo',
      createdBy: STAFF,
      label: 'Tablet 07',
      location: null,
    })
    const registered = await service().registerDevice({ code, ip: '10.0.0.2' })
    expect(await failure(service().registerDevice({ code, ip: '10.0.0.2' }))).toBeInstanceOf(
      SchoolDeviceCodeInvalidError,
    )
    expect((await service().recognizeDevice(registered.deviceToken)).device).toEqual({
      label: 'Tablet 07',
      location: null,
      institutionName: 'Escola Ipê Amarelo',
    })
    expect(
      (await service().previewBadge({ deviceToken: registered.deviceToken, code: issued.code }))
        .badge,
    ).toEqual({ nickname: 'Theo C.', className: '5º ano B', institutionName: 'Escola Ipê Amarelo' })
    const entered = await service().enter({ deviceToken: registered.deviceToken, qr: issued.qr })
    const claims = await issuer().verifyAccessToken(entered.tokens.accessToken)
    expect(claims?.sub).toBe(student.profileId)
    expect(claims?.kids).toMatchObject({ kind: 'school', institutionId: SCHOOL_A })
    expect(claims?.pfl).toBeUndefined()
    expect(entered.tokens.expiresIn).toBeLessThanOrEqual(600)
    // O crachá da escola A não abre no tablet da escola B.
    const otherSchool = await tablet(SCHOOL_B)
    expect(
      await failure(service().enter({ deviceToken: otherSchool, code: issued.code })),
    ).toBeInstanceOf(SchoolBadgeInvalidError)
    // A claim com outro tablet não vale, nem a renovação com o token de outro tablet.
    const parsed = parseKidsSessionClaim(claims?.kids)
    if (parsed?.kind !== 'school') throw new Error('claim')
    expect(
      await repository.validateSession(
        { ...parsed, deviceId: randomUUID() },
        student.profileId,
        new Date(),
      ),
    ).toBe(false)
    if (!claims) throw new Error('claims')
    expect(await failure(service().renew(claims, otherSchool))).toBeInstanceOf(
      SchoolSessionInvalidError,
    )
    const renewed = await service().renew(claims, registered.deviceToken)
    expect(renewed.tokens.accessToken).toBeString()
    // Sair encerra a sessão: o token deixa de valer na hora.
    await service().exit(registered.deviceToken)
    expect(await issuer().verifyAccessToken(entered.tokens.accessToken)).toBeNull()
    expect(await issuer().verifyAccessToken(renewed.tokens.accessToken)).toBeNull()
  })

  test('parado 10 minutos, reimpresso, tablet desligado ou matrícula encerrada: a sessão acaba', async () => {
    const student = await learner()
    let issued = await badge(student.registrationId)
    const device = await tablet()
    const open = async () => {
      const entered = await service().enter({ deviceToken: device, code: issued.code })
      return entered.tokens.accessToken
    }
    let token = await open()
    await conn.db
      .update(institutionSchoolSessions)
      .set({ idleExpiresAt: sql`created_at + interval '1 second'` })
      .where(eq(institutionSchoolSessions.institutionId, SCHOOL_A))
    await Bun.sleep(1100)
    expect(await issuer().verifyAccessToken(token)).toBeNull()

    token = await open()
    const old = issued
    issued = await badge(student.registrationId)
    expect(await issuer().verifyAccessToken(token)).toBeNull()
    expect(await failure(service().enter({ deviceToken: device, code: old.code }))).toBeInstanceOf(
      SchoolBadgeInvalidError,
    )

    token = await open()
    const [row] = await service()
      .listDevices(SCHOOL_A)
      .then((list) => list.devices)
    expect(row).toMatchObject({ status: 'pronto', lastClassName: '5º ano B' })
    await service().revokeDevice({
      institutionId: SCHOOL_B,
      deviceId: row?.id ?? '',
      revokedBy: STAFF,
    })
    expect(await issuer().verifyAccessToken(token)).not.toBeNull()
    await service().revokeDevice({
      institutionId: SCHOOL_A,
      deviceId: row?.id ?? '',
      revokedBy: STAFF,
    })
    expect(await issuer().verifyAccessToken(token)).toBeNull()
    expect(await failure(service().recognizeDevice(device))).toBeInstanceOf(
      SchoolDeviceRequiredError,
    )
    expect((await service().listDevices(SCHOOL_A)).devices[0]?.status).toBe('desligado')

    const fresh = await tablet()
    const entered = await service().enter({ deviceToken: fresh, code: issued.code })
    await service().revokeLearner({
      institutionId: SCHOOL_A,
      registrationId: student.registrationId,
    })
    expect(await issuer().verifyAccessToken(entered.tokens.accessToken)).toBeNull()
    expect(
      await failure(service().enter({ deviceToken: fresh, code: issued.code })),
    ).toBeInstanceOf(SchoolBadgeInvalidError)
  })

  test('um aluno por tablet e um tablet por aluno', async () => {
    const ana = await learner()
    const bia = await learner()
    const anaBadge = await badge(ana.registrationId)
    const biaBadge = await badge(bia.registrationId)
    const first = await tablet()
    const second = await tablet()
    const anaFirst = await service().enter({ deviceToken: first, code: anaBadge.code })
    const biaFirst = await service().enter({ deviceToken: first, code: biaBadge.code })
    expect(await issuer().verifyAccessToken(anaFirst.tokens.accessToken)).toBeNull()
    const biaSecond = await service().enter({ deviceToken: second, code: biaBadge.code })
    expect(await issuer().verifyAccessToken(biaFirst.tokens.accessToken)).toBeNull()
    expect(await issuer().verifyAccessToken(biaSecond.tokens.accessToken)).not.toBeNull()
    const open = await conn.db
      .select()
      .from(institutionSchoolSessions)
      .where(
        sql`${institutionSchoolSessions.endedAt} is null and ${institutionSchoolSessions.institutionId} = ${SCHOOL_A}`,
      )
    expect(open).toHaveLength(1)
    expect(
      await failure(
        conn.db.insert(institutionSchoolSessions).values({
          ...(open[0] as typeof institutionSchoolSessions.$inferInsert),
          id: randomUUID(),
        }),
      ),
    ).toBeInstanceOf(Error)
  })

  test('10 crachás errados em 10 minutos travam o tablet, não a escola', async () => {
    const student = await learner()
    const issued = await badge(student.registrationId)
    const device = await tablet()
    const other = await tablet()
    for (let i = 0; i < 10; i++)
      expect(
        await failure(service().previewBadge({ deviceToken: device, code: 'ZZZ ZZZ' })),
      ).toBeInstanceOf(SchoolBadgeInvalidError)
    expect(
      await failure(service().enter({ deviceToken: device, code: issued.code })),
    ).toBeInstanceOf(TooManyRequestsError)
    expect((await service().enter({ deviceToken: other, code: issued.code })).profile.id).toBe(
      student.profileId,
    )
  })

  test('40 crachás errados ao mesmo tempo no mesmo tablet: no máximo 10 chegam a ser conferidos', async () => {
    const device = await tablet()
    const spy = counting()
    const tally = await outcomes(
      Array.from({ length: 40 }, (_, i) =>
        service({ repository: spy.repository }).previewBadge({
          deviceToken: device,
          code: `ZZZ${String(i).padStart(3, '0').replace(/[01]/g, 'Z')}`,
        }),
      ),
    )
    expect(spy.checks.get('findBadge') ?? 0).toBe(10)
    expect(tally).toEqual({ SchoolBadgeInvalidError: 10, TooManyRequestsError: 30 })
    // Também no "Sou eu": nada mais é conferido neste tablet na janela.
    const entering = counting()
    expect(
      await failure(
        service({ repository: entering.repository }).enter({ deviceToken: device, code: 'ZZZZZZ' }),
      ),
    ).toBeInstanceOf(TooManyRequestsError)
    expect(entering.checks.get('openSession') ?? 0).toBe(0)
  })

  test('40 bilhetes errados ao mesmo tempo do mesmo adulto: no máximo 10 conferidos', async () => {
    const student = await learner()
    await ticket(student.registrationId)
    const spy = counting()
    const claims = claimsOf(adult)
    const tally = await outcomes(
      Array.from({ length: 40 }, (_, i) =>
        i % 2 === 0
          ? service({ repository: spy.repository }).checkTicket(claims, {
              code: 'ZZZZ-ZZZZ',
              birthDate: '2016-03-14',
            })
          : service({ repository: spy.repository }).redeemTicket(claims, {
              code: 'ZZZZ-ZZZZ',
              birthDate: '2016-03-14',
              mode: 'take_provisional',
            }),
      ),
    )
    expect((spy.checks.get('checkTicket') ?? 0) + (spy.checks.get('redeemTicket') ?? 0)).toBe(10)
    expect(tally).toEqual({ SchoolTicketInvalidError: 10, TooManyRequestsError: 30 })
  })

  test('40 códigos de tablet errados ao mesmo tempo do mesmo IP: no máximo 10 conferidos', async () => {
    const spy = counting()
    const ip = `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`
    const tally = await outcomes(
      Array.from({ length: 40 }, () =>
        service({ repository: spy.repository }).registerDevice({ code: 'ZZZ-ZZZZ', ip }),
      ),
    )
    expect(spy.checks.get('registerDevice') ?? 0).toBe(10)
    expect(tally).toEqual({ SchoolDeviceCodeInvalidError: 10, TooManyRequestsError: 30 })
  })

  test('nascimentos errados ao mesmo tempo, de adultos diferentes: o bilhete trava na 5ª falha', async () => {
    const student = await learner()
    const code = await ticket(student.registrationId)
    const others: UserAggregate[] = []
    for (let i = 0; i < 12; i++) {
      const other = UserAggregate.register({
        id: randomUUID(),
        email: Email.create(`tentativa-${randomUUID()}@example.com`),
        passwordHash: 'unused-test-hash',
        firstName: 'Tentativa',
        lastName: String(i),
        role: 'customer',
      })
      await users.create(other)
      others.push(other)
    }
    const tally = await outcomes(
      others.map((other) =>
        service().checkTicket(claimsOf(other), { code, birthDate: '2016-03-15' }),
      ),
    )
    expect(tally).toEqual({ SchoolTicketInvalidError: 4, SchoolTicketLockedError: 8 })
    const [row] = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.registrationId, student.registrationId))
    expect(row?.failedAttempts).toBe(5)
    expect(row?.lockedAt).not.toBeNull()
  })

  test('só a falha gasta tentativa: o acerto devolve a vaga reservada', async () => {
    const student = await learner()
    const issued = await badge(student.registrationId)
    const device = await tablet()
    const deviceId = (await service().listDevices(SCHOOL_A)).devices[0]?.id ?? ''
    const key = schoolAttemptKey.badge(deviceId)
    for (let i = 0; i < 9; i++)
      expect(
        await failure(service().previewBadge({ deviceToken: device, code: 'ZZZ ZZZ' })),
      ).toBeInstanceOf(SchoolBadgeInvalidError)
    expect(await attemptCount(key)).toBe(9)
    await service().previewBadge({ deviceToken: device, code: issued.code })
    await service().enter({ deviceToken: device, code: issued.code })
    expect(await attemptCount(key)).toBe(9)
    // A 10ª falha ainda é conferida; a 11ª, não.
    expect(
      await failure(service().previewBadge({ deviceToken: device, code: 'ZZZ ZZZ' })),
    ).toBeInstanceOf(SchoolBadgeInvalidError)
    expect(
      await failure(service().enter({ deviceToken: device, code: issued.code })),
    ).toBeInstanceOf(TooManyRequestsError)
  })

  test('assumir o provisório não tem prazo de guarda: vale com o relógio do serviço atrasado', async () => {
    // O relógio do serviço um minuto atrás do relógio da máquina, em todos os passos.
    const late = service({ clock: () => new Date(Date.now() - 60_000) })
    const registrationId = randomUUID()
    const { profileId } = await late.ensureLearnerProfile({
      requestId: registrationId,
      institutionId: SCHOOL_A,
      registrationId,
      fullName: 'Theo Almeida Costa',
      birthDate: '2016-03-14',
    })
    const { tickets } = await late.issueTickets({
      institutionId: SCHOOL_A,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: STAFF,
      items: [
        {
          registrationId,
          className: '5º ano B',
          fullName: 'Theo Almeida Costa',
          birthDate: '2016-03-14',
        },
      ],
    })
    const issued = tickets[0]
    if (issued?.outcome !== 'issued') throw new Error('Bilhete não saiu')
    expect(
      await late.redeemTicket(claimsOf(adult), {
        code: issued.code,
        birthDate: '2016-03-14',
        mode: 'take_provisional',
      }),
    ).toEqual({ mode: 'take_provisional', profileId, replay: false })
  })

  /** A criação de perfil da família com o teto do plano dado (o Members falso). */
  function createProfile(maxProfiles: number) {
    return new CreateProfileService(
      new DrizzleProfileRepository(conn.db),
      { getAllowance: async () => ({ maxProfiles }) },
      () => randomUUID(),
      () => new Date(),
      { tryProfile: async () => {} },
    )
  }
  const createOwn = (maxProfiles: number, owner: UserAggregate) =>
    createProfile(maxProfiles).execute({
      requestId: randomUUID(),
      accountUserId: owner.id,
      name: 'Filha da família',
      birthDate: '2017-08-01',
    })

  test('a origem comercial permanece escolar depois do resgate e do fim da matrícula; a ligação não reclassifica filho antigo', async () => {
    const origin = new DrizzleAccessIdentityRepository(conn.db, {
      read: async (actor) => ({ state: 'denied', actor }),
    })
    const school = await learner()
    expect((await origin.commercialProfile(school.profileId, new Date())).model).toBe(
      'profile_allocation',
    )
    const code = await ticket(school.registrationId)
    await service().redeemTicket(claimsOf(adult), {
      code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    await service().revokeLearner({
      institutionId: SCHOOL_A,
      registrationId: school.registrationId,
    })
    expect((await origin.commercialProfile(school.profileId, new Date())).model).toBe(
      'profile_allocation',
    )
    const existing = await createOwn(10, otherAdult),
      second = await learner()
    await conn.db
      .update(profiles)
      .set({ admissionState: 'ready' })
      .where(eq(profiles.id, existing.id))
    await service().redeemTicket(claimsOf(otherAdult), {
      code: await ticket(second.registrationId),
      birthDate: '2016-03-14',
      mode: 'link_existing',
      profileId: existing.id,
    })
    expect((await origin.commercialProfile(existing.id, new Date())).model).toBe('legacy_account')
    expect((await origin.commercialProfile(second.profileId, new Date())).model).toBe(
      'unavailable_profile',
    )
    const app = privateHttpApp().use(
      accessIdentityRoutes({
        service: new ReadAccessIdentityService(origin, () => new Date()),
        internalToken: INTERNAL_TOKEN,
      }),
    )
    const read = (headers: Record<string, string>) =>
      app.handle(
        new Request('http://local/auth/internal/profile-commercial-origin', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify({
            purpose: 'profile_commercial_origin',
            profileId: school.profileId,
          }),
        }),
      )
    const response = await read({ 'x-internal-token': INTERNAL_TOKEN })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({
      profileId: school.profileId,
      model: 'profile_allocation',
    })
    expect((await read({})).status).toBe(401)
    expect(
      (await read({ 'x-internal-token': INTERNAL_TOKEN, 'x-auth-user-id': adult.id })).status,
    ).toBe(401)
  })

  test('prova escolar conserva a origem sem conta no resgate e recusa escola, aluno e sessão diferentes', async () => {
    const student = await learner(),
      issued = await badge(student.registrationId),
      deviceToken = await tablet()
    const reader = new DrizzleSchoolLearningScopeRepository(conn.db, () => new Date())
    const enter = async () => {
      const session = await service().enter({ deviceToken, code: issued.code })
      const claims = await issuer().verifyAccessToken(session.tokens.accessToken)
      const school = parseKidsSessionClaim(claims?.kids)
      if (school?.kind !== 'school') throw new Error('Sessão escolar de prova ausente.')
      return {
        purpose: 'school_learning_scope_v1' as const,
        profileId: student.profileId,
        institutionId: SCHOOL_A,
        sessionId: school.sessionId,
      }
    }
    const request = await enter(),
      before = await reader.read(request)
    if (before.state !== 'resolved') throw new Error('Identidade escolar não resolvida.')
    expect(before.identity).toEqual({
      kind: 'learner_profile',
      profileId: student.profileId,
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution',
        institutionId: SCHOOL_A,
        registrationId: student.registrationId,
      },
    })
    expect(before.principal).toEqual({ kind: 'learner_profile', profileId: student.profileId })
    for (const wrong of [
      { ...request, profileId: randomUUID() },
      { ...request, institutionId: SCHOOL_B },
      { ...request, sessionId: randomUUID() },
    ])
      expect((await reader.read(wrong)).state).toBe('denied')
    const app = privateHttpApp().use(
      schoolLearningScopeRoutes({
        service: new ReadSchoolLearningScopeService(reader, () => new Date()),
        internalToken: INTERNAL_TOKEN,
      }),
    )
    const readHttp = (headers: Record<string, string>) =>
      app.handle(
        new Request('http://local/auth/internal/school-learning-scope', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify(request),
        }),
      )
    const response = await readHttp({ 'x-internal-token': INTERNAL_TOKEN })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    const received = SchoolLearningScopeSchema.parse(await response.json())
    if (received.state !== 'resolved') throw new Error('Prova HTTP não resolvida.')
    expect(received.identity).toEqual(before.identity)
    expect((await readHttp({})).status).toBe(401)
    expect(
      (await readHttp({ 'x-internal-token': INTERNAL_TOKEN, 'x-auth-user-id': adult.id })).status,
    ).toBe(401)
    await service().redeemTicket(claimsOf(adult), {
      code: await ticket(student.registrationId),
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    const next = await enter(),
      after = await reader.read(next)
    if (after.state !== 'resolved')
      throw new Error('A escola perdeu a identidade depois do resgate.')
    expect(after.identity).toEqual(before.identity)
    expect(after.generationCreatedAt).toBe(before.generationCreatedAt)
    const retained = await readLearnerStorageProvenance(
      conn.db,
      student.profileId,
      adult.id,
      async () => {},
    )
    expect(retained.identity).toEqual(before.identity)
    expect(retained.authCreatedAtUTC6).toBe(before.generationCreatedAt)
    const [lifecycle] = await readLearnerProfileLifecycleFacts(conn.db, [student.profileId])
    expect(lifecycle?.profile).toMatchObject({
      creatorAccountSnapshotId: null,
      createdAt: before.generationCreatedAt,
      provenance: {
        kind: 'institution',
        institutionId: SCHOOL_A,
        registrationId: student.registrationId,
      },
    })
    const [claimed] = await conn.db
      .select({ owner: profiles.accountUserId })
      .from(profiles)
      .where(eq(profiles.id, student.profileId))
    // This fixture claims through the legacy account flow, without fabricating a family row.
    expect(claimed?.owner).toBe(adult.id)
    const target = { identity: retained.identity, generationCreatedAt: retained.authCreatedAtUTC6 }
    const financial = await conn.db.transaction((tx) =>
      readSubjectFinancialFactsOn(tx, target, async () => {}),
    )
    expect(financial.state).toBe('observed')
    if (financial.state !== 'observed') throw new Error('Expected original school facts')
    expect(financial.financialOrigin).toEqual({
      state: 'unqualified',
      reason: 'financial_source_unproven',
    })
    if (retained.identity.creatorAccountSnapshotId !== null)
      throw new Error('Expected institutional origin')
    const forged = {
      ...target,
      identity: {
        ...retained.identity,
        provenance: { ...retained.identity.provenance, registrationId: randomUUID() },
      },
    }
    expect(
      await conn.db.transaction((tx) => readSubjectFinancialFactsOn(tx, forged, async () => {})),
    ).toEqual({ state: 'not_current', reason: 'origin_changed' })
    await service().revokeLearner({
      institutionId: SCHOOL_A,
      registrationId: student.registrationId,
    })
    expect((await reader.read(next)).state).toBe('denied')
  })

  test('revisão final: o crachá de outra escola para um perfil que veio da escola A é recusado', async () => {
    const reader = new DrizzleSchoolLearningScopeRepository(conn.db, () => new Date())
    const enterAt = async (
      institutionId: string,
      registrationId: string,
      profileId: string,
    ): Promise<{
      purpose: 'school_learning_scope_v1'
      profileId: string
      institutionId: string
      sessionId: string
    }> => {
      const issued = await badge(registrationId, institutionId)
      const session = await service().enter({
        deviceToken: await tablet(institutionId),
        code: issued.code,
      })
      const claims = await issuer().verifyAccessToken(session.tokens.accessToken)
      const school = parseKidsSessionClaim(claims?.kids)
      if (school?.kind !== 'school') throw new Error('Sessão escolar de prova ausente.')
      expect(claims?.sub).toBe(profileId)
      return {
        purpose: 'school_learning_scope_v1',
        profileId,
        institutionId,
        sessionId: school.sessionId,
      }
    }
    // O aluno nasce na escola A; a família assume o perfil.
    const fromA = await learner()
    await service().redeemTicket(claimsOf(adult), {
      code: await ticket(fromA.registrationId),
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    await conn.db
      .update(profiles)
      .set({ admissionState: 'ready' })
      .where(eq(profiles.id, fromA.profileId))
    // Na escola B, a família liga esse mesmo perfil pelo bilhete de B.
    const atB = await learner(randomUUID(), SCHOOL_B)
    expect(
      await service().redeemTicket(claimsOf(adult), {
        code: await ticket(atB.registrationId, SCHOOL_B),
        birthDate: '2016-03-14',
        mode: 'link_existing',
        profileId: fromA.profileId,
      }),
    ).toEqual({ mode: 'link_existing', profileId: fromA.profileId, replay: false })
    // Na escola A, a origem segue a de A.
    const inA = await reader.read(await enterAt(SCHOOL_A, fromA.registrationId, fromA.profileId))
    expect(inA.state).toBe('resolved')
    // Na escola B, o crachá abre a sessão, mas a origem escolar do perfil é A: a fonte recusa.
    const inB = await reader.read(await enterAt(SCHOOL_B, atB.registrationId, fromA.profileId))
    expect(inB.state).toBe('denied')
  })

  test('C3: a admissão do perfil assumido leva a origem da matrícula; o filho criado pela conta não', async () => {
    const student = await learner()
    await service().redeemTicket(claimsOf(adult), {
      code: await ticket(student.registrationId),
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    const admissions = new DrizzleProfileAdmissionRepository(conn.db)
    const now = new Date()
    const job = await admissions.claimProfile(
      student.profileId,
      adult.id,
      now,
      new Date(now.getTime() + 30_000),
    )
    const retained = await readLearnerStorageProvenance(
      conn.db,
      student.profileId,
      adult.id,
      async () => {},
    )
    expect(job).toMatchObject({
      profileId: student.profileId,
      accountUserId: adult.id,
      institution: {
        institutionId: SCHOOL_A,
        registrationId: student.registrationId,
        authCreatedAtUTC6: retained.authCreatedAtUTC6,
      },
    })
    if (!job) throw new Error('A admissão do perfil assumido não foi reclamada.')
    // Pronto só depois do recibo; o worker é quem chama o `complete` com ele.
    const [pending] = await conn.db
      .select({ admissionState: profiles.admissionState })
      .from(profiles)
      .where(eq(profiles.id, student.profileId))
    expect(pending?.admissionState).toBe('pending')
    expect(await admissions.complete(job, new Date())).toBe('ready')
    const own = await createOwn(10, otherAdult)
    const ownJob = await admissions.claimProfile(
      own.id,
      otherAdult.id,
      new Date(),
      new Date(Date.now() + 30_000),
    )
    expect(ownJob).toMatchObject({ profileId: own.id, accountUserId: otherAdult.id })
    expect(ownJob && 'institution' in ownJob).toBe(false)
  })

  test('revisão do C3: um job com a origem torta não para a fila; só ele espera, com o motivo', async () => {
    // Três perfis assumidos da escola. Cada job ganha um `nextAttemptAt` próprio no ano 2000, longe
    // dos jobs dos outros testes deste banco, e o relógio do worker anda nessa janela.
    const at = (seconds: number) => new Date(Date.UTC(2000, 0, 1, 0, 0, seconds))
    // Um id da escola válido no Postgres, fora da versão/variante do RFC (o `z.uuid()` recusava).
    const base = randomUUID()
    const looseInstitution = `${base.slice(0, 14)}0${base.slice(15, 19)}0${base.slice(20)}`
    const taken = []
    for (let index = 0; index < 3; index++) {
      const institutionId = index === 1 ? looseInstitution : SCHOOL_A
      const student = await learner(randomUUID(), institutionId)
      await service().redeemTicket(claimsOf(adult), {
        code: await ticket(student.registrationId, institutionId),
        birthDate: '2016-03-14',
        mode: 'take_provisional',
      })
      await conn.db
        .update(profileAdmissions)
        .set({ nextAttemptAt: at(index) })
        .where(eq(profileAdmissions.profileId, student.profileId))
      taken.push(student)
    }
    const [unreadable, nonRfc, plain] = taken as [
      (typeof taken)[number],
      (typeof taken)[number],
      (typeof taken)[number],
    ]
    // O nascimento fora do formato do contrato (ano de cinco dígitos): a origem não abre.
    await conn.db.execute(
      sql`update ${profiles} set created_at='10000-01-01 00:00:00+00' where ${profiles.id}=${unreadable.profileId}::uuid`,
    )
    const calls: { profileId: string; institutionId?: string }[] = []
    const worker = new ProfileAdmissionService(
      new DrizzleProfileAdmissionRepository(conn.db),
      {
        async initialize(owner) {
          calls.push({
            profileId: owner.profileId,
            ...(owner.institution ? { institutionId: owner.institution.institutionId } : {}),
          })
          return 'admitted'
        },
      },
      () => at(10),
      silentLogger,
    )
    // Outros jobs antigos do mesmo banco podem entrar no ciclo; a prova olha só os três daqui.
    const mine = new Set(taken.map((student) => student.profileId))
    expect(await worker.runCycle()).toBeGreaterThanOrEqual(3)
    expect(calls.filter((call) => mine.has(call.profileId))).toEqual([
      { profileId: nonRfc.profileId, institutionId: looseInstitution },
      { profileId: plain.profileId, institutionId: SCHOOL_A },
    ])
    const rows = await conn.db
      .select({
        profileId: profileAdmissions.profileId,
        status: profileAdmissions.status,
        nextAttemptAt: profileAdmissions.nextAttemptAt,
        lastErrorCode: profileAdmissions.lastErrorCode,
        leaseId: profileAdmissions.leaseId,
        attempts: profileAdmissions.attempts,
      })
      .from(profileAdmissions)
      .where(
        inArray(profileAdmissions.profileId, [
          unreadable.profileId,
          nonRfc.profileId,
          plain.profileId,
        ]),
      )
    const byProfile = new Map(rows.map((row) => [row.profileId, row]))
    expect(byProfile.get(unreadable.profileId)).toEqual({
      profileId: unreadable.profileId,
      status: 'pending',
      nextAttemptAt: at(11),
      lastErrorCode: 'ORIGIN_UNAVAILABLE',
      leaseId: null,
      attempts: 1,
    })
    expect(byProfile.get(nonRfc.profileId)?.status).toBe('completed')
    expect(byProfile.get(plain.profileId)?.status).toBe('completed')
    const states = await conn.db
      .select({ id: profiles.id, admissionState: profiles.admissionState })
      .from(profiles)
      .where(inArray(profiles.id, [unreadable.profileId, nonRfc.profileId, plain.profileId]))
    expect(new Map(states.map((row) => [row.id, row.admissionState]))).toEqual(
      new Map([
        [unreadable.profileId, 'pending'],
        [nonRfc.profileId, 'ready'],
        [plain.profileId, 'ready'],
      ]),
    )
  })

  test('família só com a escola (teto 0) assume o provisório; depois ele conta no teto do plano', async () => {
    // Sem compra do Kids o teto é 0: criar perfil próprio é recusado...
    expect(await failure(createOwn(0, adult))).toBeInstanceOf(ProfileLimitReachedError)
    // ...e assumir o provisório não consulta o teto (a escola paga a vaga).
    const student = await learner()
    const code = await ticket(student.registrationId)
    expect(
      await service().redeemTicket(claimsOf(adult), {
        code,
        birthDate: '2016-03-14',
        mode: 'take_provisional',
      }),
    ).toEqual({ mode: 'take_provisional', profileId: student.profileId, replay: false })
    // A admissão de agora só prepara a Jornada (`profile_admissions`): nenhuma reserva de vaga da
    // família (intenção e tentativa da admissão por fonte) é aberta para o perfil da escola.
    expect(
      await conn.db
        .select()
        .from(profileCreationIntents)
        .where(eq(profileCreationIntents.profileId, student.profileId)),
    ).toEqual([])
    expect(
      await conn.db
        .select()
        .from(profileAdmissionAttempts)
        .where(eq(profileAdmissionAttempts.profileId, student.profileId)),
    ).toEqual([])
    // Assumido, ele é um filho da conta e conta no teto como os outros, com a matrícula em curso:
    // no plano de 1 perfil a vaga já está ocupada; no de 2, cabe mais um e só.
    expect(await failure(createOwn(1, adult))).toBeInstanceOf(ProfileLimitReachedError)
    const own = await createOwn(2, adult)
    expect(own.id).not.toBe(student.profileId)
    expect(await failure(createOwn(2, adult))).toBeInstanceOf(ProfileLimitReachedError)
    // Encerrada a matrícula, segue contando (e segue da família, sem arquivar).
    await service().revokeLearner({
      institutionId: SCHOOL_A,
      registrationId: student.registrationId,
    })
    expect(await failure(createOwn(2, adult))).toBeInstanceOf(ProfileLimitReachedError)
    const [kept] = await conn.db.select().from(profiles).where(eq(profiles.id, student.profileId))
    expect(kept).toMatchObject({ accountUserId: adult.id, status: 'active' })
  })

  test('o perfil da família ligado à escola segue contando no teto do plano', async () => {
    const own = await createOwn(1, otherAdult)
    const student = await learner()
    const code = await ticket(student.registrationId)
    await conn.db.update(profiles).set({ admissionState: 'ready' }).where(eq(profiles.id, own.id))
    await service().redeemTicket(claimsOf(otherAdult), {
      code,
      birthDate: '2016-03-14',
      mode: 'link_existing',
      profileId: own.id,
    })
    expect(await failure(createOwn(1, otherAdult))).toBeInstanceOf(ProfileLimitReachedError)
  })

  test('fim da matrícula: o provisório sem família é arquivado e ativar de novo o devolve, sem duplicar', async () => {
    const student = await learner()
    await ticket(student.registrationId)
    await badge(student.registrationId)
    await service().revokeLearner({
      institutionId: SCHOOL_A,
      registrationId: student.registrationId,
    })
    const [archived] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.profileId))
    expect(archived?.status).toBe('archived')
    const [ended] = await conn.db
      .select()
      .from(institutionLearnerProfiles)
      .where(eq(institutionLearnerProfiles.registrationId, student.registrationId))
    expect(ended?.endedAt).not.toBeNull()
    // Ativar de novo a mesma matrícula: o mesmo perfil volta a valer.
    const again = await service().ensureLearnerProfile({
      requestId: student.registrationId,
      institutionId: SCHOOL_A,
      registrationId: student.registrationId,
      fullName: 'Theo Almeida Costa',
      birthDate: '2016-03-14',
    })
    expect(again).toEqual({ profileId: student.profileId, provisional: true, created: false })
    const [restored] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.profileId))
    expect(restored?.status).toBe('active')
    const [open] = await conn.db
      .select()
      .from(institutionLearnerProfiles)
      .where(eq(institutionLearnerProfiles.registrationId, student.registrationId))
    expect(open?.endedAt).toBeNull()
    expect(
      await conn.db
        .select()
        .from(profiles)
        .where(eq(profiles.custodyRegistrationId, student.registrationId)),
    ).toHaveLength(1)
    // O crachá novo entra de novo no tablet.
    const issued = await badge(student.registrationId)
    const device = await tablet()
    expect((await service().enter({ deviceToken: device, code: issued.code })).profile.id).toBe(
      student.profileId,
    )
  })

  test('90 dias depois do fim, a purga tira o nome e o nascimento do provisório sem conta', async () => {
    const now = new Date()
    const cutoff = new Date(now.getTime() - 90 * 86_400_000)
    const old = new Date(cutoff.getTime() - 86_400_000)
    // A: nunca resgatado. B: a família ligou o perfil dela (o provisório ficou arquivado).
    // C: a família assumiu o provisório (é dela). D: acabou há pouco.
    const a = await learner()
    await ticket(a.registrationId)
    const aBadge = await badge(a.registrationId)
    const device = await tablet()
    await service().enter({ deviceToken: device, code: aBadge.code })
    const b = await learner()
    const bCode = await ticket(b.registrationId)
    const family = await legacyChild(adult)
    await service().redeemTicket(claimsOf(adult), {
      code: bCode,
      birthDate: '2016-03-14',
      mode: 'link_existing',
      profileId: family,
    })
    const c = await learner()
    const cCode = await ticket(c.registrationId)
    await service().redeemTicket(claimsOf(otherAdult), {
      code: cCode,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    const d = await learner()
    for (const student of [a, b, c, d])
      await service().revokeLearner({
        institutionId: SCHOOL_A,
        registrationId: student.registrationId,
      })
    // O fim de A, B e C foi há mais de 90 dias (a linha nasceu antes, para o CHECK das datas).
    await conn.db
      .update(institutionLearnerProfiles)
      .set({ endedAt: old, createdAt: new Date(old.getTime() - 1000) })
      .where(
        inArray(institutionLearnerProfiles.registrationId, [
          a.registrationId,
          b.registrationId,
          c.registrationId,
        ]),
      )
    const result = await repository.deleteExpired(new Date(0), cutoff, now)
    expect(result.learners).toBeGreaterThanOrEqual(2)
    const read = async (id: string) =>
      (await conn.db.select().from(profiles).where(eq(profiles.id, id)))[0]
    for (const id of [a.profileId, b.profileId])
      expect(await read(id)).toMatchObject({
        name: 'Aluno da escola',
        birthDate: null,
        status: 'archived',
        accountUserId: null,
      })
    // O perfil que a família assumiu, o perfil dela que foi ligado e o fim recente ficam.
    expect(await read(c.profileId)).toMatchObject({
      name: 'Theo Almeida Costa',
      accountUserId: otherAdult.id,
    })
    expect((await read(family))?.name).toBe('Theo da família')
    expect(await read(d.profileId)).toMatchObject({
      name: 'Theo Almeida Costa',
      birthDate: '2016-03-14',
    })
    // Os bilhetes, os crachás e as sessões de A e B saíram; o vínculo e o id do perfil ficam.
    for (const registrationId of [a.registrationId, b.registrationId]) {
      expect(
        await conn.db
          .select()
          .from(institutionAccessTickets)
          .where(eq(institutionAccessTickets.registrationId, registrationId)),
      ).toEqual([])
      expect(
        await conn.db
          .select()
          .from(institutionBadges)
          .where(eq(institutionBadges.registrationId, registrationId)),
      ).toEqual([])
    }
    expect(
      await conn.db
        .select()
        .from(institutionSchoolSessions)
        .where(eq(institutionSchoolSessions.profileId, a.profileId)),
    ).toEqual([])
    expect(
      (await service().resolve({ institutionId: SCHOOL_A, registrationIds: [a.registrationId] }))
        .links,
    ).toEqual([
      {
        institutionId: SCHOOL_A,
        registrationId: a.registrationId,
        profileId: a.profileId,
        provisional: true,
      },
    ])
    // Repetir a purga não faz nada; o aluno A que volta à escola recebe o mesmo perfil com o
    // cadastro de agora.
    expect((await repository.deleteExpired(new Date(0), cutoff, now)).learners).toBe(0)
    await service().ensureLearnerProfile({
      requestId: a.registrationId,
      institutionId: SCHOOL_A,
      registrationId: a.registrationId,
      fullName: 'Theo Almeida Costa',
      birthDate: '2016-03-14',
    })
    expect(await read(a.profileId)).toMatchObject({
      name: 'Theo Almeida Costa',
      birthDate: '2016-03-14',
      status: 'active',
    })
  })

  test('na borda HTTP: interna só do consumidor institutions, renovar sem Bearer é sessão inválida', async () => {
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger: silentLogger })
        set.status = response.status
        return response.body
      })
      .use(
        schoolAccessRoutes({
          service: service(),
          tokenIssuer: issuer(),
          internalToken: INTERNAL_TOKEN,
          trustProxy: false,
          trustedProxyHops: 1,
        }),
      )
      .compile()
    const registrationId = randomUUID()
    const body = JSON.stringify({
      requestId: registrationId,
      institutionId: SCHOOL_A,
      registrationId,
      fullName: 'Bruno Tavares',
      birthDate: '2016-05-10',
    })
    const post = (route: string, headers: Record<string, string>, payload = body) =>
      app.handle(
        new Request(`http://localhost${route}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body: payload,
        }),
      )
    expect((await post('/auth/internal/school/profiles', {})).status).toBe(401)
    expect(
      (await post('/auth/internal/school/profiles', { 'x-internal-token': INTERNAL_TOKEN })).status,
    ).toBe(403)
    expect(
      (
        await post('/auth/internal/school/profiles', {
          'x-internal-token': INTERNAL_TOKEN,
          'x-consumer-id': 'members',
        })
      ).status,
    ).toBe(403)
    expect(
      (
        await post('/auth/internal/school/profiles', {
          'x-internal-token': INTERNAL_TOKEN,
          'x-consumer-id': 'institutions',
          'x-auth-user-id': adult.id,
        })
      ).status,
    ).toBe(401)
    const created = await post('/auth/internal/school/profiles', {
      'x-internal-token': INTERNAL_TOKEN,
      'x-consumer-id': 'institutions',
    })
    expect(created.status).toBe(201)
    expect(created.headers.get('cache-control')).toBe('private, no-store')
    const repeated = await post('/auth/internal/school/profiles', {
      'x-internal-token': INTERNAL_TOKEN,
      'x-consumer-id': 'institutions',
    })
    expect(repeated.status).toBe(200)
    const device = await tablet()
    const renew = await post(
      '/auth/school/session/renew',
      {},
      JSON.stringify({ deviceToken: device }),
    )
    expect(renew.status).toBe(401)
    expect(((await renew.json()) as { error: { code: string } }).error.code).toBe(
      'SCHOOL_SESSION_INVALID',
    )
    const noDevice = await post(
      '/auth/school/device',
      {},
      JSON.stringify({ deviceToken: 'x'.repeat(43) }),
    )
    expect(noDevice.status).toBe(401)
    // A sessão regular do Escola não resgata bilhete; a do Família sim.
    const school = { ...claimsOf(adult), app: 'escola' as const }
    const refused = await failure(
      service().checkTicket(school, { code: 'AAAA-AAAA', birthDate: '2016-03-14' }),
    )
    expect((refused as Error).message).toContain('Família')
  })
})
