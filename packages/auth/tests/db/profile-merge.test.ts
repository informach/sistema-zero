import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import {
  LearnerRemovalConfirmationRecordSchema,
  learnerRemovalPeerReceiptHash,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  type ConfirmProfileMergeStaffCase,
  PROFILE_MERGE_PEERS,
  type PrepareProfileMergeStaffCase,
  profileMergeChoicesHash,
} from '@sistemazero/core/profile-merge'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { ProfileMergeService } from '../../src/application/profile-merge/profile-merge.service'
import { SchoolAccessService } from '../../src/application/school-access/school-access.service'
import {
  AccountRemovalRequiredError,
  FamilyAuthorityUnavailableError,
} from '../../src/domain/family/family.errors'
import type { AccessTokenClaims } from '../../src/domain/ports/token-issuer.port'
import {
  ProfileMergeBirthDateMismatchError,
  ProfileMergeConflictError,
  ProfileMergeConsentMismatchError,
  ProfileMergeNotAllowedError,
  ProfileMergeNotFoundError,
} from '../../src/domain/profile-merge/errors'
import { ParentReauthenticationRequiredError } from '../../src/domain/study-access/errors'
import { isRecentParentAuth } from '../../src/domain/study-access/policy'
import type { UserAggregate } from '../../src/domain/user/user.aggregate'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import {
  readGuardianAuthorities,
  readGuardianAuthority,
} from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleGuardianAuthorizationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleLearnerRemovalRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal.repository'
import { readCurrentParentSession } from '../../src/infrastructure/persistence/drizzle/parent-session-state'
import {
  DrizzleProfileMergeRepository,
  type ProfileMergeLease,
} from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'
import {
  familyAccounts,
  guardianAuthorities,
  institutionAccessTickets,
  institutionBadges,
  institutionLearnerProfiles,
  learnerRemovalOperations,
  profileGuardians,
  profileMergeRuns,
  profileMergeStaffCases,
  profiles,
  refreshTokenFamilies,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolAccessRepository } from '../../src/infrastructure/persistence/drizzle/school-access.repository'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { createJoseTokenIssuer } from '../../src/infrastructure/security/jose-token-issuer'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER } from '../helpers'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'
import { schoolProvisionalWorkFixture } from '../support/school-provisional-work-fixture'

/**
 * Lote M do Sistema Zero Escola no PostgreSQL real: a junção do perfil da escola no da família,
 * lado Auth. As três coortes começam só com o vínculo certo, uma junção viva por perfil, o propósito
 * dos pares, a cerca e o vínculo com a volta. Banco próprio de teste (`TEST_DATABASE_URL`, com
 * "test" no nome); sem ele a suíte se pula. Login, guarda e consentimento usam os serviços e o
 * banco reais. Só a admissão do trabalhador é antecipada após a concordância completa.
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const STAFF = '33333333-3333-4333-8333-333333333333'

const failure = (promise: PromiseLike<unknown>) =>
  Promise.resolve(promise).then(
    () => null,
    (error: unknown) => error,
  )

/** O código do Postgres do erro, também embrulhado em `cause` pelo Drizzle. */
function pgCode(error: unknown): string | null {
  let current: unknown = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    const code = (current as { code?: unknown }).code
    if (typeof code === 'string') return code
    current = (current as { cause?: unknown }).cause
  }
  return null
}

describe.skipIf(!databaseUrl)('Junção do perfil da escola no PostgreSQL real (lote M)', () => {
  let conn: DbConnection
  let schoolRepository: DrizzleSchoolAccessRepository
  let merges: DrizzleProfileMergeRepository
  let users: DrizzleUserRepository
  let adult: UserAggregate
  let adultSessionId: string
  let fixture: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
  let homeFamilyId: string | null = null
  let SCHOOL = randomUUID()
  let later: Date

  const school = () =>
    new SchoolAccessService({
      repository: schoolRepository,
      tokens: createJoseTokenIssuer({
        signing: hs256Signing(),
        issuer: TEST_ISSUER,
        audience: TEST_AUDIENCE,
        accessTtlSeconds: 900,
      }),
      guardians: {
        resolveParentSession: async (userId, sessionId) => {
          const now = new Date(),
            session = await readCurrentParentSession(conn.db, userId, sessionId, now)
          if (!session) throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
          return {
            actor: session.actor,
            recentAuthentication: isRecentParentAuth(session.authenticatedAt, now),
          }
        },
      },
      guardianAuthority: new DrizzleGuardianAuthorizationRepository(conn.db),
      provisionalWork: schoolProvisionalWorkFixture(async () => false),
    })

  const actor = () => ({ actorId: adult.id, sessionId: adultSessionId })
  const staffActor = async () => {
    const staff = await fixture.session('superadmin')
    return { actorId: staff.userId, sessionId: staff.sessionId }
  }
  const prepareRevert = (runId: string): PrepareProfileMergeStaffCase => ({
    requestId: randomUUID(),
    reason: 'recovery',
    note: `Recuperação conferida da junção ${runId}.`,
  })
  const confirmRevert = (review: {
    caseId: string
    nonce: string
    inspectionHash: string
  }): ConfirmProfileMergeStaffCase => ({
    caseId: review.caseId,
    nonce: review.nonce,
    inspectionHash: review.inspectionHash,
    acknowledged: true,
  })
  const claimsOf = (): AccessTokenClaims => ({
    sub: adult.id,
    sid: adultSessionId,
    authTime: Math.floor(Date.now() / 1000),
    email: adult.email,
    firstName: adult.firstName,
    lastName: adult.lastName,
    role: adult.role,
    status: adult.status,
    app: 'familia',
  })

  beforeAll(async () => {
    if (!databaseUrl) throw new Error('TEST_DATABASE_URL é obrigatório para esta suíte')
    if (!new URL(databaseUrl).pathname.includes('test'))
      throw new Error('Use banco dedicado de teste')
    fixture = await familyShowcaseAuthFixture(databaseUrl)
    conn = fixture.connection
    schoolRepository = new DrizzleSchoolAccessRepository(conn.db)
    merges = new DrizzleProfileMergeRepository(conn.db)
    users = new DrizzleUserRepository(conn.db)
  }, 60_000)
  afterAll(async () => {
    await fixture?.close()
  })
  beforeEach(async () => {
    SCHOOL = randomUUID()
    const session = await fixture.session()
    adult = session.user
    adultSessionId = session.sessionId
    homeFamilyId = null
    later = new Date(Date.now() + 60_000)
  })

  async function learnerWithTicket(birthDate = '2016-03-14', institutionId = SCHOOL) {
    const registrationId = randomUUID()
    const { profileId } = await school().ensureLearnerProfile({
      requestId: registrationId,
      institutionId,
      registrationId,
      fullName: 'Theo Almeida Costa',
      birthDate,
    })
    const { tickets } = await school().issueTickets({
      institutionId,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: STAFF,
      items: [{ registrationId, className: '5º ano B', fullName: 'Theo Almeida Costa', birthDate }],
    })
    const issued = tickets[0]
    if (issued?.outcome !== 'issued') throw new Error('Bilhete não saiu')
    return { registrationId, provisionalId: profileId, code: issued.code }
  }

  async function legacyFamilyChild(birthDate: string | null = '2016-03-14') {
    const id = randomUUID()
    const now = new Date()
    await conn.db.insert(profiles).values({
      id,
      accountUserId: adult.id,
      name: 'Theo da família',
      birthDate,
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    return id
  }

  async function nominateGuardian(profileId: string) {
    if (!homeFamilyId) {
      homeFamilyId = randomUUID()
      await conn.db.insert(familyAccounts).values({
        id: homeFamilyId,
        state: 'active',
        principalUserId: adult.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    }
    // A migração nominal conserva o criador histórico; não duplica nem troca a autoria do perfil.
    await conn.db
      .update(profiles)
      .set({
        familyId: homeFamilyId,
        custodyKind: 'family_account',
        custodyInstitutionId: null,
        custodyRegistrationId: null,
      })
      .where(eq(profiles.id, profileId))
    await fixture.guardian(
      profileId,
      adult.id,
      ['read_progress', 'organize_activities', 'manage_consents'],
      'principal',
    )
  }

  async function familyChild(birthDate: string | null = '2016-03-14') {
    const id = await legacyFamilyChild(birthDate)
    await nominateGuardian(id)
    return id
  }

  async function ticketIdOf(code: string) {
    const [row] = await conn.db
      .select({ id: institutionAccessTickets.id })
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.institutionId, SCHOOL))
    if (!row) throw new Error(`sem bilhete ${code}`)
    return row.id
  }

  async function running(runId: string) {
    const [row] = await conn.db
      .select()
      .from(profileMergeRuns)
      .where(eq(profileMergeRuns.id, runId))
    if (!row) throw new Error('Junção sintética ausente.')
    const pair = { sourceProfileId: row.sourceProfileId, targetProfileId: row.targetProfileId }
    await merges.storePreview(runId, {
      peers: PROFILE_MERGE_PEERS.map((peer) => ({
        peer,
        runId,
        pair,
        moves: {},
        kept: {},
        items: [],
        inventoryHash: 'a'.repeat(64),
        previewedAt: new Date().toISOString(),
      })),
    })
    const view = await merges.read(actor(), runId)
    if (!view.preview) throw new Error('Prévia real ausente.')
    const authority = new DrizzleGuardianAuthorizationRepository(conn.db)
    const authorize = async (profileId: string) => {
      const proof = await authority.authorize(
        {
          actor: { userId: adult.id, sessionId: adultSessionId },
          profileId,
          permission: 'organize_activities',
        },
        new Date(),
      )
      if (!proof.allowed) throw new Error('Guarda nominal real ausente.')
      return new Date(proof.validUntil)
    }
    const target = await authorize(row.targetProfileId),
      source = row.origin === 'taken_provisional' ? await authorize(row.sourceProfileId) : null
    const approved = await merges.consent(
      actor(),
      runId,
      { previewHash: view.preview.previewHash, choices: {}, acknowledged: true },
      { target, source },
    )
    if (approved.state !== 'consented')
      throw new Error('O trabalhador exige concordância completa.')
    await conn.db
      .update(profileMergeRuns)
      .set({ state: 'running' })
      .where(eq(profileMergeRuns.id, runId))
  }

  /** O arrendamento do trabalhador (a junção em `running`, livre e vencida). */
  async function leaseOf(runId: string): Promise<ProfileMergeLease> {
    const [work] = await merges.claim(1, runId)
    if (!work) throw new Error('a junção não foi pega')
    return { runId, token: work.leaseToken }
  }

  /** Uma junção gravada direto no banco (sem coorte), para as réguas do banco. */
  async function rawRun(source: string, target: string, state: 'previewing' | 'expired') {
    const id = randomUUID()
    const now = new Date()
    await conn.db.insert(profileMergeRuns).values({
      id,
      origin: 'taken_provisional',
      sourceProfileId: source,
      targetProfileId: target,
      institutionId: randomUUID(),
      registrationId: randomUUID(),
      startedBy: adult.id,
      startedSessionId: randomUUID(),
      state,
      reason: state === 'expired' ? 'expired' : null,
      createdAt: now,
      updatedAt: now,
      finishedAt: state === 'expired' ? now : null,
    })
    return id
  }

  async function takenPair() {
    const student = await learnerWithTicket()
    await school().redeemTicket(claimsOf(), {
      code: student.code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    await nominateGuardian(student.provisionalId)
    return { student, target: await familyChild() }
  }

  function candidateService() {
    const unexpected = async (): Promise<never> => {
      throw new Error('Taken candidate reads must not dispatch merge peers')
    }
    return new ProfileMergeService({
      repository: merges,
      guardianAuthority: new DrizzleGuardianAuthorizationRepository(conn.db),
      peers: PROFILE_MERGE_PEERS.map((peer) => ({
        peer,
        preview: unexpected,
        apply: unexpected,
        revert: unexpected,
      })),
      provisionalWork: schoolProvisionalWorkFixture(unexpected),
      allowance: { getAllowance: unexpected },
      logger: { warn() {}, error() {} },
    })
  }

  test('coorte b: o perfil assumido junta com o outro perfil da família, e a volta restaura', async () => {
    const student = await learnerWithTicket()
    await school().redeemTicket(claimsOf(), {
      code: student.code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    await nominateGuardian(student.provisionalId)
    const target = await familyChild()
    const runId = randomUUID()
    const { run, created } = await merges.startFromProfiles(
      actor(),
      runId,
      { sourceProfileId: student.provisionalId, targetProfileId: target },
      { target: later, source: later },
    )
    expect(created).toBe(true)
    expect(run.origin).toBe('taken_provisional')
    expect(run.state).toBe('previewing')
    expect(run.institutionName).toBe('Escola Ipê Amarelo')

    // Uma junção viva por perfil.
    expect(
      await failure(
        merges.startFromProfiles(
          { actorId: randomUUID(), sessionId: randomUUID() },
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: target },
          { target: later, source: later },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeConflictError)

    // O propósito: só a prévia em `previewing`, com os fatos de F.
    const preview = await merges.purpose({
      purpose: 'profile_merge_purpose_v1',
      runId,
      peer: 'members',
    })
    expect(preview.run?.allows).toBe('preview')
    expect(preview.run?.target.creatorAccountId).toBe(adult.id)

    await running(runId)
    const apply = await merges.purpose({
      purpose: 'profile_merge_purpose_v1',
      runId,
      peer: 'members',
    })
    // O passo seguinte é a cerca do Auth: nenhum par aplica ainda.
    expect(apply.run?.allows).toBeNull()
    expect(apply.run?.choicesHash).toBe(profileMergeChoicesHash({}))

    const lease = await leaseOf(runId)
    // A cerca grava o passo no mesmo commit (com o estado de antes).
    const fenced = await merges.applyFence(lease)
    expect(fenced?.auth_fence?.state).toBe('done')
    expect(fenced?.auth_fence?.before).toEqual({ status: 'active' })
    const [archived] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.provisionalId))
    expect(archived?.status).toBe('archived')
    // Repetir a cerca não regrava o "antes" (a cerca é idempotente pelo passo gravado).
    expect((await merges.applyFence(lease))?.auth_fence?.before).toEqual({ status: 'active' })
    expect(
      (await merges.purpose({ purpose: 'profile_merge_purpose_v1', runId, peer: 'members' })).run
        ?.allows,
    ).toBe('apply')
    expect(await merges.recordStep(lease, 'running', 'members', { state: 'done' })).not.toBeNull()
    expect(await merges.recordStep(lease, 'running', 'hub', { state: 'done' })).not.toBeNull()

    const linkedSteps = await merges.applyLink(lease)
    expect(linkedSteps?.auth_link?.state).toBe('done')
    const [linked] = await conn.db
      .select()
      .from(institutionLearnerProfiles)
      .where(eq(institutionLearnerProfiles.provisionalProfileId, student.provisionalId))
    expect(linked?.linkMode).toBe('link_existing')
    expect(linked?.profileId).toBe(target)

    // A volta: os passos relidos do banco; o vínculo e o perfil voltam como estavam.
    const reverting = await merges.startReverting(lease, 'step_failed')
    expect(Object.keys(reverting ?? {}).sort()).toEqual([
      'auth_fence',
      'auth_link',
      'hub',
      'members',
    ])
    expect((await merges.revertLink(lease))?.auth_link?.state).toBe('reverted')
    const [back] = await conn.db
      .select()
      .from(institutionLearnerProfiles)
      .where(eq(institutionLearnerProfiles.provisionalProfileId, student.provisionalId))
    expect(back?.linkMode).toBe('take_provisional')
    expect(back?.profileId).toBe(student.provisionalId)
    expect(await merges.recordStep(lease, 'reverting', 'hub', { state: 'reverted' })).not.toBeNull()
    expect(
      await merges.recordStep(lease, 'reverting', 'members', { state: 'reverted' }),
    ).not.toBeNull()
    // Com lugar no teto da conta, S volta a ser ativo.
    expect((await merges.revertFence(lease, 10))?.auth_fence?.receipt).toEqual({ preserved: 0 })
    const [active] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.provisionalId))
    expect(active?.status).toBe('active')
    expect(await merges.finish(lease, 'reverting', 'reverted')).toBe(true)
    const view = await merges.readForStaff(runId)
    expect(view.state).toBe('reverted')
    expect(view.reason).toBe('step_failed')
    expect(view.finishedAt).not.toBeNull()
  })

  test('coorte c: o bilhete só é resgatado no vínculo, com o crachá indo para F', async () => {
    const student = await learnerWithTicket()
    const { badges } = await school().issueBadges({
      institutionId: SCHOOL,
      institutionName: 'Escola Ipê Amarelo',
      issuedBy: STAFF,
      validThrough: '2099-12-20',
      items: [
        {
          registrationId: student.registrationId,
          className: '5º ano B',
          fullName: 'Theo Almeida Costa',
        },
      ],
    })
    expect(badges[0]?.outcome).toBe('issued')
    const target = await familyChild()
    const ticketId = await ticketIdOf(student.code)
    const runId = randomUUID()
    const { run } = await merges.startFromTicket(actor(), runId, {
      ticketId,
      targetProfileId: target,
      authorizedUntil: later,
    })
    expect(run.origin).toBe('school_ticket')
    const [pending] = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.id, ticketId))
    expect(pending?.state).toBe('pending')

    await running(runId)
    const lease = await leaseOf(runId)
    expect(await merges.applyFence(lease)).not.toBeNull()
    await merges.recordStep(lease, 'running', 'members', { state: 'done' })
    await merges.recordStep(lease, 'running', 'hub', { state: 'done' })
    expect((await merges.applyLink(lease))?.auth_link?.state).toBe('done')
    const [redeemed] = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.id, ticketId))
    expect(redeemed?.state).toBe('redeemed')
    expect(redeemed?.redeemedProfileId).toBe(target)
    expect(redeemed?.redemptionMode).toBe('link_existing')
    const [badge] = await conn.db
      .select()
      .from(institutionBadges)
      .where(eq(institutionBadges.registrationId, student.registrationId))
    expect(badge?.profileId).toBe(target)

    await merges.startReverting(lease, 'step_failed')
    await merges.recordStep(lease, 'reverting', 'hub', { state: 'reverted' })
    await merges.recordStep(lease, 'reverting', 'members', { state: 'reverted' })
    await merges.revertLink(lease)
    const [reopened] = await conn.db
      .select()
      .from(institutionAccessTickets)
      .where(eq(institutionAccessTickets.id, ticketId))
    expect(reopened?.state).toBe('pending')
    expect(reopened?.redeemedProfileId).toBeNull()
    const [badgeBack] = await conn.db
      .select()
      .from(institutionBadges)
      .where(eq(institutionBadges.registrationId, student.registrationId))
    expect(badgeBack?.profileId).toBe(student.provisionalId)
    // S do bilhete não tem conta: a volta da cerca não confere teto e o devolve ativo.
    expect((await merges.revertFence(lease, null))?.auth_fence?.state).toBe('reverted')
    const [provisional] = await conn.db
      .select()
      .from(profiles)
      .where(eq(profiles.id, student.provisionalId))
    expect(provisional?.status).toBe('active')
  })

  test('as recusas: nascimento diferente, F provisório, sem vínculo', async () => {
    const student = await learnerWithTicket()
    await school().redeemTicket(claimsOf(), {
      code: student.code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    await nominateGuardian(student.provisionalId)
    const otherBirth = await familyChild('2015-01-01')
    expect(
      await failure(
        merges.startFromProfiles(
          actor(),
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: otherBirth },
          { target: later, source: later },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeBirthDateMismatchError)
    // Sem a guarda de S, a coorte b não começa.
    const target = await familyChild()
    expect(
      await failure(
        merges.startFromProfiles(
          actor(),
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: target },
          { target: later, source: null },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeNotAllowedError)
    // Outro provisório (sem vínculo de assumido) não serve como F.
    const another = await learnerWithTicket()
    expect(
      await failure(
        merges.startFromProfiles(
          actor(),
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: another.provisionalId },
          { target: later, source: later },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeNotAllowedError)
  })

  test('o responsável companheiro inicia a junção com a mesma permissão, mantendo o consenso dos afetados', async () => {
    const student = await learnerWithTicket()
    await school().redeemTicket(claimsOf(), {
      code: student.code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    await nominateGuardian(student.provisionalId)
    const target = await familyChild()
    const second = await fixture.session()
    const initiator = { actorId: second.userId, sessionId: second.sessionId }
    for (const profileId of [student.provisionalId, target]) {
      await fixture.guardian(
        profileId,
        second.userId,
        ['read_progress', 'organize_activities', 'manage_consents'],
        'companion',
      )
    }
    const candidates = await merges.candidates(initiator, target, {
      organizes: async (ids) => new Set(ids),
      hasWorkBatch: schoolProvisionalWorkFixture(async () => true).hasWorkBatch,
    })
    expect(candidates.map((candidate) => candidate.source.profileId)).toContain(
      student.provisionalId,
    )
    const pair = { sourceProfileId: student.provisionalId, targetProfileId: target },
      runId = randomUUID()
    const authority = new DrizzleGuardianAuthorizationRepository(conn.db)
    const prove = (profileId: string) =>
      authority.authorize(
        {
          actor: { userId: initiator.actorId, sessionId: initiator.sessionId },
          profileId,
          permission: 'organize_activities',
        },
        new Date(),
      )
    const [sourceProof, targetProof] = await Promise.all([
      prove(student.provisionalId),
      prove(target),
    ])
    expect(sourceProof.allowed).toBe(true)
    expect(targetProof.allowed).toBe(true)
    const authorized = {
      target: new Date(targetProof.validUntil),
      source: new Date(sourceProof.validUntil),
    }
    expect(await merges.startFromProfiles(initiator, runId, pair, authorized)).toMatchObject({
      created: true,
    })
    await merges.storePreview(runId, {
      peers: PROFILE_MERGE_PEERS.map((peer) => ({
        peer,
        runId,
        pair,
        moves: {},
        kept: {},
        items: [],
        inventoryHash: 'a'.repeat(64),
        previewedAt: new Date().toISOString(),
      })),
    })
    const view = await merges.read(initiator, runId)
    if (!view.preview) throw new Error('Prévia sintética ausente.')
    const command = {
      previewHash: view.preview.previewHash,
      choices: {},
      acknowledged: true as const,
    }
    expect(await merges.consent(initiator, runId, command, authorized)).toMatchObject({
      state: 'preview',
      consent: { required: 2, confirmed: 1 },
    })
    expect(await merges.consent(actor(), runId, command, authorized)).toMatchObject({
      state: 'consented',
      consent: { required: 2, confirmed: 2 },
    })
  })

  test('as origens arquivadas elegíveis são lidas em um único lote, sem transformar falha em lista parcial', async () => {
    const target = await familyChild()
    const sources: string[] = []
    for (let index = 0; index < 3; index++) {
      // Um histórico por escola: dois bilhetes da mesma escola não podem ligar o mesmo perfil.
      const student = await learnerWithTicket('2016-03-14', randomUUID())
      await school().redeemTicket(claimsOf(), {
        code: student.code,
        birthDate: '2016-03-14',
        mode: 'link_existing',
        profileId: target,
      })
      sources.push(student.provisionalId)
    }
    // Members is a boundary double here. Auth links, eligibility and SQL are real.
    const observed: string[][] = []
    const result = await merges.candidates(actor(), target, {
      organizes: async (ids) => new Set(ids),
      hasWorkBatch: async (ids) => {
        observed.push([...ids])
        return new Map(ids.map((id) => [id, id !== sources[1]]))
      },
    })
    expect(observed.length).toBe(1)
    expect([...observed[0]!].sort()).toEqual([...sources].sort())
    expect(result.map((row) => row.source.profileId).sort()).toEqual(
      sources.filter((id) => id !== sources[1]).sort(),
    )
    await expect(
      merges.candidates(actor(), target, {
        organizes: async (ids) => new Set(ids),
        hasWorkBatch: async () => new Map(),
      }),
    ).rejects.toBeInstanceOf(FamilyAuthorityUnavailableError)
  })

  test('os candidatos da página do filho: o assumido aparece para o outro perfil da conta', async () => {
    const student = await learnerWithTicket()
    await school().redeemTicket(claimsOf(), {
      code: student.code,
      birthDate: '2016-03-14',
      mode: 'take_provisional',
    })
    await nominateGuardian(student.provisionalId)
    const target = await familyChild()
    const fromTarget = await merges.candidates(actor(), target, {
      organizes: async (ids) => new Set(ids),
      hasWorkBatch: schoolProvisionalWorkFixture(async () => true).hasWorkBatch,
    })
    expect(fromTarget.map((entry) => [entry.origin, entry.source.profileId])).toEqual([
      ['taken_provisional', student.provisionalId],
    ])
    const fromSource = await merges.candidates(actor(), student.provisionalId, {
      organizes: async (ids) => new Set(ids),
      hasWorkBatch: schoolProvisionalWorkFixture(async () => true).hasWorkBatch,
    })
    expect(fromSource.map((entry) => entry.target.profileId)).toEqual([target])
    // Sem organizar S, nada.
    expect(
      await merges.candidates(actor(), target, {
        organizes: async () => new Set([target]),
        hasWorkBatch: schoolProvisionalWorkFixture(async () => true).hasWorkBatch,
      }),
    ).toEqual([])
    // A junção de outro adulto aparece com o estado e sem o id (só quem começou a lê).
    const runId = randomUUID()
    await merges.startFromProfiles(
      actor(),
      runId,
      { sourceProfileId: student.provisionalId, targetProfileId: target },
      { target: later, source: later },
    )
    const mine = await merges.candidates(actor(), target, {
      organizes: async (ids) => new Set(ids),
      hasWorkBatch: schoolProvisionalWorkFixture(async () => true).hasWorkBatch,
    })
    expect(mine.map((entry) => [entry.runId, entry.state])).toEqual([[runId, 'previewing']])
    // Outro adulto que organiza os dois não é o dono de S: o par da coorte b nem aparece.
    const stranger = await fixture.session()
    expect(
      await merges.candidates({ actorId: stranger.userId, sessionId: stranger.sessionId }, target, {
        organizes: async (ids) => new Set(ids),
        hasWorkBatch: schoolProvisionalWorkFixture(async () => true).hasWorkBatch,
      }),
    ).toEqual([])
  })

  test('nomes em lote mantêm cada matrícula e a precedência bilhete, crachá e ausência', async () => {
    const first = await learnerWithTicket(),
      second = await learnerWithTicket()
    const issued = await school().issueBadges({
      institutionId: SCHOOL,
      institutionName: 'Nome do crachá',
      issuedBy: STAFF,
      validThrough: '2099-12-20',
      items: [
        {
          registrationId: first.registrationId,
          className: '5º ano B',
          fullName: 'Theo Almeida Costa',
        },
      ],
    })
    expect(issued.badges[0]?.outcome).toBe('issued')
    for (const student of [first, second]) {
      await school().redeemTicket(claimsOf(), {
        code: student.code,
        birthDate: '2016-03-14',
        mode: 'take_provisional',
      })
      await nominateGuardian(student.provisionalId)
    }
    await conn.db
      .update(institutionAccessTickets)
      .set({ institutionName: 'Nome do bilhete' })
      .where(eq(institutionAccessTickets.registrationId, first.registrationId))
    await conn.db
      .update(institutionAccessTickets)
      .set({ institutionName: 'Outra matrícula' })
      .where(eq(institutionAccessTickets.registrationId, second.registrationId))
    const target = await familyChild(),
      service = candidateService(),
      names = async () =>
        Object.fromEntries(
          (await service.candidates(actor(), target)).map((candidate) => [
            candidate.source.profileId,
            candidate.institutionName,
          ]),
        )
    expect(await names()).toEqual({
      [first.provisionalId]: 'Nome do bilhete',
      [second.provisionalId]: 'Outra matrícula',
    })
    await conn.db
      .delete(institutionAccessTickets)
      .where(eq(institutionAccessTickets.registrationId, first.registrationId))
    expect(await names()).toEqual({
      [first.provisionalId]: 'Nome do crachá',
      [second.provisionalId]: 'Outra matrícula',
    })
    await conn.db
      .delete(institutionBadges)
      .where(eq(institutionBadges.registrationId, first.registrationId))
    expect(await names()).toEqual({
      [first.provisionalId]: null,
      [second.provisionalId]: 'Outra matrícula',
    })
  })

  test('custo SQL e resultado factual dos candidatos com dez históricos escolares', async () => {
    const sources: string[] = []
    for (let index = 0; index < 10; index++) {
      const student = await learnerWithTicket()
      await school().redeemTicket(claimsOf(), {
        code: student.code,
        birthDate: '2016-03-14',
        mode: 'take_provisional',
      })
      await nominateGuardian(student.provisionalId)
      sources.push(student.provisionalId)
    }
    const target = await familyChild(),
      service = candidateService(),
      options = conn.sql.options,
      previous = options.debug,
      samples: number[] = [],
      counts: number[] = [],
      statements = new Map<string, number>()
    const [first, second] = sources
    if (!first || !second) throw new Error('Expected distinct historical pairs')
    const previousRun = await rawRun(first, target, 'expired'),
      latestRun = await rawRun(first, target, 'expired'),
      ownRun = await rawRun(second, target, 'expired'),
      otherActor = await fixture.session()
    await conn.db
      .update(profileMergeRuns)
      .set({ createdAt: new Date(Date.now() - 60000) })
      .where(eq(profileMergeRuns.id, previousRun))
    await conn.db
      .update(profileMergeRuns)
      .set({ startedBy: otherActor.userId })
      .where(eq(profileMergeRuns.id, latestRun))
    let queries = 0,
      historyReads = 0,
      metadataReads = 0,
      sourceGuardReads = 0
    options.debug = (_connection, query) => {
      queries++
      if (query.includes('as "institutionName"')) metadataReads++
      if (
        query.includes('from "auth"."profile_guardians" inner join "auth"."users"') &&
        query.includes('"auth"."profile_guardians"."profile_id" in (')
      )
        sourceGuardReads++
      if (query.includes('order by "auth"."profile_merge_runs"."created_at" desc limit'))
        historyReads++
      const fingerprint = createHash('sha256').update(query).digest('hex').slice(0, 12)
      statements.set(fingerprint, (statements.get(fingerprint) ?? 0) + 1)
    }
    try {
      const golden = await service.candidates(actor(), target)
      expect(golden.map((candidate) => candidate.source.profileId).sort()).toEqual(sources.sort())
      expect(golden.every((candidate) => candidate.institutionName === 'Escola Ipê Amarelo')).toBe(
        true,
      )
      expect(golden.find((candidate) => candidate.source.profileId === first)).toMatchObject({
        state: 'expired',
        runId: null,
      })
      expect(golden.find((candidate) => candidate.source.profileId === second)).toMatchObject({
        state: 'expired',
        runId: ownRun,
      })
      expect(golden.filter((candidate) => candidate.state === null)).toHaveLength(8)
      for (let index = 0; index < 13; index++) {
        queries = 0
        historyReads = 0
        metadataReads = 0
        sourceGuardReads = 0
        const started = performance.now()
        const result = await service.candidates(actor(), target)
        const elapsed = performance.now() - started
        expect(result).toEqual(golden)
        expect(historyReads).toBe(1)
        expect(metadataReads).toBe(1)
        expect(sourceGuardReads).toBe(1)
        if (index >= 3) {
          samples.push(elapsed)
          counts.push(queries)
        }
      }
      samples.sort((a, b) => a - b)
      console.info(
        'PROFILE_MERGE_CANDIDATES_SQL_PROFILE',
        JSON.stringify({
          profiles: sources.length,
          returned: golden.length,
          samples: samples.length,
          queriesPerSample: counts,
          p50Ms: samples[4],
          p95Ms: samples[9],
          sqlFingerprints: [...statements].sort((a, b) => b[1] - a[1]).slice(0, 5),
        }),
      )
    } finally {
      options.debug = previous
    }
  }, 30_000)

  test('a guarda nominal em lote mantém prazos, escopo, admissão e recusa sem prova', async () => {
    const first = await familyChild(),
      second = await familyChild(),
      missing = randomUUID(),
      stranger = await fixture.session(),
      at = new Date(),
      until = new Date(at.getTime() + 60_000)
    await conn.db
      .update(guardianAuthorities)
      .set({ expiresAt: until })
      .where(
        and(eq(guardianAuthorities.profileId, first), eq(guardianAuthorities.userId, adult.id)),
      )
    await conn.db.update(profiles).set({ admissionState: 'pending' }).where(eq(profiles.id, second))
    const ids = [second, missing, first],
      expected = await Promise.all(
        ids.map((id) =>
          readGuardianAuthority(conn.db, adult.id, id, 'organize_activities', at, false),
        ),
      ),
      options = conn.sql.options,
      previous = options.debug
    let reads = 0
    options.debug = () => {
      reads++
    }
    try {
      const batch = await readGuardianAuthorities(
        conn.db,
        adult.id,
        ids,
        'organize_activities',
        at,
        false,
      )
      expect(ids.map((id) => batch.get(id) ?? null)).toEqual(expected)
      expect(batch.get(first)?.validUntil).toEqual(until)
      expect(batch.has(second)).toBe(true)
      expect(batch.has(missing)).toBe(false)
      expect(reads).toBe(1)
      reads = 0
      expect(
        await readGuardianAuthorities(conn.db, adult.id, [], 'organize_activities', at, false),
      ).toEqual(new Map())
      await expect(
        readGuardianAuthorities(
          conn.db,
          adult.id,
          Array.from({ length: 51 }, () => first),
          'organize_activities',
          at,
          false,
        ),
      ).rejects.toBeInstanceOf(Error)
      expect(reads).toBe(0)
      expect(
        (
          await readGuardianAuthorities(conn.db, adult.id, ids, 'organize_activities', at, true)
        ).has(second),
      ).toBe(false)
      expect(
        (
          await readGuardianAuthorities(
            conn.db,
            stranger.userId,
            ids,
            'organize_activities',
            at,
            false,
          )
        ).size,
      ).toBe(0)
    } finally {
      options.debug = previous
    }
    await conn.db
      .update(guardianAuthorities)
      .set({ state: 'revoked' })
      .where(
        and(eq(guardianAuthorities.profileId, first), eq(guardianAuthorities.userId, adult.id)),
      )
    expect(
      (await readGuardianAuthorities(conn.db, adult.id, ids, 'organize_activities', at, false)).has(
        first,
      ),
    ).toBe(false)
  })

  test('candidatos não devolvem um lote que ultrapassou a prova nominal da origem', async () => {
    const { student, target } = await takenPair(),
      opened = Date.now(),
      until = new Date(opened + 1000)
    await conn.db
      .update(guardianAuthorities)
      .set({ expiresAt: until })
      .where(
        and(
          eq(guardianAuthorities.profileId, student.provisionalId),
          eq(guardianAuthorities.userId, adult.id),
        ),
      )
    let wall = opened
    const repository = new DrizzleProfileMergeRepository(conn.db, () => new Date(wall)),
      options = conn.sql.options,
      previous = options.debug
    options.debug = (_connection, query) => {
      if (query.includes('as "institutionName"')) wall = until.getTime()
    }
    try {
      await expect(
        repository.candidates(actor(), target, {
          organizes: async (ids) => new Set(ids),
          hasWorkBatch: schoolProvisionalWorkFixture(async () => true).hasWorkBatch,
        }),
      ).rejects.toBeInstanceOf(FamilyAuthorityUnavailableError)
    } finally {
      options.debug = previous
    }
  })

  test('a guarda em lote conserva cada decisão, nega perfil ausente e faz uma consulta SQL', async () => {
    const first = await familyChild(),
      second = await familyChild(),
      missing = randomUUID(),
      authority = new DrizzleGuardianAuthorizationRepository(conn.db),
      at = new Date(),
      request = (profileId: string) => ({
        actor: { userId: adult.id, sessionId: adultSessionId },
        profileId,
        permission: 'organize_activities' as const,
      }),
      requests = [second, missing, first].map(request),
      expected = await Promise.all(requests.map((entry) => authority.authorize(entry, at))),
      options = conn.sql.options,
      previous = options.debug
    let reads = 0
    options.debug = () => {
      reads++
    }
    try {
      const batch = await authority.authorizeBatch(requests, at)
      expect(batch).toEqual(expected)
      expect(batch.map((entry) => [entry.profileId, entry.allowed])).toEqual([
        [second, true],
        [missing, false],
        [first, true],
      ])
      expect(reads).toBe(1)
      reads = 0
      expect(await authority.authorizeBatch([], at)).toEqual([])
      await expect(
        authority.authorizeBatch(
          Array.from({ length: 51 }, () => request(first)),
          at,
        ),
      ).rejects.toBeInstanceOf(Error)
      await expect(
        authority.authorizeBatch(
          [
            request(first),
            { ...request(second), actor: { userId: randomUUID(), sessionId: adultSessionId } },
          ],
          at,
        ),
      ).rejects.toBeInstanceOf(Error)
      await expect(
        authority.authorizeBatch(
          [request(first), { ...request(second), permission: 'read_progress' }],
          at,
        ),
      ).rejects.toBeInstanceOf(Error)
      expect(reads).toBe(0)
    } finally {
      options.debug = previous
    }
  })

  test('a busca real da última junção usa índice mesmo com vinte mil históricos alheios', async () => {
    const { student, target } = await takenPair(),
      noiseSource = await familyChild(),
      noiseTarget = await familyChild(),
      seed = await rawRun(noiseSource, noiseTarget, 'expired'),
      service = candidateService(),
      options = conn.sql.options,
      previous = options.debug,
      captured: { value?: { query: string; parameters: (string | number)[] } } = {}
    try {
      await conn.sql`
        insert into auth.profile_merge_runs
        select (jsonb_populate_record(null::auth.profile_merge_runs,
          to_jsonb(seed) || jsonb_build_object('id', gen_random_uuid()))).*
        from auth.profile_merge_runs seed cross join generate_series(1, 20000)
        where seed.id = ${seed}::uuid`
      await conn.sql`analyze auth.profile_merge_runs`
      options.debug = (_connection, query, parameters) => {
        if (query.includes('order by "auth"."profile_merge_runs"."created_at" desc limit'))
          captured.value = {
            query,
            parameters: z.array(z.union([z.string(), z.number()])).parse(parameters),
          }
      }
      const result = await service.candidates(actor(), target)
      options.debug = previous
      expect(result.map((candidate) => candidate.source.profileId)).toEqual([student.provisionalId])
      const selected = captured.value
      if (!selected) throw new Error('Actual candidate history query was not observed')
      const explained = await conn.sql.unsafe(
        `explain (analyze, buffers, format json) ${selected.query}`,
        selected.parameters,
      )
      const [plan] = z.array(z.object({ Plan: z.unknown() })).parse(explained[0]?.['QUERY PLAN'])
      if (!plan) throw new Error('Execution plan missing')
      const nodes: { type: string; relation?: string; index?: string }[] = []
      const visit = (raw: unknown) => {
        const node = z
          .object({
            'Node Type': z.string(),
            'Relation Name': z.string().optional(),
            'Index Name': z.string().optional(),
            Plans: z.array(z.unknown()).optional(),
          })
          .parse(raw)
        nodes.push({
          type: node['Node Type'],
          relation: node['Relation Name'],
          index: node['Index Name'],
        })
        for (const child of node.Plans ?? []) visit(child)
      }
      visit(plan.Plan)
      console.info(
        'PROFILE_MERGE_CANDIDATE_HISTORY_PLAN',
        JSON.stringify({
          unrelatedHistories: 20000,
          nodes,
        }),
      )
      expect(
        nodes.some((node) => node.relation === 'profile_merge_runs' && node.type === 'Seq Scan'),
      ).toBe(false)
      expect(nodes.some((node) => node.index === 'profile_merge_runs_pair_history_idx')).toBe(true)
      expect(nodes.some((node) => node.type === 'Sort')).toBe(false)
    } finally {
      options.debug = previous
      await conn.db
        .delete(profileMergeRuns)
        .where(
          and(
            eq(profileMergeRuns.sourceProfileId, noiseSource),
            eq(profileMergeRuns.targetProfileId, noiseTarget),
          ),
        )
      await conn.sql`analyze auth.profile_merge_runs`
    }
  }, 30_000)

  test('H1: a coorte b só junta perfis da mesma conta, pelo dono de S', async () => {
    const { student, target } = await takenPair()
    // F de outra conta (um responsável companheiro com o próprio perfil) não serve.
    const otherSession = await fixture.session(),
      other = otherSession.user
    const foreign = randomUUID()
    const now = new Date()
    await conn.db.insert(profiles).values({
      id: foreign,
      accountUserId: other.id,
      name: 'Theo da outra conta',
      birthDate: '2016-03-14',
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    expect(
      await failure(
        merges.startFromProfiles(
          { actorId: other.id, sessionId: otherSession.sessionId },
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: foreign },
          { target: later, source: later },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeNotAllowedError)
    // Na mesma conta, quem não é o dono de S também não começa.
    expect(
      await failure(
        merges.startFromProfiles(
          { actorId: other.id, sessionId: otherSession.sessionId },
          randomUUID(),
          { sourceProfileId: student.provisionalId, targetProfileId: target },
          { target: later, source: later },
        ),
      ),
    ).toBeInstanceOf(ProfileMergeNotAllowedError)
    expect(
      await conn.db
        .select({ id: profileMergeRuns.id })
        .from(profileMergeRuns)
        .where(eq(profileMergeRuns.sourceProfileId, student.provisionalId)),
    ).toEqual([])
  })

  test('a prévia abandonada solta o par; failed prende até a equipe pedir a volta', async () => {
    const { student, target } = await takenPair()
    const pair = { sourceProfileId: student.provisionalId, targetProfileId: target }
    const stale = randomUUID()
    await merges.startFromProfiles(actor(), stale, pair, { target: later, source: later })
    // A prévia vencida: outro adulto começa e a velha vira `expired` sob as travas.
    const past = new Date(Date.now() - 60 * 60_000)
    await conn.db
      .update(profileMergeRuns)
      .set({ state: 'preview', preview: [], previewHash: 'a'.repeat(64), previewExpiresAt: past })
      .where(eq(profileMergeRuns.id, stale))
    const fresh = randomUUID()
    const started = await merges.startFromProfiles(actor(), fresh, pair, {
      target: later,
      source: later,
    })
    expect(started.created).toBe(true)
    expect((await merges.readForStaff(stale)).state).toBe('expired')
    // A `previewing` parada (o processo caiu): a varredura a fecha como `peer_unavailable`.
    await conn.db
      .update(profileMergeRuns)
      .set({ createdAt: past, updatedAt: past })
      .where(eq(profileMergeRuns.id, fresh))
    await merges.sweep()
    const swept = await merges.readForStaff(fresh)
    expect([swept.state, swept.reason]).toEqual(['unavailable', 'peer_unavailable'])
    // `failed` prende o par: ninguém começa outra até a equipe pedir a volta de novo.
    const held = randomUUID()
    await merges.startFromProfiles(actor(), held, pair, { target: later, source: later })
    await running(held)
    await conn.db
      .update(profileMergeRuns)
      .set({ state: 'failed', reason: 'step_failed', finishedAt: new Date() })
      .where(eq(profileMergeRuns.id, held))
    expect(
      await failure(
        merges.startFromProfiles(actor(), randomUUID(), pair, { target: later, source: later }),
      ),
    ).toBeInstanceOf(ProfileMergeConflictError)
    const operator = await staffActor()
    const review = await merges.prepareStaffRevert(operator, held, prepareRevert(held))
    const receipt = await merges.requestRevert(operator, held, confirmRevert(review))
    expect(receipt.state).toBe('confirmed')
    const retaken = await merges.readForStaff(held)
    expect([retaken.state, retaken.reason, retaken.finishedAt]).toEqual([
      'reverting',
      'step_failed',
      null,
    ])
  })

  test('reversão manual não aceita identificador de equipe sem conta e sessão reais', async () => {
    const { student, target } = await takenPair()
    const runId = randomUUID(),
      missingStaffId = randomUUID()
    expect(await users.findById(missingStaffId)).toBeNull()
    const pair = { sourceProfileId: student.provisionalId, targetProfileId: target }
    await merges.startFromProfiles(actor(), runId, pair, { target: later, source: later })
    await running(runId)
    await conn.db
      .update(profileMergeRuns)
      .set({
        state: 'failed',
        reason: 'step_failed',
        finishedAt: new Date(),
      })
      .where(eq(profileMergeRuns.id, runId))
    expect(
      await failure(
        merges.requestRevert({ actorId: missingStaffId, sessionId: randomUUID() }, runId, {
          caseId: randomUUID(),
          nonce: randomUUID(),
          inspectionHash: 'a'.repeat(64),
          acknowledged: true,
        }),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    const row = await merges.readForStaff(runId)
    expect(row.state).toBe('failed')
  })

  async function failedMerge() {
    const { student, target } = await takenPair(),
      runId = randomUUID()
    await merges.startFromProfiles(
      actor(),
      runId,
      {
        sourceProfileId: student.provisionalId,
        targetProfileId: target,
      },
      { target: later, source: later },
    )
    await running(runId)
    await conn.db
      .update(profileMergeRuns)
      .set({
        state: 'failed',
        reason: 'step_failed',
        finishedAt: new Date(),
      })
      .where(eq(profileMergeRuns.id, runId))
    return { runId, source: student.provisionalId, target }
  }

  test('caso nominal repete preparo e confirmação sem renovar prazo nem reabrir falha nova', async () => {
    const { runId } = await failedMerge(),
      operator = await staffActor(),
      command = prepareRevert(runId)
    const review = await merges.prepareStaffRevert(operator, runId, command)
    const repeated = await merges.prepareStaffRevert(operator, runId, command)
    expect([repeated.caseId, repeated.expiresAt]).toEqual([review.caseId, review.expiresAt])
    const confirm = confirmRevert(review)
    const receipts = await Promise.all([
      merges.requestRevert(operator, runId, confirm),
      merges.requestRevert(operator, runId, confirm),
    ])
    expect(receipts.map((receipt) => receipt.state)).toEqual(['confirmed', 'confirmed'])
    expect(receipts[0]?.confirmedAt).toBe(receipts[1]?.confirmedAt)
    await conn.db
      .update(profileMergeRuns)
      .set({ state: 'failed', finishedAt: new Date() })
      .where(eq(profileMergeRuns.id, runId))
    const replay = await merges.requestRevert(operator, runId, confirm)
    expect([replay.state, replay.current.state]).toEqual(['confirmed', 'failed'])
    expect((await merges.readForStaff(runId)).state).toBe('failed')
  })

  test('confirmação relê papel e revogação da sessão após a conferência', async () => {
    const { runId } = await failedMerge()
    const demoted = await staffActor(),
      first = await merges.prepareStaffRevert(demoted, runId, prepareRevert(runId))
    const person = await users.findById(demoted.actorId)
    if (!person) throw new Error('Operador real ausente.')
    const version = person.version
    person.changeRole('staff')
    expect(await users.update(person, version)).toBe(true)
    expect(
      await failure(merges.requestRevert(demoted, runId, confirmRevert(first))),
    ).toBeInstanceOf(ForbiddenError)
    const revoked = await staffActor(),
      second = await merges.prepareStaffRevert(revoked, runId, prepareRevert(runId))
    await conn.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokenFamilies.id, revoked.sessionId))
    expect(
      await failure(merges.requestRevert(revoked, runId, confirmRevert(second))),
    ).toBeInstanceOf(UnauthorizedError)
    expect((await merges.readForStaff(runId)).state).toBe('failed')
  })

  test('operador vinculado aos perfis não confere a própria junção', async () => {
    const { runId } = await failedMerge(),
      person = await users.findById(adult.id)
    if (!person) throw new Error('Responsável real ausente.')
    const version = person.version
    person.changeRole('superadmin')
    expect(await users.update(person, version)).toBe(true)
    expect(
      await failure(merges.prepareStaffRevert(actor(), runId, prepareRevert(runId))),
    ).toBeInstanceOf(ForbiddenError)
    expect((await merges.readForStaff(runId)).state).toBe('failed')
  })

  test('caso exige sessão recente e não aceita nonce, operador ou escopo diferentes', async () => {
    const { runId, target } = await failedMerge(),
      operator = await staffActor()
    const review = await merges.prepareStaffRevert(operator, runId, prepareRevert(runId)),
      confirm = confirmRevert(review)
    expect(
      await failure(merges.requestRevert(operator, runId, { ...confirm, nonce: randomUUID() })),
    ).toBeInstanceOf(ProfileMergeConsentMismatchError)
    expect(await failure(merges.requestRevert(await staffActor(), runId, confirm))).toBeInstanceOf(
      ProfileMergeNotFoundError,
    )
    await conn.db
      .update(profiles)
      .set({ name: 'Nome corrigido após a conferência', updatedAt: new Date() })
      .where(eq(profiles.id, target))
    expect(await failure(merges.requestRevert(operator, runId, confirm))).toBeInstanceOf(
      ProfileMergeConsentMismatchError,
    )
    await conn.db
      .update(refreshTokenFamilies)
      .set({ authenticatedAt: new Date(Date.now() - 16 * 60_000) })
      .where(eq(refreshTokenFamilies.id, operator.sessionId))
    expect(
      await failure(merges.prepareStaffRevert(operator, runId, prepareRevert(runId))),
    ).toBeInstanceOf(ParentReauthenticationRequiredError)
    expect((await merges.readForStaff(runId)).state).toBe('failed')
  })

  test('caso vencido não confirma e pertence somente à sessão original', async () => {
    const { runId } = await failedMerge(),
      operator = await staffActor()
    const review = await merges.prepareStaffRevert(operator, runId, prepareRevert(runId))
    expect((await merges.readStaffRevert(operator, runId, review.caseId)).caseId).toBe(
      review.caseId,
    )
    expect(
      await failure(
        merges.readStaffRevert({ ...operator, sessionId: randomUUID() }, runId, review.caseId),
      ),
    ).toBeInstanceOf(UnauthorizedError)
    await conn.db
      .update(profileMergeStaffCases)
      .set({ expiresAt: new Date(Date.parse(review.preparedAt) + 1) })
      .where(eq(profileMergeStaffCases.id, review.caseId))
    expect(
      await failure(merges.requestRevert(operator, runId, confirmRevert(review))),
    ).toBeInstanceOf(ProfileMergeConsentMismatchError)
    expect((await merges.readForStaff(runId)).state).toBe('failed')
  })

  test('banco recusa caso confirmado sem data mesmo fora do caminho da aplicação', async () => {
    const { runId } = await failedMerge(),
      operator = await staffActor()
    const review = await merges.prepareStaffRevert(operator, runId, prepareRevert(runId))
    const [row] = await conn.db
      .select()
      .from(profileMergeStaffCases)
      .where(eq(profileMergeStaffCases.id, review.caseId))
    if (!row) throw new Error('Conferência persistida ausente.')
    const rejected = await failure(
      conn.db.insert(profileMergeStaffCases).values({
        ...row,
        id: randomUUID(),
        requestId: randomUUID(),
        nonce: randomUUID(),
        state: 'confirmed',
        confirmedAt: null,
      }),
    )
    expect(pgCode(rejected)).toBe('23514')
    expect((await merges.readStaffRevert(operator, runId, review.caseId)).state).toBe('prepared')
    expect((await merges.readForStaff(runId)).state).toBe('failed')
  })

  test('prazo físico não reinicia entre leitura da equipe e transação de preparo', async () => {
    const { runId } = await failedMerge(),
      operator = await staffActor(),
      at = new Date()
    const repository = new DrizzleProfileMergeRepository(conn.db, () => at)
    const options = conn.sql.options,
      previous = options.debug
    let begins = 0,
      pausedAfterRead = false,
      pausedBeforeWrite = false
    options.debug = (_connection, query) => {
      const text = query.trim().toLowerCase()
      if (text.startsWith('begin')) {
        begins++
        if (begins === 2) {
          pausedBeforeWrite = true
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1100)
        }
      }
      if (text === 'commit' && begins === 1) {
        pausedAfterRead = true
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1100)
      }
    }
    try {
      const rejected = await failure(
        repository.prepareStaffRevert(operator, runId, prepareRevert(runId)),
      )
      expect([pausedAfterRead, pausedBeforeWrite]).toEqual([true, true])
      expect(rejected).toBeInstanceOf(FamilyAuthorityUnavailableError)
    } finally {
      options.debug = previous
    }
    expect(
      await conn.db
        .select()
        .from(profileMergeStaffCases)
        .where(eq(profileMergeStaffCases.runId, runId)),
    ).toHaveLength(0)
    expect((await merges.readForStaff(runId)).state).toBe('failed')
  })

  test('consulta do caso recusa entrega depois de COMMIT físico tardio com relógio civil parado', async () => {
    const { runId } = await failedMerge(),
      operator = await staffActor()
    const review = await merges.prepareStaffRevert(operator, runId, prepareRevert(runId)),
      at = new Date()
    const repository = new DrizzleProfileMergeRepository(conn.db, () => at),
      options = conn.sql.options,
      previous = options.debug
    let delayed = false
    options.debug = (_connection, query) => {
      if (!delayed && query.trim().toLowerCase() === 'commit') {
        delayed = true
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2100)
      }
    }
    try {
      expect(
        await failure(repository.readStaffRevert(operator, runId, review.caseId)),
      ).toBeInstanceOf(FamilyAuthorityUnavailableError)
      expect(delayed).toBe(true)
    } finally {
      options.debug = previous
    }
    expect((await merges.readStaffRevert(operator, runId, review.caseId)).state).toBe('prepared')
    expect((await merges.readForStaff(runId)).state).toBe('failed')
  })

  test('o arrendamento: um trabalhador por junção, e a falha solta com espera', async () => {
    const { student, target } = await takenPair()
    const runId = randomUUID()
    await merges.startFromProfiles(
      actor(),
      runId,
      { sourceProfileId: student.provisionalId, targetProfileId: target },
      { target: later, source: later },
    )
    await running(runId)
    const lease = await leaseOf(runId)
    // Com o arrendamento de pé, ninguém mais pega a junção.
    expect(await merges.claim(1, runId)).toEqual([])
    const stranger: ProfileMergeLease = { runId, token: randomUUID() }
    expect(await merges.renewLease(stranger, 'running')).toBe(false)
    expect(await merges.recordStep(stranger, 'running', 'auth_fence', { state: 'done' })).toBeNull()
    expect(await merges.applyFence(stranger)).toBeNull()
    expect(await merges.startReverting(stranger, 'changed')).toBeNull()
    expect(await merges.finish(stranger, 'running', 'done')).toBe(false)
    expect(await merges.renewLease(lease, 'running')).toBe(true)
    // Uma falha passageira solta o arrendamento e espera um minuto.
    expect(await merges.failStep(lease, 'running', 'members', 'ProfileMergePeerPendingError')).toBe(
      'retry',
    )
    const [row] = await conn.db
      .select({
        attempts: profileMergeRuns.attempts,
        leaseToken: profileMergeRuns.leaseToken,
        nextAttemptAt: profileMergeRuns.nextAttemptAt,
      })
      .from(profileMergeRuns)
      .where(eq(profileMergeRuns.id, runId))
    expect(row?.attempts).toBe(1)
    expect(row?.leaseToken).toBeNull()
    expect((row?.nextAttemptAt?.getTime() ?? 0) > Date.now() + 30_000).toBe(true)
    expect(await merges.claim(1, runId)).toEqual([])
    // O token velho não grava mais nada.
    expect(await merges.recordStep(lease, 'running', 'members', { state: 'done' })).toBeNull()
  })

  test('o banco recusa um perfil que seja S de uma junção viva e F de outra', async () => {
    const a = await familyChild()
    const b = await familyChild()
    const c = await familyChild()
    await rawRun(a, b, 'previewing')
    // b é F da primeira: não pode ser S de outra (o gatilho; os índices cobrem um papel só).
    expect(pgCode(await failure(rawRun(b, c, 'previewing')))).toBe('23505')
    // c como F de b também não, e a junção terminada não prende.
    expect(pgCode(await failure(rawRun(c, a, 'previewing')))).toBe('23505')
    expect(await rawRun(b, c, 'expired')).toBeString()
  })

  test('H6: a exclusão da criança apaga as junções terminadas e espera as que prendem', async () => {
    const removals = new DrizzleLearnerRemovalRepository(conn.db)
    const operation = async (profileId: string) => {
      const id = randomUUID()
      const requestedAt = new Date(Date.now() - 8 * 24 * 60 * 60_000)
      // A fixture de junção cria só o perfil legado. O finalizador exige guarda nominal real;
      // este caso sintético prepara essa prova, não a infere de account_user_id.
      const familyId = randomUUID(),
        proof = randomUUID()
      const startsAt = new Date(requestedAt.getTime() - 1000)
      await conn.db.insert(familyAccounts).values({
        id: familyId,
        state: 'active',
        principalUserId: adult.id,
        createdAt: startsAt,
        updatedAt: startsAt,
      })
      await conn.db
        .update(profiles)
        .set({ familyId, custodyKind: 'family_account', status: 'archived' })
        .where(eq(profiles.id, profileId))
      await conn.db.insert(guardianAuthorities).values({
        id: proof,
        profileId,
        userId: adult.id,
        method: 'manual_review',
        purpose: 'profile_guardianship',
        state: 'confirmed',
        policyVersion: 'synthetic-removal-merge-fixture-v1',
        evidenceRef: randomUUID(),
        verifiedBy: adult.id,
        assessedAt: startsAt,
      })
      await conn.db.insert(profileGuardians).values({
        profileId,
        userId: adult.id,
        role: 'principal',
        state: 'active',
        permissions: ['manage_consents'],
        authorityDecisionRef: proof,
        activationBasis: 'verified_transfer',
        startsAt,
      })
      const record = LearnerRemovalConfirmationRecordSchema.parse({
        operationId: id,
        target: { kind: 'learner_profile', profileId },
        requestedBy: adult.id,
        requestedAt: requestedAt.toISOString(),
        eraseAfter: new Date(requestedAt.getTime() + 7 * 24 * 60 * 60_000).toISOString(),
      })
      const receipt = {
        namespace: 'members' as const,
        operationId: id,
        target: record.target,
        state: 'peer_purged' as const,
        purposeHash: learnerRemovalPurposeHash(record),
        policy: 'synthetic-auth-fixture-v1',
        completedAt: new Date().toISOString(),
        deleted: {},
        queued: {},
        retained: {},
      }
      await conn.db.insert(learnerRemovalOperations).values({
        id,
        profileId,
        requestedBy: adult.id,
        state: 'erasing',
        requestedAt,
        eraseAfter: new Date(requestedAt.getTime() + 7 * 24 * 60 * 60_000),
        purposeHash: receipt.purposeHash,
        confirmationRecord: record,
        receipts: { members: { ...receipt, receiptHash: learnerRemovalPeerReceiptHash(receipt) } },
      })
      return id
    }
    const other = await legacyFamilyChild()
    const ended = await legacyFamilyChild()
    await rawRun(other, ended, 'expired')
    expect(await removals.finalize(await operation(ended), ['members'])).toBe('finalized')
    expect(await conn.db.select().from(profiles).where(eq(profiles.id, ended))).toEqual([])
    expect(
      await conn.db
        .select({ id: profileMergeRuns.id })
        .from(profileMergeRuns)
        .where(eq(profileMergeRuns.targetProfileId, ended)),
    ).toEqual([])
    const holding = await legacyFamilyChild()
    await rawRun(other, holding, 'previewing')
    expect(await removals.finalize(await operation(holding), ['members'])).toBe('review')
    expect(
      (await conn.db.select({ id: profiles.id }).from(profiles).where(eq(profiles.id, holding)))
        .length,
    ).toBe(1)
  })

  test('H6: a cascata da conta legada apaga as junções terminadas e recusa as que prendem', async () => {
    const first = await legacyFamilyChild()
    const second = await legacyFamilyChild()
    const live = await rawRun(first, second, 'previewing')
    expect(await failure(users.deleteById(adult.id))).toBeInstanceOf(AccountRemovalRequiredError)
    await conn.db
      .update(profileMergeRuns)
      .set({ state: 'expired', reason: 'expired', finishedAt: new Date() })
      .where(eq(profileMergeRuns.id, live))
    await users.deleteById(adult.id)
    expect(
      await conn.db
        .select({ id: profileMergeRuns.id })
        .from(profileMergeRuns)
        .where(eq(profileMergeRuns.id, live)),
    ).toEqual([])
  })
})
