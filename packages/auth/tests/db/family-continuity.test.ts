import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdultRemovalPreflightRequestSchema } from '@sistemazero/core/account-removal'
import {
  LEARNER_REMOVAL_GRACE_MS,
  LEARNER_REMOVAL_REQUIRED_PEERS,
  LearnerRemovalConfirmationRecordSchema,
  learnerRemovalPeerReceiptHash,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import type { ConsentPurpose } from '@sistemazero/core/consents'
import { ValidationError } from '@sistemazero/core/errors'
import {
  AdultLearnerPreferencesSchema,
  FAMILY_CONTINUITY_POLICY_VERSION,
  FAMILY_DEPENDENCY_FACTS_PATH,
  FamilyContinuityClaimCommandSchema,
  FamilyContinuityDirectoryPageSchema,
  FamilyDependencyFactsSchema,
  familyContinuityMilestones,
} from '@sistemazero/core/family-continuity'
import { VerifiedActorSchema } from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import {
  OWNED_LEARNING_PROFILE_PATH,
  OwnedLearningProfileRequestSchema,
  OwnedLearningProfileScopeSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, eq, sql } from 'drizzle-orm'
import { Elysia } from 'elysia'
import { ConsentService } from '../../src/application/consents/consent.service'
import { codeMatchesHash } from '../../src/application/otp/otp-code'
import { FamilyContinuityService } from '../../src/application/profiles/family-continuity.service'
import {
  AccountRemovalRequiredError,
  FamilyAuthorityUnavailableError,
} from '../../src/domain/family/family.errors'
import { StudyAuthorityUnavailableError } from '../../src/domain/study-access/errors'
import { AdultRemovalSoleGuardianError } from '../../src/domain/user/adult-removal-case.errors'
import { DrizzleAccessIdentityRepository } from '../../src/infrastructure/persistence/drizzle/access-identity.repository'
import { DrizzleAdultRemovalCaseRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-case.repository'
import { DrizzleAdultRemovalOperationRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-operation.repository'
import { DrizzleAdultRemovalPreflightRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-preflight.repository'
import { DrizzleAdultRemovalSoleGuardianCheck } from '../../src/infrastructure/persistence/drizzle/adult-removal-sole-guardian'
import { readAuthSnapshot } from '../../src/infrastructure/persistence/drizzle/auth-read-snapshot'
import { DrizzleConsentRepository } from '../../src/infrastructure/persistence/drizzle/consent.repository'
import { DrizzleConsentPolicyRepository } from '../../src/infrastructure/persistence/drizzle/consent-policy.repository'
import { DrizzleFamilyContinuityRepository } from '../../src/infrastructure/persistence/drizzle/family-continuity.repository'
import { DrizzleFamilyDependencyFactsRepository } from '../../src/infrastructure/persistence/drizzle/family-dependency-facts.repository'
import { DrizzleGuardianAuthorizationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-authorization.repository'
import { DrizzleLearnerLegacyAccessOriginV2Repository } from '../../src/infrastructure/persistence/drizzle/learner-legacy-access-origin-v2.repository'
import { DrizzleLearnerProfileRepository } from '../../src/infrastructure/persistence/drizzle/learner-profile.repository'
import { DrizzleLearnerRemovalRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal.repository'
import { DrizzleLearnerStorageRepository } from '../../src/infrastructure/persistence/drizzle/learner-storage.repository'
import { DrizzleOwnedLearningProfileRepository } from '../../src/infrastructure/persistence/drizzle/owned-learning-profile.repository'
import { DrizzleProfileRepository } from '../../src/infrastructure/persistence/drizzle/profile.repository'
import { DrizzleProfileAdministrationRepository } from '../../src/infrastructure/persistence/drizzle/profile-administration.repository'
import { DrizzleProfileAdultNoticeRepository } from '../../src/infrastructure/persistence/drizzle/profile-adult-notice.repository'
import {
  consentPolicies,
  familyAccounts,
  guardianAuthorities,
  learnerRemovalOperations,
  otpCodes,
  profileAdultDelegations,
  profileAdultOwners,
  profileConsentDecisions,
  profileContinuityInvitations,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  refreshTokens,
  studyCodes,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudyAccessRepository } from '../../src/infrastructure/persistence/drizzle/study-access.repository'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import {
  familyContinuityRemovalRoutes,
  familyContinuityRoutes,
} from '../../src/interfaces/http/routes/family-continuity.routes'
import { familyDependencyFactsRoutes } from '../../src/interfaces/http/routes/family-dependency-facts.routes'
import { ownedLearningProfileRoutes } from '../../src/interfaces/http/routes/owned-learning-profile.routes'
import { silentLogger } from '../fakes/in-memory'
import { familyShowcaseAuthFixture } from '../support/family-showcase-v2-fixture'

const url = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !url)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL obrigatória.')
if (url) {
  const target = new URL(url)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(target.pathname)
  )
    throw new Error('Apenas banco descartável Auth de QA.')
}

async function rejectionOf(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action()
  } catch (error) {
    return error
  }
  throw new Error('A operação deveria ter sido recusada.')
}

describe.skipIf(!url)(
  'continuidade: vínculo próprio, contato e delegação no PostgreSQL real',
  () => {
    let fixture: Awaited<ReturnType<typeof familyShowcaseAuthFixture>>
    beforeAll(async () => {
      if (!url) throw new Error('URL ausente.')
      fixture = await familyShowcaseAuthFixture(url)
    }, 30_000)
    afterAll(async () => {
      await fixture?.close()
    })

    test('relógio civil parado não prolonga o snapshot Auth além dos2s originais', async () => {
      const at = new Date()
      expect(
        await rejectionOf(() =>
          readAuthSnapshot(
            fixture.connection.db,
            () => at,
            async (tx) => {
              await tx.execute(sql`select 1`)
              // Espera real fora de uma instrução: statement_timeout não mede esse intervalo.
              await new Promise((resolve) => setTimeout(resolve, 2100))
              return 'snapshot fora da janela'
            },
          ),
        ),
      ).toBeInstanceOf(FamilyAuthorityUnavailableError)
    })

    test('armazenamento não renova o prazo original enquanto espera a fonte de suporte', async () => {
      const parent = await fixture.session(),
        operator = await fixture.account(),
        profile = await fixture.guarded(parent.userId),
        db = fixture.connection.db
      await db
        .update(profiles)
        .set({ birthDate: `${new Date().getUTCFullYear() - 10}-01-01` })
        .where(eq(profiles.id, profile.id))
      await db
        .update(refreshTokenFamilies)
        .set({
          kidsContext: { kind: 'support', sessionId: parent.sessionId },
          impersonatorUserId: operator.id,
          impersonationWritable: false,
        })
        .where(eq(refreshTokenFamilies.id, parent.sessionId))
      const at = new Date(),
        actor = { userId: parent.userId, profileId: profile.id, sessionId: parent.sessionId }
      let delay = false,
        calls = 0
      // Só o transporte da fonte de suporte é controlado; sessão, perfil, guarda e SQL são reais.
      const storage = new DrizzleLearnerStorageRepository(db, () => at, {
        async validateSession(claim, accountId, profileId, operatorId) {
          expect(claim).toEqual({ kind: 'support', sessionId: parent.sessionId })
          expect([accountId, profileId, operatorId]).toEqual([
            parent.userId,
            profile.id,
            operator.id,
          ])
          calls++
          if (delay) await Bun.sleep(2_100)
          return true
        },
      })
      expect(await storage.read(actor)).toMatchObject({
        state: 'resolved',
        identity: { profileId: profile.id, creatorAccountSnapshotId: profile.creator.id },
      })
      delay = true
      expect(await rejectionOf(() => storage.read(actor))).toBeInstanceOf(
        StudyAuthorityUnavailableError,
      )
      expect(calls).toBe(2)
    })

    async function setup() {
      const parent = await fixture.session()
      const owner = await fixture.session()
      const profile = await fixture.guarded(parent.userId)
      const birthDate = `${new Date().getUTCFullYear() - 20}-01-01`
      await fixture.connection.db
        .update(profiles)
        .set({ birthDate })
        .where(eq(profiles.id, profile.id))
      const repository = new DrizzleFamilyContinuityRepository(
        fixture.connection.db,
        () => new Date(),
        { maxAttempts: 5, matches: codeMatchesHash },
      )
      const command = {
        requestId: randomUUID(),
        profileId: profile.id,
        recipientEmail: owner.user.email,
      }
      const invitation = await repository.invite(parent, command)
      if (!invitation.token) throw new Error('Convite sintético sem segredo inicial.')
      const claim = FamilyContinuityClaimCommandSchema.parse({
        token: invitation.token,
        code: '012345',
        policyVersion: FAMILY_CONTINUITY_POLICY_VERSION,
        acknowledgeOwnProfile: true,
      })
      const otpId = randomUUID()
      await fixture.connection.db.insert(otpCodes).values({
        id: otpId,
        userId: owner.userId,
        purpose: 'step_up',
        codeHash: sha256Hex(claim.code),
        expiresAt: new Date(Date.now() + 600_000),
      })
      return { parent, owner, profile, repository, command, invitation, claim, otpId, birthDate }
    }

    test('nome privado do certificado exige titularidade regular e pedido explícito sem trocar a autoria original', async () => {
      const s = await setup(),
        db = fixture.connection.db,
        reader = new DrizzleOwnedLearningProfileRepository(db, () => new Date()),
        request = OwnedLearningProfileRequestSchema.parse({
          purpose: 'own_learning_profile',
          actor: { userId: s.owner.userId, sessionId: s.owner.sessionId, profileId: s.profile.id },
        })
      expect(await s.repository.claim(s.owner, s.claim)).toMatchObject({ kind: 'claimed' })
      await db
        .update(profiles)
        .set({
          name: 'Nome confirmado do perfil original',
          publicNickname: 'Apelido público',
          identityConfirmedAt: new Date(),
        })
        .where(eq(profiles.id, s.profile.id))
      const ordinary = await reader.read(request)
      expect(ordinary.state).toBe('resolved')
      expect(ordinary).not.toHaveProperty('certificateIdentity')
      const proof = await reader.read({ ...request, includeCertificateIdentity: true })
      expect(proof).toMatchObject({
        state: 'resolved',
        identity: { profileId: s.profile.id, creatorAccountSnapshotId: s.profile.creator.id },
        session: { accountId: s.owner.userId },
        certificateIdentity: { fullName: 'Nome confirmado do perfil original', confirmed: true },
      })
      const denied = await reader.read({
        ...request,
        includeCertificateIdentity: true,
        actor: { ...request.actor, userId: s.parent.userId, sessionId: s.parent.sessionId },
      })
      expect(denied.state).toBe('denied')
      expect(denied).not.toHaveProperty('certificateIdentity')
      await db
        .update(profiles)
        .set({ identityConfirmedAt: null })
        .where(eq(profiles.id, s.profile.id))
      expect(await reader.read({ ...request, includeCertificateIdentity: true })).toMatchObject({
        state: 'resolved',
        certificateIdentity: { fullName: 'Nome confirmado do perfil original', confirmed: false },
      })
    })

    test('a sessão regular do titular resolve o perfil original após os25 sem guarda infantil ou troca de autoria', async () => {
      const s = await setup(),
        db = fixture.connection.db
      const reader = new DrizzleOwnedLearningProfileRepository(db, () => new Date())
      const request = OwnedLearningProfileRequestSchema.parse({
        purpose: 'own_learning_profile',
        actor: { userId: s.owner.userId, sessionId: s.owner.sessionId, profileId: s.profile.id },
      })
      expect((await reader.read(request)).state).toBe('denied')
      expect(await s.repository.claim(s.owner, s.claim)).toMatchObject({ kind: 'claimed' })
      await db
        .update(profiles)
        .set({
          birthDate: `${new Date().getUTCFullYear() - 26}-01-01`,
          ageVersion: 8,
        })
        .where(eq(profiles.id, s.profile.id))
      await db
        .update(profileGuardians)
        .set({ state: 'revoked', endsAt: new Date() })
        .where(eq(profileGuardians.profileId, s.profile.id))
      const proof = OwnedLearningProfileScopeSchema.parse(await reader.read(request))
      expect(proof.state).toBe('resolved')
      if (proof.state !== 'resolved') throw new Error('Titular sintético não resolvido.')
      expect(proof.identity).toEqual({
        kind: 'learner_profile',
        profileId: s.profile.id,
        creatorAccountSnapshotId: s.profile.creator.id,
      })
      expect(proof.identity.creatorAccountSnapshotId).not.toBe(s.owner.userId)
      expect(proof.identity.creatorAccountSnapshotId).not.toBe(s.parent.userId)
      expect(proof.session.accountId).toBe(s.owner.userId)
      expect(proof.session).not.toHaveProperty('familyMembership')
      const financial = await reader.read({ ...request, includeFamilyMembership: true })
      expect(financial).toMatchObject({
        state: 'resolved',
        session: {
          familyMembership: {
            source: 'auth-family-adult-membership-v1',
            accountId: s.owner.userId,
          },
        },
      })
      if (financial.state !== 'resolved' || !financial.session.familyMembership)
        throw new Error('Fato financeiro próprio ausente.')
      if (proof.familyDependency.state === 'known')
        expect(
          financial.session.familyMembership.memberships.map((member) => member.familyId),
        ).not.toContain(proof.familyDependency.familyId)
      expect(proof.profileAgeVersion).toBe(8)
      expect(proof.ownershipVersion).toBe(1)
      expect(proof.session.validUntil).toBe(proof.validUntil)
      expect(Date.parse(proof.validUntil) - Date.parse(proof.checkedAt)).toBeLessThanOrEqual(2000)
      const before = await db.select().from(profiles).where(eq(profiles.id, s.profile.id))
      expect(
        (
          await reader.read({
            ...request,
            actor: { ...request.actor, userId: s.parent.userId, sessionId: s.parent.sessionId },
          })
        ).state,
      ).toBe('denied')
      expect(
        (await reader.read({ ...request, actor: { ...request.actor, profileId: randomUUID() } }))
          .state,
      ).toBe('denied')
      await db
        .update(profileAdultOwners)
        .set({ version: 2 })
        .where(eq(profileAdultOwners.profileId, s.profile.id))
      expect(await reader.read(request)).toMatchObject({ state: 'resolved', ownershipVersion: 2 })
      expect(await db.select().from(profiles).where(eq(profiles.id, s.profile.id))).toEqual(before)
      await db
        .update(profiles)
        .set({ birthDate: `${new Date().getUTCFullYear() - 17}-01-01`, ageVersion: 9 })
        .where(eq(profiles.id, s.profile.id))
      expect((await reader.read(request)).state).toBe('denied')
      await db.update(profiles).set({ birthDate: null }).where(eq(profiles.id, s.profile.id))
      expect((await reader.read(request)).state).toBe('denied')
      await db
        .update(profiles)
        .set({ birthDate: s.birthDate, ageVersion: 10, status: 'archived' })
        .where(eq(profiles.id, s.profile.id))
      expect((await reader.read(request)).state).toBe('denied')
      await db.update(profiles).set({ status: 'active' }).where(eq(profiles.id, s.profile.id))
      await db
        .update(refreshTokens)
        .set({ activeProfileId: s.profile.id })
        .where(eq(refreshTokens.familyId, s.owner.sessionId))
      expect((await reader.read(request)).state).toBe('denied')
      await db
        .update(refreshTokens)
        .set({ activeProfileId: null })
        .where(eq(refreshTokens.familyId, s.owner.sessionId))
      await db
        .update(refreshTokenFamilies)
        .set({ impersonatorUserId: s.parent.userId })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect((await reader.read(request)).state).toBe('denied')
      await db
        .update(refreshTokenFamilies)
        .set({ impersonatorUserId: null, desktopContext: sql`'{}'::jsonb` })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect((await reader.read(request)).state).toBe('denied')
      await db
        .update(refreshTokenFamilies)
        .set({ desktopContext: null, app: 'escola' })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect((await reader.read(request)).state).toBe('denied')
      await db
        .update(refreshTokenFamilies)
        .set({ app: 'familia' })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect((await reader.read(request)).state).toBe('resolved')
      await db
        .update(refreshTokenFamilies)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect((await reader.read(request)).state).toBe('denied')
    })

    test('a autoridade do perfil próprio exige consumidor de identidade e origem privada', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const reader = new DrizzleOwnedLearningProfileRepository(
        fixture.connection.db,
        () => new Date(),
      )
      const app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger: silentLogger })
          set.status = result.status
          return result.body
        })
        .use(ownedLearningProfileRoutes({ reader, internalToken: 'synthetic-owned-profile-token' }))
      const request = OwnedLearningProfileRequestSchema.parse({
        purpose: 'own_learning_profile',
        actor: {
          userId: s.owner.userId,
          sessionId: s.owner.sessionId,
          profileId: s.profile.id,
        },
      })
      const send = (headers: Record<string, string>) =>
        app.handle(
          new Request(`http://localhost${OWNED_LEARNING_PROFILE_PATH}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(request),
          }),
        )
      const valid = {
        'x-internal-token': 'synthetic-owned-profile-token',
        'x-consumer-id': 'members',
      }
      const response = await send(valid)
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      expect(OwnedLearningProfileScopeSchema.parse(await response.json()).state).toBe('resolved')
      expect((await send({ ...valid, 'x-consumer-id': 'hub' })).status).toBe(200)
      for (const headers of [
        {},
        { ...valid, 'x-consumer-id': 'familia' },
        { ...valid, authorization: 'Bearer synthetic-browser-token' },
        { ...valid, 'x-auth-user-id': s.owner.userId },
      ])
        expect((await send(headers)).status).toBe(401)
    })

    test('o marco financeiro é factual e em lote, independente de guarda/delegação e sem apagar histórico aos25', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const db = fixture.connection.db,
        birthDate = `${new Date().getUTCFullYear() + 1 - 25}-01-01`,
        boundary = familyContinuityMilestones(birthDate)!.dependentUntil,
        absent = randomUUID()
      await db.update(profiles).set({ birthDate }).where(eq(profiles.id, s.profile.id))
      await db
        .update(profileGuardians)
        .set({ state: 'revoked', endsAt: new Date() })
        .where(eq(profileGuardians.profileId, s.profile.id))
      const readAt = (now: Date) => {
        const request = {
          purpose: 'family_dependency_facts_v1',
          profileIds: [s.profile.id, absent],
          window: {
            checkedAt: now.toISOString(),
            validUntil: new Date(now.getTime() + 1500).toISOString(),
          },
        }
        return new DrizzleFamilyDependencyFactsRepository(db, () => now).read(request)
      }
      const before = await readAt(new Date(Date.parse(boundary) - 500)),
        after = await readAt(new Date(boundary)),
        [profile] = await db.select().from(profiles).where(eq(profiles.id, s.profile.id))
      if (!profile?.familyId) throw new Error('Família sintética ausente.')
      expect(before.records).toEqual([
        {
          state: 'known',
          profileId: s.profile.id,
          familyId: profile.familyId,
          profileAgeVersion: profile.ageVersion,
          dependentUntil: boundary,
        },
        { state: 'unknown', profileId: absent },
      ])
      expect(after.records).toEqual(before.records)
      expect(after.checkedAt).toBe(boundary)
      // O provisionamento precisa do marco antes de admitir. Ler o fato nunca conclui a admissão.
      await db
        .update(profiles)
        .set({ admissionState: 'pending' })
        .where(eq(profiles.id, s.profile.id))
      expect((await readAt(new Date(boundary))).records).toEqual(before.records)
      const [pending] = await db.select().from(profiles).where(eq(profiles.id, s.profile.id))
      expect(pending?.admissionState).toBe('pending')
      await db
        .update(profiles)
        .set({ admissionState: 'ready' })
        .where(eq(profiles.id, s.profile.id))
      expect(profile?.accountUserId).toBe(s.profile.creator.id)
      expect(profile?.status).toBe('active')
      expect(
        await db
          .select()
          .from(profileAdultOwners)
          .where(eq(profileAdultOwners.profileId, s.profile.id)),
      ).toHaveLength(1)
      await db.update(profiles).set({ birthDate: null }).where(eq(profiles.id, s.profile.id))
      expect((await readAt(new Date(boundary))).records).toEqual([
        { state: 'unknown', profileId: s.profile.id },
        { state: 'unknown', profileId: absent },
      ])
    })

    test('a fonte financeira mantém a janela original até o commit e recusa origem humana ou outro consumidor', async () => {
      const s = await setup(),
        db = fixture.connection.db,
        now = new Date(),
        internalToken = 'qa-dependency-facts-only',
        request = {
          purpose: 'family_dependency_facts_v1',
          profileIds: [s.profile.id],
          window: {
            checkedAt: now.toISOString(),
            validUntil: new Date(now.getTime() + 1500).toISOString(),
          },
        }
      const reader = new DrizzleFamilyDependencyFactsRepository(db, () => now)
      const app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger: silentLogger })
          set.status = result.status
          return result.body
        })
        .use(familyDependencyFactsRoutes({ reader, internalToken }))
      const send = (headers: Record<string, string>, body: unknown = request) =>
        app.handle(
          new Request(`http://localhost${FAMILY_DEPENDENCY_FACTS_PATH}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            body: JSON.stringify(body),
          }),
        )
      const trusted = { 'x-internal-token': internalToken, 'x-consumer-id': 'members' }
      const result = await send(trusted)
      expect(result.status).toBe(200)
      expect(result.headers.get('cache-control')).toBe('private, no-store')
      expect(FamilyDependencyFactsSchema.parse(await result.json()).records).toMatchObject([
        { profileId: s.profile.id, state: 'known' },
      ])
      for (const headers of [
        { 'x-consumer-id': 'members' },
        { ...trusted, 'x-consumer-id': 'funnel' },
        { ...trusted, authorization: 'Bearer synthetic' },
        { ...trusted, 'x-auth-user-id': s.owner.userId },
      ])
        expect((await send(headers)).status).toBe(401)
      expect((await send(trusted, { ...request, profileIds: [] })).status).toBe(400)
      expect(
        await rejectionOf(() =>
          new DrizzleFamilyDependencyFactsRepository(db, () => new Date(now.getTime() + 1500)).read(
            request,
          ),
        ),
      ).toBeInstanceOf(FamilyAuthorityUnavailableError)
      let calls = 0
      expect(
        await rejectionOf(() =>
          new DrizzleFamilyDependencyFactsRepository(
            db,
            () => new Date(now.getTime() + (++calls >= 7 ? 1500 : 0)),
          ).read(request),
        ),
      ).toBeInstanceOf(FamilyAuthorityUnavailableError)
    })

    test('o titular pede e cancela a própria exclusão; o mesmo trabalhador espera sete dias e preserva os demais sujeitos', async () => {
      const s = await setup(),
        db = fixture.connection.db
      await s.repository.claim(s.owner, s.claim)
      const owner = { userId: s.owner.userId, sessionId: s.owner.sessionId }
      const administrator = await fixture.session()
      await db.update(users).set({ role: 'superadmin' }).where(eq(users.id, administrator.userId))
      const actor = { userId: administrator.userId, sessionId: administrator.sessionId }
      const preflight = new DrizzleAdultRemovalPreflightRepository(db, () => new Date())
      const preflightRequest = AdultRemovalPreflightRequestSchema.parse({
        purpose: 'adult_removal_preflight',
        actor,
        target: { kind: 'adult_account', accountId: s.owner.userId },
      })
      const inventory = await preflight.read(preflightRequest)
      expect(inventory.facts.profiles.total).toBe(1)
      expect(inventory.facts.profiles.items).toMatchObject([
        {
          profileId: s.profile.id,
          relations: { historicalCreator: false, guardianshipHistory: false },
          adultOwnership: { userId: s.owner.userId, version: 1 },
        },
      ])
      const cases = new DrizzleAdultRemovalCaseRepository(db, () => new Date())
      const operations = new DrizzleAdultRemovalOperationRepository(db, () => new Date())
      const capture = async () => {
        const account = (await preflight.read(preflightRequest)).facts.account
        if (!account) throw new Error('Conta sintética ausente.')
        return cases.capture({
          actor,
          command: {
            id: randomUUID(),
            target: preflightRequest.target,
            expectedAccountVersion: account.version,
            expectedAccountCreatedAt: account.createdAt,
            reason: 'Solicitação sintética da remoção do login do titular.',
          },
        })
      }
      const confirm = (captured: Awaited<ReturnType<typeof capture>>) =>
        operations.confirm({
          actor,
          command: {
            operationId: randomUUID(),
            caseId: captured.id,
            target: preflightRequest.target,
            expectedCaptureHash: captured.captureHash,
            expectedScopeHash: captured.scopeHash,
            reason: 'Confirmação sintética de remoção do login após o histórico próprio.',
          },
        })
      expect(await rejectionOf(async () => confirm(await capture()))).toMatchObject({
        code: 'ADULT_REMOVAL_OWN_PROFILE_PENDING',
      })
      expect((await new DrizzleUserRepository(db).findById(s.owner.userId))?.isActive()).toBe(true)
      const parent = VerifiedActorSchema.parse({
        actorId: s.parent.userId,
        sessionId: s.parent.sessionId,
        familyId: null,
        kind: 'adult',
        effectiveProfileId: null,
        supportCaseId: null,
        authorizationVersion: 1,
      })
      const repository = new DrizzleLearnerRemovalRepository(db)
      const firstId = randomUUID()
      const first = await repository.requestOwn(owner, s.profile.id, firstId)
      expect(first.state).toBe('scheduled')
      expect(await repository.requestOwn(owner, s.profile.id, firstId)).toEqual(first)
      expect(await repository.readOwn(owner, s.profile.id)).toEqual(first)
      expect(
        await rejectionOf(() =>
          repository.readOwn(
            { userId: s.parent.userId, sessionId: s.parent.sessionId },
            s.profile.id,
          ),
        ),
      ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
      expect(
        await rejectionOf(() => repository.cancel(parent, s.profile.id, firstId)),
      ).toMatchObject({ code: 'LEARNER_REMOVAL_PRINCIPAL_REQUIRED' })
      expect(await repository.claimDue(20)).toEqual([])
      expect((await new DrizzleProfileRepository(db).findById(s.profile.id))?.status).toBe(
        'archived',
      )
      expect((await repository.cancelOwn(owner, s.profile.id, firstId)).state).toBe('cancelled')
      expect((await new DrizzleProfileRepository(db).findById(s.profile.id))?.status).toBe('active')
      const second = await repository.requestOwn(owner, s.profile.id, randomUUID())
      const [operation] = await db
        .select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, second.operationId))
      expect(operation?.confirmationRecord.author).toEqual({
        kind: 'adult_learner',
        ownershipVersion: 1,
      })
      expect(operation?.requestedBy).toBe(s.owner.userId)
      if (second.state !== 'scheduled')
        throw new Error('A confirmação própria precisa iniciar o prazo real.')
      const workerAt = new Date(Date.parse(second.eraseAfter) + 1)
      const worker = new DrizzleLearnerRemovalRepository(db, () => workerAt)
      expect(await worker.claimDue(20)).toMatchObject([
        { operationId: second.operationId, profileId: s.profile.id },
      ])
      const purpose = await worker.purpose({
        purpose: 'learner_removal_purpose_v1',
        operationId: second.operationId,
        target: second.target,
      })
      expect(purpose.confirmation?.record.author).toEqual({
        kind: 'adult_learner',
        ownershipVersion: 1,
      })
      // Recibos sintéticos qualificam só a finalização Auth desta fixture, sem chamar serviços reais.
      if (!operation) throw new Error('Operação sintética ausente.')
      for (const namespace of LEARNER_REMOVAL_REQUIRED_PEERS) {
        const receipt = {
          namespace,
          operationId: second.operationId,
          target: second.target,
          state: 'peer_purged' as const,
          purposeHash: operation.purposeHash,
          policy: 'synthetic-auth-fixture-v1',
          completedAt: workerAt.toISOString(),
          deleted: {},
          queued: {},
          retained: {},
        }
        await worker.recordReceipt(second.operationId, {
          ...receipt,
          receiptHash: learnerRemovalPeerReceiptHash(receipt),
        })
      }
      expect(await worker.finalize(second.operationId, LEARNER_REMOVAL_REQUIRED_PEERS)).toBe(
        'finalized',
      )
      expect(await db.select().from(profiles).where(eq(profiles.id, s.profile.id))).toHaveLength(0)
      expect(
        await db
          .select()
          .from(profileAdultOwners)
          .where(eq(profileAdultOwners.profileId, s.profile.id)),
      ).toHaveLength(0)
      expect((await new DrizzleUserRepository(db).findById(s.owner.userId))?.isActive()).toBe(true)
      expect((await new DrizzleUserRepository(db).findById(s.parent.userId))?.isActive()).toBe(true)
      expect((await new DrizzleUserRepository(db).findById(s.profile.creator.id))?.isActive()).toBe(
        true,
      )
      expect((await repository.requestOwn(owner, s.profile.id, second.operationId)).state).toBe(
        'finalized',
      )
      expect(await worker.readOwn(owner, s.profile.id)).toMatchObject({
        operationId: second.operationId,
        state: 'finalized',
      })
      expect(
        await rejectionOf(() =>
          worker.readOwn({ userId: s.parent.userId, sessionId: s.parent.sessionId }, s.profile.id),
        ),
      ).toMatchObject({ code: 'PROFILE_NOT_FOUND' })
      await db
        .update(learnerRemovalOperations)
        .set({ purposeHash: 'f'.repeat(64) })
        .where(eq(learnerRemovalOperations.id, second.operationId))
      expect(await rejectionOf(() => worker.readOwn(owner, s.profile.id))).toMatchObject({
        code: 'PROFILE_NOT_FOUND',
      })
      await db
        .update(learnerRemovalOperations)
        .set({ purposeHash: operation.purposeHash })
        .where(eq(learnerRemovalOperations.id, second.operationId))
      await db
        .update(refreshTokenFamilies)
        .set({ app: 'escola' })
        .where(eq(refreshTokenFamilies.id, owner.sessionId))
      expect(await rejectionOf(() => worker.readOwn(owner, s.profile.id))).toBeInstanceOf(
        UnauthorizedError,
      )
      await db
        .update(refreshTokenFamilies)
        .set({ app: 'familia', revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, owner.sessionId))
      expect(await rejectionOf(() => worker.readOwn(owner, s.profile.id))).toBeInstanceOf(
        UnauthorizedError,
      )
      expect((await preflight.read(preflightRequest)).facts.profiles.total).toBe(0)
      expect((await confirm(await capture())).state).toBe('confirmed')
      expect((await new DrizzleUserRepository(db).findById(s.parent.userId))?.isActive()).toBe(true)
    })

    test('o aviso usa responsável nominal e apelido público, sem fallback ao criador ou aviso após titularidade própria', async () => {
      const s = await setup(),
        db = fixture.connection.db,
        notices = new DrizzleProfileAdultNoticeRepository(db)
      const query = { birthDateFrom: s.birthDate, birthDateTo: s.birthDate, limit: 200 }
      await db
        .update(profiles)
        .set({ name: 'Nome Civil Reservado', publicNickname: null })
        .where(eq(profiles.id, s.profile.id))
      const current = async () =>
        (await notices.listCandidates(query)).find((row) => row.profileId === s.profile.id)
      expect(await current()).toMatchObject({
        accountUserId: s.parent.userId,
        guardianEmail: s.parent.user.email,
        profileName: 'Seu familiar',
      })
      await db
        .update(profiles)
        .set({ publicNickname: 'Apelido aprovado' })
        .where(eq(profiles.id, s.profile.id))
      expect((await current())?.profileName).toBe('Apelido aprovado')
      await db
        .update(profileGuardians)
        .set({ state: 'revoked', endsAt: new Date() })
        .where(eq(profileGuardians.profileId, s.profile.id))
      expect(await current()).toBeUndefined()
      await db
        .update(profileGuardians)
        .set({ state: 'active', endsAt: null })
        .where(eq(profileGuardians.profileId, s.profile.id))
      await db.update(users).set({ status: 'blocked' }).where(eq(users.id, s.parent.userId))
      expect(await current()).toBeUndefined()
      await db.update(users).set({ status: 'active' }).where(eq(users.id, s.parent.userId))
      expect(await current()).toBeDefined()
      await s.repository.claim(s.owner, s.claim)
      expect(await current()).toBeUndefined()
    })

    test('diretório nominal pagina sem dados privados, exclui menor e ponte revogada e respeita a janela original', async () => {
      const s = await setup(),
        db = fixture.connection.db
      const otherIds = [randomUUID(), randomUUID()]
      await db.insert(profiles).values([
        ...otherIds.map((id) => ({
          id,
          accountUserId: s.parent.userId,
          name: 'Nome civil reservado',
          publicNickname: `Apelido ${id}`,
          birthDate: s.birthDate,
          admissionState: 'ready' as const,
          createdAt: new Date(),
          updatedAt: new Date(),
        })),
        {
          id: randomUUID(),
          accountUserId: s.parent.userId,
          name: 'Menor reservado',
          birthDate: `${new Date().getUTCFullYear() - 10}-01-01`,
          admissionState: 'ready',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ])
      const ids: string[] = []
      let cursor: string | null = null
      do {
        const page = await s.repository.readDirectory(s.parent, { cursor, limit: 1 })
        expect(page.items.length).toBe(1)
        ids.push(...page.items.map((item) => item.profileId))
        cursor = page.nextCursor
      } while (cursor)
      expect(ids).toEqual([s.profile.id, ...otherIds].sort())
      const stranger = await fixture.session()
      expect(
        (await s.repository.readDirectory(stranger, { cursor: null, limit: 100 })).items,
      ).toEqual([])
      await db
        .update(profileGuardians)
        .set({ state: 'revoked', endsAt: new Date() })
        .where(eq(profileGuardians.profileId, s.profile.id))
      expect(
        (await s.repository.readDirectory(s.parent, { cursor: null, limit: 100 })).items.map(
          (item) => item.profileId,
        ),
      ).not.toContain(s.profile.id)
      const start = Date.now()
      let reads = 0
      const expired = new DrizzleFamilyContinuityRepository(
        db,
        () => new Date(start + (++reads >= 3 ? 2000 : 0)),
        { maxAttempts: 5, matches: codeMatchesHash },
      )
      expect(
        await rejectionOf(() => expired.readDirectory(s.parent, { cursor: null, limit: 100 })),
      ).toBeInstanceOf(FamilyAuthorityUnavailableError)
      await db
        .update(refreshTokenFamilies)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, s.parent.sessionId))
      expect(
        await rejectionOf(() => s.repository.readDirectory(s.parent, { cursor: null, limit: 100 })),
      ).toBeInstanceOf(UnauthorizedError)
    })

    test.each([
      'scheduled',
      'erasing',
    ] as const)('retirar a prova nominal encerra o propósito de exclusão parental em %s', async (state) => {
      const db = fixture.connection.db,
        parent = await fixture.session(),
        child = await fixture.guarded(parent.userId)
      await db.update(profiles).set({ birthDate: '2016-01-01' }).where(eq(profiles.id, child.id))
      await db
        .update(profileGuardians)
        .set({ permissions: ['read_progress', 'manage_consents'] })
        .where(eq(profileGuardians.profileId, child.id))
      const actor = VerifiedActorSchema.parse({
        actorId: parent.userId,
        sessionId: parent.sessionId,
        familyId: null,
        kind: 'adult',
        effectiveProfileId: null,
        supportCaseId: null,
        authorizationVersion: 1,
      })
      const operationId = randomUUID()
      await new DrizzleLearnerRemovalRepository(db).request(actor, child.id, operationId)
      const [operation] = await db
        .select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, operationId))
      if (!operation) throw new Error('Pedido sintético não foi registrado.')
      if (state === 'erasing')
        await db
          .update(learnerRemovalOperations)
          .set({ state })
          .where(eq(learnerRemovalOperations.id, operationId))
      const due = new Date(operation.eraseAfter.getTime() + 1000)
      const proofUntil = new Date(due.getTime() + 500)
      await db
        .update(guardianAuthorities)
        .set({ expiresAt: proofUntil })
        .where(eq(guardianAuthorities.id, child.proof))
      const worker = new DrizzleLearnerRemovalRepository(db, () => due)
      const selection = {
        purpose: 'learner_removal_purpose_v1' as const,
        operationId,
        target: { kind: 'learner_profile' as const, profileId: child.id },
      }
      const before = await worker.purpose(selection)
      expect(before.confirmation?.record.operationId).toBe(operationId)
      expect(before.validUntil).toBe(proofUntil.toISOString())
      await db
        .update(guardianAuthorities)
        .set({ state: 'revoked' })
        .where(eq(guardianAuthorities.id, child.proof))
      expect((await worker.purpose(selection)).confirmation).toBeNull()
      const current = new DrizzleLearnerRemovalRepository(db)
      expect(await rejectionOf(() => current.read(actor, child.id))).toMatchObject({
        code: 'PROFILE_NOT_FOUND',
      })
      expect(
        (await current.listMine(actor)).some((item) => item.removal.operationId === operationId),
      ).toBe(false)
      expect(await rejectionOf(() => current.cancel(actor, child.id, operationId))).toMatchObject({
        code: 'LEARNER_REMOVAL_PRINCIPAL_REQUIRED',
      })
      expect(
        (await (state === 'scheduled' ? current : worker).claimDue(100)).some(
          (item) => item.operationId === operationId,
        ),
      ).toBe(false)
      const [stopped] = await db
        .select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, operationId))
      expect(stopped?.state).toBe(state === 'scheduled' ? 'cancelled' : 'review')
      expect((await new DrizzleProfileRepository(db).findById(child.id))?.status).toBe(
        state === 'scheduled' ? 'active' : 'archived',
      )
    })

    test('a exclusão parental não atravessa os 18: propósito expira no aniversário e pedidos antigos param antes dos pares', async () => {
      const s = await setup(),
        db = fixture.connection.db,
        now = new Date()
      const today = saoPauloDayKey(now)
      const tomorrow = new Date(Date.parse(`${today}T12:00:00Z`) + 86_400_000)
        .toISOString()
        .slice(0, 10)
      const birthday = (day: string) => `${Number(day.slice(0, 4)) - 18}${day.slice(4)}`
      const actor = VerifiedActorSchema.parse({
        actorId: s.parent.userId,
        sessionId: s.parent.sessionId,
        familyId: null,
        kind: 'adult',
        effectiveProfileId: null,
        supportCaseId: null,
        authorizationVersion: 1,
      })
      await db
        .update(profileGuardians)
        .set({ permissions: ['read_progress', 'manage_consents'] })
        .where(eq(profileGuardians.profileId, s.profile.id))
      await db
        .update(profiles)
        .set({ birthDate: birthday(tomorrow) })
        .where(eq(profiles.id, s.profile.id))
      const repository = new DrizzleLearnerRemovalRepository(db)
      const deniedRequest = await rejectionOf(() =>
        repository.request(actor, s.profile.id, randomUUID()),
      )
      expect(deniedRequest).toMatchObject({ code: 'LEARNER_REMOVAL_CONFLICT' })
      expect(
        await db
          .select()
          .from(learnerRemovalOperations)
          .where(eq(learnerRemovalOperations.profileId, s.profile.id)),
      ).toHaveLength(0)
      // Registros sintéticos do formato anterior, em banco descartável: nunca enviados aos pares.
      async function historical(
        profileId: string,
        state: 'scheduled' | 'erasing',
        requestedAt: Date,
      ) {
        const record = LearnerRemovalConfirmationRecordSchema.parse({
          operationId: randomUUID(),
          target: { kind: 'learner_profile', profileId },
          requestedBy: s.parent.userId,
          requestedAt: requestedAt.toISOString(),
          eraseAfter: new Date(requestedAt.getTime() + LEARNER_REMOVAL_GRACE_MS).toISOString(),
        })
        // A prova sintética já existia quando o pedido histórico foi confirmado.
        await db
          .update(guardianAuthorities)
          .set({ assessedAt: requestedAt })
          .where(
            and(
              eq(guardianAuthorities.profileId, profileId),
              eq(guardianAuthorities.userId, s.parent.userId),
            ),
          )
        await db
          .update(profileGuardians)
          .set({ startsAt: requestedAt })
          .where(
            and(
              eq(profileGuardians.profileId, profileId),
              eq(profileGuardians.userId, s.parent.userId),
            ),
          )
        await db.insert(learnerRemovalOperations).values({
          id: record.operationId,
          profileId,
          requestedBy: s.parent.userId,
          state,
          requestedAt,
          eraseAfter: new Date(record.eraseAfter),
          confirmationRecord: record,
          purposeHash: learnerRemovalPurposeHash(record),
        })
        await db.update(profiles).set({ status: 'archived' }).where(eq(profiles.id, profileId))
        return record
      }
      const record = await historical(
        s.profile.id,
        'erasing',
        new Date(now.getTime() - 8 * 86_400_000),
      )
      const boundary = Date.parse(familyContinuityMilestones(birthday(tomorrow))!.autonomyAt)
      const selection = {
        purpose: 'learner_removal_purpose_v1' as const,
        operationId: record.operationId,
        target: record.target,
      }
      const before = await new DrizzleLearnerRemovalRepository(
        db,
        () => new Date(boundary - 500),
      ).purpose(selection)
      expect(before.confirmation?.record.operationId).toBe(record.operationId)
      expect(before.validUntil).toBe(new Date(boundary).toISOString())
      const after = new DrizzleLearnerRemovalRepository(db, () => new Date(boundary))
      expect((await after.purpose(selection)).confirmation).toBeNull()
      expect(await after.claimDue(20)).toEqual([])
      const [partial] = await db
        .select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, record.operationId))
      expect(partial?.state).toBe('review')
      expect((await new DrizzleProfileRepository(db).findById(s.profile.id))?.status).toBe(
        'archived',
      )
      const pending = await fixture.guarded(s.parent.userId)
      await db
        .update(profiles)
        .set({ birthDate: birthday(today) })
        .where(eq(profiles.id, pending.id))
      const unopened = await historical(
        pending.id,
        'scheduled',
        new Date(now.getTime() - 6 * 86_400_000),
      )
      expect(
        (await repository.listMine(actor)).some(
          (entry) => entry.removal.target.profileId === pending.id,
        ),
      ).toBe(false)
      expect(await rejectionOf(() => repository.read(actor, pending.id))).toMatchObject({
        code: 'PROFILE_NOT_FOUND',
      })
      expect(
        await rejectionOf(() => repository.cancel(actor, pending.id, unopened.operationId)),
      ).toMatchObject({ code: 'LEARNER_REMOVAL_PRINCIPAL_REQUIRED' })
      expect(await repository.claimDue(20)).toEqual([])
      const [cancelled] = await db
        .select()
        .from(learnerRemovalOperations)
        .where(eq(learnerRemovalOperations.id, unopened.operationId))
      expect(cancelled).toMatchObject({
        state: 'cancelled',
        cancelledBy: null,
        lastError: 'parental_authority_ended',
      })
      expect((await new DrizzleProfileRepository(db).findById(pending.id))?.status).toBe('active')
    })

    test('titularidade própria impede cascata legada; um filho adulto não é contado como criança sem outro responsável', async () => {
      const s = await setup(),
        db = fixture.connection.db
      const safeguard = new DrizzleAdultRemovalSoleGuardianCheck(db)
      await db
        .update(profiles)
        .set({ birthDate: `${new Date().getUTCFullYear() - 10}-01-01` })
        .where(eq(profiles.id, s.profile.id))
      expect(
        await rejectionOf(() => safeguard.assertNotSoleGuardian(s.parent.userId)),
      ).toBeInstanceOf(AdultRemovalSoleGuardianError)
      await db.update(profiles).set({ birthDate: s.birthDate }).where(eq(profiles.id, s.profile.id))
      await safeguard.assertNotSoleGuardian(s.parent.userId)
      expect(await s.repository.claim(s.owner, s.claim)).toMatchObject({ kind: 'claimed' })
      const usersRepository = new DrizzleUserRepository(db)
      for (const action of [
        () => usersRepository.readDeletionEligibility(s.owner.userId),
        () => usersRepository.prepareDeletion(s.owner.userId),
        () => usersRepository.deleteById(s.owner.userId),
      ])
        expect(await rejectionOf(action)).toBeInstanceOf(AccountRemovalRequiredError)
      expect((await usersRepository.findById(s.owner.userId))?.isActive()).toBe(true)
      expect(await s.repository.readOwn(s.owner)).toMatchObject({ profileId: s.profile.id })
      await safeguard.assertNotSoleGuardian(s.parent.userId)
    })

    test('o titular consente por conta própria e por texto próprio, preservando decisões históricas e a saída aos 25', async () => {
      const s = await setup(),
        db = fixture.connection.db
      const parent = { userId: s.parent.userId, sessionId: s.parent.sessionId }
      const owner = { userId: s.owner.userId, sessionId: s.owner.sessionId }
      const admin = await fixture.session()
      await db.update(users).set({ role: 'admin' }).where(eq(users.id, admin.userId))
      const policies = new DrizzleConsentPolicyRepository(db, () => new Date(), randomUUID)
      async function publish(
        authorKind: 'guardian' | 'adult_learner',
        version: string,
        purpose: ConsentPurpose = 'conversational_ai',
      ) {
        const draft = await policies.createDraft(admin.userId, {
          requestId: randomUUID(),
          purpose,
          contextKind: 'platform',
          authorKind,
          policyVersion: version,
          textVersion: version,
          textBody: `Texto sintético exclusivo de ${authorKind}, ${version}. Não é aprovação comercial.`,
        })
        const inspection = await policies.inspect(admin.userId, draft.policy.id)
        await policies.publish(admin.userId, {
          requestId: randomUUID(),
          policyId: draft.policy.id,
          textSha256: draft.policy.textSha256,
          expectedCurrentPolicyId: inspection.currentPolicyId,
          reviewed: true,
        })
        return draft.policy
      }
      const version = `fixture-${randomUUID()}`
      const parental = await publish('guardian', version)
      const own = await publish('adult_learner', version)
      const consents = new DrizzleConsentRepository(db, () => new Date(), randomUUID)
      const selection = {
        profileId: s.profile.id,
        purpose: 'conversational_ai' as const,
        context: { kind: 'platform' as const },
      }
      const base = {
        ...selection,
        requestId: randomUUID(),
        decision: 'allow' as const,
        expectedSequence: 0,
        replacesDecisionId: null,
        policyId: own.id,
      }
      // Uma negativa efetiva na infância não pode virar um veto parental na vida adulta.
      await db
        .update(profileGuardians)
        .set({ permissions: ['read_progress', 'manage_consents'] })
        .where(
          and(
            eq(profileGuardians.profileId, s.profile.id),
            eq(profileGuardians.userId, s.parent.userId),
          ),
        )
      await db
        .update(profiles)
        .set({ birthDate: `${new Date().getUTCFullYear() - 10}-01-01` })
        .where(eq(profiles.id, s.profile.id))
      const old = await consents.record(parent, {
        ...base,
        decision: 'deny',
        policyId: parental.id,
      })
      await db
        .update(profiles)
        .set({
          birthDate: s.birthDate,
          publicProfileEnabled: true,
          voiceInputEnabled: true,
          voiceInputEnabledAt: new Date(),
        })
        .where(eq(profiles.id, s.profile.id))
      const profileReader = new DrizzleProfileRepository(db)
      expect((await profileReader.findById(s.profile.id))?.toSnapshot()).toMatchObject({
        publicProfileEnabled: false,
        voiceInputEnabled: false,
        voiceInputEnabledAt: null,
      })
      expect(await s.repository.claim(s.owner, s.claim)).toMatchObject({ kind: 'claimed' })
      expect(await consents.current(selection)).toMatchObject({
        state: 'pending',
        decisionRefs: [],
      })
      expect(await rejectionOf(() => consents.record(parent, base))).toBeInstanceOf(Error)
      expect(await rejectionOf(() => consents.recordAsOwner(parent, base))).toBeInstanceOf(Error)
      expect(
        await rejectionOf(() => consents.recordAsOwner(owner, { ...base, policyId: parental.id })),
      ).toBeInstanceOf(Error)
      const allowed = await consents.recordAsOwner(owner, base)
      expect(allowed).toMatchObject({
        userId: s.owner.userId,
        guardianAuthorizationVersion: null,
        authorityDecisionRef: null,
        ownerAuthorizationVersion: 1,
      })
      expect(await consents.recordAsOwner(owner, base)).toEqual(allowed)
      expect(await consents.current(selection)).toMatchObject({
        state: 'allowed',
        decisionRefs: [allowed.id],
      })
      expect(await consents.reviewAsOwner(owner, selection)).toMatchObject({
        ownDecision: { id: allowed.id },
        effective: { state: 'allowed' },
        canAllow: true,
      })
      const [parentPolicy] = await db
        .select()
        .from(consentPolicies)
        .where(eq(consentPolicies.id, parental.id))
      expect(parentPolicy?.state).toBe('published')
      await db
        .update(profileAdultOwners)
        .set({ version: 2 })
        .where(eq(profileAdultOwners.profileId, s.profile.id))
      expect(await consents.current(selection)).toMatchObject({ state: 'pending' })
      const next = await publish('adult_learner', `${version}-2`)
      expect(await consents.current(selection)).toMatchObject({ state: 'pending' })
      expect((await policies.inspect(admin.userId, parental.id)).currentPolicyId).toBe(parental.id)
      const denied = await consents.recordAsOwner(owner, {
        ...base,
        requestId: randomUUID(),
        policyId: next.id,
        decision: 'deny',
        expectedSequence: 1,
        replacesDecisionId: allowed.id,
      })
      expect(await consents.current(selection)).toMatchObject({
        state: 'denied',
        decisionRefs: [denied.id],
      })
      // O próprio histórico continua no Família: o aniversário de 25 não retira a autonomia.
      await db
        .update(profiles)
        .set({ birthDate: `${new Date().getUTCFullYear() - 25}-01-01` })
        .where(eq(profiles.id, s.profile.id))
      const withdrawn = await consents.recordAsOwner(owner, {
        ...base,
        requestId: randomUUID(),
        policyId: next.id,
        decision: 'withdraw',
        expectedSequence: 2,
        replacesDecisionId: denied.id,
      })
      expect(await consents.current(selection)).toMatchObject({ state: 'pending' })
      expect(
        await db
          .select({ id: profileConsentDecisions.id })
          .from(profileConsentDecisions)
          .where(eq(profileConsentDecisions.profileId, s.profile.id)),
      ).toHaveLength(4)
      const [history] = await db
        .select()
        .from(profileConsentDecisions)
        .where(eq(profileConsentDecisions.id, old.id))
      expect(history?.authorKind).toBe('guardian')
      expect(history?.decision).toBe('deny')
      if (!history) throw new Error('Histórico parental sintético ausente.')
      expect(
        await rejectionOf(() =>
          db.insert(profileConsentDecisions).values({
            ...history,
            id: randomUUID(),
            requestId: randomUUID(),
            sequence: 50,
            authorKind: 'adult_learner',
            ownerAuthorizationVersion: 1,
          }),
        ),
      ).toBeInstanceOf(Error)
      expect(withdrawn.decision).toBe('withdraw')
      // A projeção lê o ledger próprio, mesmo quando os indicadores parentais dizem o contrário.
      await db
        .update(profiles)
        .set({ publicProfileEnabled: false, voiceInputEnabled: false, voiceInputEnabledAt: null })
        .where(eq(profiles.id, s.profile.id))
      const socialPolicy = await publish('adult_learner', version, 'social_publication')
      const voicePolicy = await publish('adult_learner', version, 'voice_messages')
      await consents.recordAsOwner(owner, {
        ...base,
        purpose: 'social_publication',
        policyId: socialPolicy.id,
        requestId: randomUUID(),
      })
      const voice = await consents.recordAsOwner(owner, {
        ...base,
        purpose: 'voice_messages',
        policyId: voicePolicy.id,
        requestId: randomUUID(),
      })
      expect((await profileReader.findById(s.profile.id))?.toSnapshot()).toMatchObject({
        publicProfileEnabled: true,
        voiceInputEnabled: true,
        voiceInputEnabledAt: new Date(voice.createdAt),
      })
      await consents.recordAsOwner(owner, {
        ...base,
        purpose: 'voice_messages',
        policyId: voicePolicy.id,
        decision: 'withdraw',
        expectedSequence: 1,
        replacesDecisionId: voice.id,
        requestId: randomUUID(),
      })
      const minor = await fixture.guarded(s.parent.userId)
      await db
        .update(profiles)
        .set({
          birthDate: `${new Date().getUTCFullYear() - 10}-01-01`,
          publicProfileEnabled: true,
          voiceInputEnabled: true,
          voiceInputEnabledAt: new Date(),
        })
        .where(eq(profiles.id, minor.id))
      const bulk = new Map(
        (await profileReader.listActiveByIds([s.profile.id, minor.id])).map((profile) => [
          profile.id,
          profile.toSnapshot(),
        ]),
      )
      expect(bulk.get(s.profile.id)).toMatchObject({
        publicProfileEnabled: true,
        voiceInputEnabled: false,
        voiceInputEnabledAt: null,
      })
      expect(bulk.get(minor.id)).toMatchObject({
        publicProfileEnabled: true,
        voiceInputEnabled: true,
      })
      await policies.withdraw(admin.userId, {
        requestId: randomUUID(),
        policyId: socialPolicy.id,
        textSha256: socialPolicy.textSha256,
        reason: 'text_correction',
      })
      expect((await profileReader.findById(s.profile.id))?.publicProfileEnabled).toBe(false)
      await db
        .update(refreshTokenFamilies)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect(await rejectionOf(() => consents.reviewAsOwner(owner, selection))).toBeInstanceOf(
        UnauthorizedError,
      )
    })

    test('somente o titular nominal com código próprio assume; replay não duplica nem recria o segredo', async () => {
      const s = await setup()
      const stranger = await fixture.session()
      const before = await fixture.connection.db
        .select()
        .from(profiles)
        .where(eq(profiles.id, s.profile.id))
      expect((await s.repository.invite(s.parent, s.command)).token).toBeNull()
      expect(await rejectionOf(() => s.repository.claim(stranger, s.claim))).toBeInstanceOf(
        ValidationError,
      )
      expect(await s.repository.claim(s.owner, { ...s.claim, code: '000000' })).toEqual({
        kind: 'invalid_contact_code',
      })
      const [failedOtp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(failedOtp?.attempts).toBe(1)
      expect(failedOtp?.consumedAt).toBeNull()
      const accepted = await s.repository.claim(s.owner, s.claim)
      expect(accepted).toMatchObject({
        kind: 'claimed',
        ownership: { profileId: s.profile.id, userId: s.owner.userId, version: 1 },
      })
      expect(await s.repository.claim(s.owner, s.claim)).toEqual(accepted)
      expect(await s.repository.readOwn(s.owner)).toEqual(
        accepted.kind === 'claimed' ? accepted.ownership : null,
      )
      expect(await s.repository.readOwn(s.parent)).toBeNull()
      expect(await s.repository.readOwn(stranger)).toBeNull()
      expect(
        await fixture.connection.db.select().from(profiles).where(eq(profiles.id, s.profile.id)),
      ).toEqual(before)
      const owners = await fixture.connection.db
        .select()
        .from(profileAdultOwners)
        .where(eq(profileAdultOwners.profileId, s.profile.id))
      expect(owners.length).toBe(1)
      const [otp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(otp?.consumedAt instanceof Date).toBe(true)
      const [invitation] = await fixture.connection.db
        .select()
        .from(profileContinuityInvitations)
        .where(eq(profileContinuityInvitations.id, s.command.requestId))
      expect(invitation?.recipientEmail).toBeNull()
      expect(
        await fixture.connection.db
          .select()
          .from(profileAdultDelegations)
          .where(eq(profileAdultDelegations.profileId, s.profile.id)),
      ).toEqual([])
      await fixture.connection.db
        .update(refreshTokenFamilies)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect(await rejectionOf(() => s.repository.readOwn(s.owner))).toBeInstanceOf(
        UnauthorizedError,
      )
    })

    test('tentativas erradas são confirmadas, travam o código e nunca criam titularidade', async () => {
      const s = await setup()
      for (let attempt = 0; attempt < 5; attempt++)
        expect(await s.repository.claim(s.owner, { ...s.claim, code: '000000' })).toEqual({
          kind: 'invalid_contact_code',
        })
      expect(await s.repository.claim(s.owner, s.claim)).toEqual({ kind: 'invalid_contact_code' })
      const [otp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(otp?.attempts).toBe(5)
      expect(otp?.consumedAt instanceof Date).toBe(true)
      expect(
        await fixture.connection.db
          .select()
          .from(profileAdultOwners)
          .where(eq(profileAdultOwners.profileId, s.profile.id)),
      ).toEqual([])
    })

    test('HTTP real exige origem e Bearer próprios; o titular descobre o mesmo perfil sem expô-lo ao responsável', async () => {
      const s = await setup()
      const internalToken = 'origem-sintetica-continuidade'
      const service = new FamilyContinuityService(
        s.repository,
        new DrizzleStudyAccessRepository(fixture.connection.db),
      )
      const app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger: silentLogger })
          set.status = result.status
          return result.body
        })
        .use(
          familyContinuityRoutes({
            service,
            consents: new ConsentService(
              new DrizzleConsentRepository(fixture.connection.db, () => new Date(), randomUUID),
            ),
            tokenIssuer: fixture.tokenIssuer,
            internalToken,
          }),
        )
        .use(
          familyContinuityRemovalRoutes({
            removal: new DrizzleLearnerRemovalRepository(fixture.connection.db),
            tokenIssuer: fixture.tokenIssuer,
            internalToken,
          }),
        )
      const call = (path: string, headers: Record<string, string>, body?: unknown) =>
        app.handle(
          new Request(`http://auth.local/auth/family-continuity/${path}`, {
            method: body === undefined ? 'GET' : 'POST',
            headers: { 'content-type': 'application/json', ...headers },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          }),
        )
      const ownHeaders = {
        authorization: `Bearer ${s.owner.tokens.accessToken}`,
        'x-internal-token': internalToken,
      }
      const parentHeaders = {
        authorization: `Bearer ${s.parent.tokens.accessToken}`,
        'x-internal-token': internalToken,
      }
      const directory = await call('directory', parentHeaders)
      expect(directory.status).toBe(200)
      expect(directory.headers.get('cache-control')).toBe('private, no-store')
      const directoryBody = FamilyContinuityDirectoryPageSchema.parse(await directory.json())
      expect(directoryBody).toMatchObject({
        items: [
          {
            profileId: s.profile.id,
            label: 'Perfil familiar',
            invitation: { requestId: s.command.requestId, canWithdraw: true },
          },
        ],
        nextCursor: null,
      })
      const directoryItem = directoryBody.items[0]
      if (!directoryItem?.invitation) throw new Error('Convite nominal sintético ausente.')
      expect(directoryItem).not.toHaveProperty('birthDate')
      expect(directoryItem).not.toHaveProperty('recipientEmail')
      expect(directoryItem.invitation).not.toHaveProperty('token')
      expect(await (await call('directory', ownHeaders)).json()).toMatchObject({ items: [] })
      expect((await call('directory?limit=101', parentHeaders)).status).toBe(400)
      expect((await call('directory', { authorization: parentHeaders.authorization })).status).toBe(
        401,
      )
      expect(
        (await call('own', { 'x-internal-token': internalToken, 'x-auth-user-id': s.owner.userId }))
          .status,
      ).toBe(401)
      expect((await call('own', { authorization: ownHeaders.authorization })).status).toBe(401)
      const preview = await call('preview', ownHeaders, { token: s.claim.token })
      expect(preview.status).toBe(200)
      expect(preview.headers.get('cache-control')).toBe('private, no-store')
      expect(await preview.json()).toEqual({
        state: 'pending',
        profileId: s.profile.id,
        label: 'Perfil de aprendizagem',
        confirmedBy: s.parent.user.firstName,
        expiresAt: expect.any(String),
      })
      expect((await call('preview', parentHeaders, { token: s.claim.token })).status).toBe(400)
      expect(
        (await call('preview', ownHeaders, { token: s.claim.token, userId: s.owner.userId }))
          .status,
      ).toBe(400)
      expect((await call('claim', ownHeaders, { ...s.claim, userId: s.owner.userId })).status).toBe(
        400,
      )
      const [otp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(otp?.consumedAt).toBeNull()
      const confirmed = await call('claim', ownHeaders, s.claim)
      expect(confirmed.status).toBe(200)
      expect(confirmed.headers.get('cache-control')).toBe('private, no-store')
      expect(await confirmed.json()).toMatchObject({
        profileId: s.profile.id,
        userId: s.owner.userId,
      })
      expect(await (await call('own', ownHeaders)).json()).toMatchObject({
        ownership: { profileId: s.profile.id, userId: s.owner.userId },
      })
      expect(await (await call('own', parentHeaders)).json()).toEqual({ ownership: null })
      const preferencesPath = `profiles/${s.profile.id}/preferences`
      const preferences = await call(preferencesPath, ownHeaders)
      expect(preferences.status).toBe(200)
      expect(preferences.headers.get('cache-control')).toBe('private, no-store')
      expect(AdultLearnerPreferencesSchema.parse(await preferences.json()).ownership).toMatchObject(
        { profileId: s.profile.id, userId: s.owner.userId },
      )
      expect((await call(preferencesPath, parentHeaders)).status).toBe(400)
      expect(
        (await call(preferencesPath, { authorization: ownHeaders.authorization })).status,
      ).toBe(401)
      expect((await call(`${preferencesPath}?limit=101`, ownHeaders)).status).toBe(400)
      expect(
        await (await call('preview', ownHeaders, { token: s.claim.token })).json(),
      ).toMatchObject({
        state: 'completed',
        ownership: { profileId: s.profile.id, userId: s.owner.userId },
      })
      expect(await (await call('directory', parentHeaders)).json()).toMatchObject({ items: [] })
      const selection = {
        profileId: s.profile.id,
        purpose: 'conversational_ai',
        context: { kind: 'platform' },
      }
      const review = await call('consents/review', ownHeaders, selection)
      expect(review.status).toBe(200)
      expect(review.headers.get('cache-control')).toBe('private, no-store')
      expect(await review.json()).toMatchObject({ selection, ownDecision: null })
      expect(
        (
          await call(
            'consents/review',
            { ...parentHeaders, 'x-auth-user-id': s.owner.userId },
            selection,
          )
        ).status,
      ).toBe(404)
      expect(
        (await call('consents/review', ownHeaders, { ...selection, userId: s.parent.userId }))
          .status,
      ).toBe(400)
      const removalPath = `profiles/${s.profile.id}/removal`
      const removalCommand = { operationId: randomUUID(), acknowledged: true }
      expect(
        (
          await call(removalPath, ownHeaders, {
            ...removalCommand,
            author: { kind: 'adult_learner', ownershipVersion: 9 },
          })
        ).status,
      ).toBe(400)
      expect((await call(removalPath, ownHeaders, removalCommand)).status).toBe(200)
      expect(await (await call(removalPath, ownHeaders)).json()).toMatchObject({
        removal: { state: 'scheduled' },
      })
      expect((await call(removalPath, parentHeaders)).status).toBe(404)
      const cancellation = `${removalPath}/${removalCommand.operationId}/cancel`
      expect((await call(cancellation, parentHeaders, {})).status).toBe(404)
      expect(await (await call(cancellation, ownHeaders, {})).json()).toMatchObject({
        removal: { state: 'cancelled' },
      })
      const code = await call('study-codes', ownHeaders, { profileId: s.profile.id })
      expect(code.status).toBe(200)
      expect(await code.json()).toMatchObject({
        code: expect.stringMatching(/^[A-Z0-9]{5}-[A-Z0-9]{5}$/),
      })
      expect((await call('study-codes', parentHeaders, { profileId: s.profile.id })).status).toBe(
        400,
      )
      await fixture.connection.db
        .update(refreshTokenFamilies)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect((await call('own', ownHeaders)).status).toBe(401)
      expect((await call('consents/review', ownHeaders, selection)).status).toBe(401)
    })

    test('retirar o convite impede o link antigo; nova confirmação nominal usa outro segredo sem duplicar titular', async () => {
      const s = await setup()
      const stranger = await fixture.session()
      const command = { profileId: s.profile.id, invitationId: s.command.requestId }
      expect(await rejectionOf(() => s.repository.withdraw(stranger, command))).toBeInstanceOf(
        ValidationError,
      )
      const closed = await s.repository.withdraw(s.parent, command)
      expect(closed).toMatchObject({ state: 'withdrawn', token: null })
      expect(await s.repository.withdraw(s.parent, command)).toEqual(closed)
      expect(await rejectionOf(() => s.repository.claim(s.owner, s.claim))).toBeInstanceOf(
        ValidationError,
      )
      const [otp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(otp?.consumedAt).toBeNull()
      const [invitation] = await fixture.connection.db
        .select()
        .from(profileContinuityInvitations)
        .where(eq(profileContinuityInvitations.id, command.invitationId))
      expect(invitation?.recipientEmail).toBeNull()
      const next = await s.repository.invite(s.parent, { ...s.command, requestId: randomUUID() })
      if (!next.token) throw new Error('Nova confirmação precisa de segredo novo.')
      expect(next.token).not.toBe(s.invitation.token)
      expect(await s.repository.claim(s.owner, { ...s.claim, token: next.token })).toMatchObject({
        kind: 'claimed',
        ownership: { profileId: s.profile.id, userId: s.owner.userId },
      })
      expect(
        await s.repository.withdraw(s.parent, { ...command, invitationId: next.requestId }),
      ).toMatchObject({ state: 'completed', token: null })
      expect(await s.repository.readOwn(s.owner)).toMatchObject({
        profileId: s.profile.id,
        userId: s.owner.userId,
      })
    })

    test('preferências mostram somente o acompanhamento escolhido e continuam sob controle próprio aos25', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const query = { profileId: s.profile.id, cursor: null, limit: 1 }
      const initial = await s.repository.readPreferences(s.owner, query)
      expect(initial.ownership).toMatchObject({ userId: s.owner.userId, profileId: s.profile.id })
      expect(initial.stage).toBe('adult_dependent')
      expect(initial.guardians).toMatchObject([
        {
          userId: s.parent.userId,
          version: 0,
          permissions: [],
          canDelegate: true,
          canWithdraw: false,
        },
      ])
      expect(initial.nextCursor).toBeNull()
      const command = {
        profileId: s.profile.id,
        guardianUserId: s.parent.userId,
        expectedVersion: 0,
        permissions: ['read_progress' as const],
      }
      await s.repository.delegate(s.owner, command)
      expect((await s.repository.readPreferences(s.owner, query)).guardians).toMatchObject([
        { version: 1, permissions: ['read_progress'], canDelegate: true, canWithdraw: true },
      ])
      expect(await rejectionOf(() => s.repository.readPreferences(s.parent, query))).toBeInstanceOf(
        ValidationError,
      )
      expect(
        await rejectionOf(() =>
          s.repository.readPreferences(s.owner, { ...query, profileId: randomUUID() }),
        ),
      ).toBeInstanceOf(ValidationError)
      const serialized = JSON.stringify(initial)
      for (const privateField of ['birthDate', 'recipientEmail', 'token', 'fullName'])
        expect(serialized).not.toContain(privateField)
      await fixture.connection.db
        .update(guardianAuthorities)
        .set({ state: 'revoked' })
        .where(eq(guardianAuthorities.id, s.profile.proof))
      expect((await s.repository.readPreferences(s.owner, query)).guardians).toMatchObject([
        { version: 1, permissions: [], canDelegate: false, canWithdraw: true },
      ])
      const today = saoPauloDayKey(new Date())
      await fixture.connection.db
        .update(profiles)
        .set({ birthDate: `${Number(today.slice(0, 4)) - 25}${today.slice(4)}` })
        .where(eq(profiles.id, s.profile.id))
      const after = await s.repository.readPreferences(s.owner, query)
      expect(after.stage).toBe('independent')
      expect(after.guardians).toMatchObject([
        { version: 1, permissions: [], canDelegate: false, canWithdraw: true },
      ])
      await s.repository.delegate(s.owner, { ...command, expectedVersion: 1, permissions: [] })
      expect((await s.repository.readPreferences(s.owner, query)).guardians).toMatchObject([
        { version: 2, permissions: [], canDelegate: false, canWithdraw: false },
      ])
    })

    test('preferências paginam os vínculos nominais sem perder ou repetir responsáveis', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const extra = await Promise.all(Array.from({ length: 4 }, () => fixture.account()))
      const db = fixture.connection.db
      for (const person of extra) {
        const id = randomUUID()
        const at = new Date()
        await db.insert(guardianAuthorities).values({
          id,
          profileId: s.profile.id,
          userId: person.id,
          method: 'manual_review',
          purpose: 'profile_guardianship',
          state: 'confirmed',
          policyVersion: 'synthetic-preferences-test',
          evidenceRef: randomUUID(),
          verifiedBy: s.parent.userId,
          assessedAt: at,
        })
        await db.insert(profileGuardians).values({
          profileId: s.profile.id,
          userId: person.id,
          role: 'companion',
          state: 'active',
          permissions: ['read_progress'],
          authorityDecisionRef: id,
          activationBasis: 'verified_transfer',
          startsAt: at,
        })
      }
      const ids: string[] = []
      let cursor: string | null = null
      for (let page = 0; page < 3; page++) {
        const result = await s.repository.readPreferences(s.owner, {
          profileId: s.profile.id,
          cursor,
          limit: 2,
        })
        ids.push(...result.guardians.map((row) => row.userId))
        cursor = result.nextCursor
      }
      expect(cursor).toBeNull()
      expect(ids).toEqual([s.parent.userId, ...extra.map((person) => person.id)].sort())
      expect(new Set(ids).size).toBe(5)
    })

    test('retirar acompanhamento não depende do nascimento e retirada inexistente não cria registro', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const db = fixture.connection.db
      const command = {
        profileId: s.profile.id,
        guardianUserId: s.parent.userId,
        expectedVersion: 0,
        permissions: [],
      }
      expect(await s.repository.delegate(s.owner, command)).toEqual({ version: 0 })
      expect(
        await db
          .select()
          .from(profileAdultDelegations)
          .where(eq(profileAdultDelegations.profileId, s.profile.id)),
      ).toEqual([])
      await s.repository.delegate(s.owner, { ...command, permissions: ['read_progress'] })
      const [before] = await db
        .select()
        .from(profileAdultDelegations)
        .where(eq(profileAdultDelegations.profileId, s.profile.id))
      await db.update(profiles).set({ birthDate: null }).where(eq(profiles.id, s.profile.id))
      expect(
        (
          await s.repository.readPreferences(s.owner, {
            profileId: s.profile.id,
            cursor: null,
            limit: 20,
          })
        ).stage,
      ).toBe('review_required')
      expect(await s.repository.delegate(s.owner, { ...command, expectedVersion: 1 })).toEqual({
        version: 2,
      })
      const [after] = await db
        .select()
        .from(profileAdultDelegations)
        .where(eq(profileAdultDelegations.profileId, s.profile.id))
      expect(after?.expiresAt).toEqual(before?.expiresAt)
      expect(after?.permissions).toEqual([])
      expect(after?.revokedAt).not.toBeNull()
    })

    test('delegação nasce apenas por escolha do titular, expira aos 25 e retirada recusa replay antigo', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const command = {
        profileId: s.profile.id,
        guardianUserId: s.parent.userId,
        expectedVersion: 0,
        permissions: ['read_progress' as const],
      }
      expect(await s.repository.delegate(s.owner, command)).toEqual({ version: 1 })
      const [delegation] = await fixture.connection.db
        .select()
        .from(profileAdultDelegations)
        .where(
          and(
            eq(profileAdultDelegations.profileId, s.profile.id),
            eq(profileAdultDelegations.guardianUserId, s.parent.userId),
          ),
        )
      expect(delegation?.expiresAt.toISOString()).toBe(
        familyContinuityMilestones(s.birthDate)?.dependentUntil,
      )
      expect(
        await s.repository.delegate(s.owner, { ...command, expectedVersion: 1, permissions: [] }),
      ).toEqual({ version: 2 })
      expect(await rejectionOf(() => s.repository.delegate(s.owner, command))).toBeInstanceOf(
        ValidationError,
      )
      const [revoked] = await fixture.connection.db
        .select()
        .from(profileAdultDelegations)
        .where(
          and(
            eq(profileAdultDelegations.profileId, s.profile.id),
            eq(profileAdultDelegations.guardianUserId, s.parent.userId),
          ),
        )
      expect(revoked?.permissions).toEqual([])
      expect(revoked?.version).toBe(2)
      expect(revoked?.revokedAt instanceof Date).toBe(true)
    })

    test('guarda termina no aniversário civil de 18, antes de qualquer confirmação do titular', async () => {
      const parent = await fixture.session()
      const profile = await fixture.guarded(parent.userId)
      const tomorrow = saoPauloDayKey(new Date(Date.now() + 86_400_000))
      const birthDate = `${Number(tomorrow.slice(0, 4)) - 18}${tomorrow.slice(4)}`
      await fixture.connection.db
        .update(profiles)
        .set({ birthDate })
        .where(eq(profiles.id, profile.id))
      const milestones = familyContinuityMilestones(birthDate)
      if (!milestones) throw new Error('Aniversário sintético inválido.')
      const boundary = Date.parse(milestones.autonomyAt)
      const repository = new DrizzleGuardianAuthorizationRepository(fixture.connection.db)
      const request = {
        actor: { userId: parent.userId, sessionId: parent.sessionId },
        profileId: profile.id,
        permission: 'read_progress' as const,
      }
      expect(await repository.authorize(request, new Date(boundary - 400))).toMatchObject({
        allowed: true,
        validUntil: milestones.autonomyAt,
      })
      expect(await repository.authorize(request, new Date(boundary))).toMatchObject({
        allowed: false,
        authorizationVersion: null,
      })
    })

    test('o legado adulto não pode ser editado ou arquivado pelo criador; convite preserva o mesmo perfil', async () => {
      const parent = await fixture.session()
      const owner = await fixture.session()
      const profileId = randomUUID()
      const birthDate = `${new Date().getUTCFullYear() - 20}-01-01`
      const db = fixture.connection.db
      await db.insert(profiles).values({
        id: profileId,
        accountUserId: parent.userId,
        name: 'Histórico do titular',
        birthDate,
        status: 'active',
        admissionState: 'ready',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      const legacy = new DrizzleProfileRepository(db)
      const target = { accountUserId: parent.userId, profileId }
      expect(
        await legacy.editDetails(target, () => {
          throw new Error('Não deve alcançar decisão privada.')
        }),
      ).toBeNull()
      expect(await legacy.archiveOwned(target, new Date())).toBe(false)
      const repository = new DrizzleFamilyContinuityRepository(db, () => new Date(), {
        maxAttempts: 5,
        matches: codeMatchesHash,
      })
      const invitation = await repository.invite(parent, {
        requestId: randomUUID(),
        profileId,
        recipientEmail: owner.user.email,
      })
      expect(invitation.token).not.toBeNull()
      const [preserved] = await db.select().from(profiles).where(eq(profiles.id, profileId))
      expect(preserved).toMatchObject({
        id: profileId,
        accountUserId: parent.userId,
        name: 'Histórico do titular',
        status: 'active',
        custodyKind: 'family_account',
        birthDate,
      })
      expect(preserved?.familyId).not.toBeNull()
      expect(
        (
          await new DrizzleGuardianAuthorizationRepository(db).authorize(
            {
              actor: { userId: parent.userId, sessionId: parent.sessionId },
              profileId,
              permission: 'read_progress',
            },
            new Date(),
          )
        ).allowed,
      ).toBe(false)
    })

    test('acompanhamento adulto depende da escolha atual; organizar nunca dá acesso à identidade privada', async () => {
      const s = await setup()
      const db = fixture.connection.db
      await db
        .update(profileGuardians)
        .set({ permissions: ['read_progress', 'organize_activities'] })
        .where(
          and(
            eq(profileGuardians.profileId, s.profile.id),
            eq(profileGuardians.userId, s.parent.userId),
          ),
        )
      const authority = new DrizzleGuardianAuthorizationRepository(db)
      const request = {
        actor: { userId: s.parent.userId, sessionId: s.parent.sessionId },
        profileId: s.profile.id,
        permission: 'read_progress' as const,
      }
      expect((await authority.authorize(request, new Date())).allowed).toBe(false)
      await s.repository.claim(s.owner, s.claim)
      expect((await authority.authorize(request, new Date())).allowed).toBe(false)
      const delegation = {
        profileId: s.profile.id,
        guardianUserId: s.parent.userId,
        expectedVersion: 0,
        permissions: ['read_progress' as const, 'organize_activities' as const],
      }
      await s.repository.delegate(s.owner, delegation)
      expect((await authority.authorize(request, new Date())).allowed).toBe(true)
      expect(
        (await authority.authorize({ ...request, permission: 'manage_consents' }, new Date()))
          .allowed,
      ).toBe(false)
      const parentActor = {
        kind: 'adult' as const,
        actorId: s.parent.userId,
        sessionId: s.parent.sessionId,
        familyId: null,
        effectiveProfileId: null,
        supportCaseId: null,
        authorizationVersion: 1,
      }
      const privateDetails = new DrizzleProfileAdministrationRepository(db, randomUUID)
      expect(await privateDetails.read(parentActor, s.profile.id)).toBeNull()
      expect(
        await privateDetails.edit(
          parentActor,
          s.profile.id,
          {
            requestId: randomUUID(),
            expectedGuardianVersion: 2,
            expectedDetailsVersion: 1,
            changes: { name: 'Nome que o responsável não pode trocar' },
          },
          sha256Hex(randomUUID()),
        ),
      ).toBeNull()
      await s.repository.delegate(s.owner, { ...delegation, expectedVersion: 1, permissions: [] })
      expect((await authority.authorize(request, new Date())).allowed).toBe(false)
      await s.repository.delegate(s.owner, { ...delegation, expectedVersion: 2 })
      // A autorização ainda tem prazo futuro: aqui é o nascimento, não a expiração da sessão,
      // que encerra o acompanhamento aos 25.
      const today = saoPauloDayKey(new Date())
      await db
        .update(profiles)
        .set({ birthDate: `${Number(today.slice(0, 4)) - 25}${today.slice(4)}` })
        .where(eq(profiles.id, s.profile.id))
      expect((await authority.authorize(request, new Date())).allowed).toBe(false)
      // Corrigir um cadastro para idade infantil nunca desfaz uma titularidade já confirmada.
      await db
        .update(profiles)
        .set({ birthDate: `${Number(today.slice(0, 4)) - 10}${today.slice(4)}` })
        .where(eq(profiles.id, s.profile.id))
      expect((await authority.authorize(request, new Date())).allowed).toBe(false)
      expect(await privateDetails.read(parentActor, s.profile.id)).toBeNull()
    })

    test('estourar a janela desfaz também o consumo OTP e o vínculo', async () => {
      const s = await setup()
      const start = Date.now()
      let reads = 0
      const repository = new DrizzleFamilyContinuityRepository(
        fixture.connection.db,
        () => new Date(start + (++reads >= 3 ? 3_000 : 0)),
        { maxAttempts: 5, matches: codeMatchesHash },
      )
      expect(await rejectionOf(() => repository.claim(s.owner, s.claim))).toBeInstanceOf(
        FamilyAuthorityUnavailableError,
      )
      expect(
        await fixture.connection.db
          .select()
          .from(profileAdultOwners)
          .where(eq(profileAdultOwners.profileId, s.profile.id)),
      ).toEqual([])
      const [otp] = await fixture.connection.db
        .select()
        .from(otpCodes)
        .where(eq(otpCodes.id, s.otpId))
      expect(otp?.consumedAt).toBeNull()
    })

    test('código próprio expira aos 25 e comandos que atravessam o aniversário revertem integralmente', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const tomorrow = saoPauloDayKey(new Date(Date.now() + 86_400_000))
      const birthDate = `${Number(tomorrow.slice(0, 4)) - 25}${tomorrow.slice(4)}`
      const milestones = familyContinuityMilestones(birthDate)
      if (!milestones) throw new Error('Aniversário sintético inválido.')
      const birthday = new Date(milestones.dependentUntil)
      const before = new Date(birthday.getTime() - 500)
      const db = fixture.connection.db
      await db.update(profiles).set({ birthDate }).where(eq(profiles.id, s.profile.id))
      await db
        .update(refreshTokenFamilies)
        .set({ authenticatedAt: before })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      const code = {
        id: randomUUID(),
        codeHash: sha256Hex(randomUUID()),
        accountUserId: s.owner.userId,
        profileId: s.profile.id,
        label: 'Meu acesso',
        durationDays: 30,
        expiresAt: new Date(before.getTime() + 600_000),
      }
      const repository = new DrizzleFamilyContinuityRepository(db, () => before, {
        maxAttempts: 5,
        matches: codeMatchesHash,
      })
      expect(await repository.createOwnStudyCode(s.owner, code)).toEqual(birthday)
      const [saved] = await db.select().from(studyCodes).where(eq(studyCodes.id, code.id))
      expect(saved?.expiresAt).toEqual(birthday)
      const crossing = () => {
        let reads = 0
        return new DrizzleFamilyContinuityRepository(db, () => (++reads >= 3 ? birthday : before), {
          maxAttempts: 5,
          matches: codeMatchesHash,
        })
      }
      const lateCode = { ...code, id: randomUUID(), codeHash: sha256Hex(randomUUID()) }
      expect(
        await rejectionOf(() => crossing().createOwnStudyCode(s.owner, lateCode)),
      ).toBeInstanceOf(FamilyAuthorityUnavailableError)
      expect(await db.select().from(studyCodes).where(eq(studyCodes.id, lateCode.id))).toEqual([])
      const delegation = {
        profileId: s.profile.id,
        guardianUserId: s.parent.userId,
        expectedVersion: 0,
        permissions: ['read_progress' as const],
      }
      expect(await rejectionOf(() => crossing().delegate(s.owner, delegation))).toBeInstanceOf(
        FamilyAuthorityUnavailableError,
      )
      expect(
        await db
          .select()
          .from(profileAdultDelegations)
          .where(eq(profileAdultDelegations.profileId, s.profile.id)),
      ).toEqual([])
      const after = new DrizzleFamilyContinuityRepository(db, () => birthday, {
        maxAttempts: 5,
        matches: codeMatchesHash,
      })
      expect(await after.delegate(s.owner, { ...delegation, permissions: [] })).toEqual({
        version: 0,
      })
    })

    test('leitura própria cancela espera SQL na janela original e conserva a titularidade', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      let release: () => void = () => {
        throw new Error('Barreira ausente.')
      }
      let ready: () => void = () => {
        throw new Error('Barreira ausente.')
      }
      const released = new Promise<void>((resolve) => {
        release = resolve
      })
      const acquired = new Promise<void>((resolve) => {
        ready = resolve
      })
      const blocker = fixture.connection.sql.begin(async (tx) => {
        await tx`lock table auth.profile_adult_owners in access exclusive mode`
        ready()
        await released
      })
      await acquired
      try {
        expect(await rejectionOf(() => s.repository.readOwn(s.owner))).toBeInstanceOf(
          FamilyAuthorityUnavailableError,
        )
      } finally {
        release()
        await blocker
      }
      expect(await s.repository.readOwn(s.owner)).toMatchObject({
        profileId: s.profile.id,
        userId: s.owner.userId,
        version: 1,
      })
    })

    test('escopo legado de estudo recusa sessão regular; a fonte própria preserva identidade após25', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const db = fixture.connection.db
      const storage = new DrizzleLearnerStorageRepository(db, () => new Date())
      const carrier = {
        userId: s.owner.userId,
        profileId: s.profile.id,
        sessionId: s.owner.sessionId,
      }
      expect(await storage.read(carrier)).toMatchObject({ state: 'denied' })
      const [profile] = await db.select().from(profiles).where(eq(profiles.id, s.profile.id))
      if (!profile?.familyId) throw new Error('Família sintética ausente.')
      await db
        .update(familyAccounts)
        .set({ state: 'closed', principalUserId: null })
        .where(eq(familyAccounts.id, profile.familyId))
      const today = saoPauloDayKey(new Date())
      await db
        .update(profiles)
        .set({ birthDate: `${Number(today.slice(0, 4)) - 25}${today.slice(4)}` })
        .where(eq(profiles.id, s.profile.id))
      const access = new DrizzleAccessIdentityRepository(db, storage)
      const ownership = await new DrizzleOwnedLearningProfileRepository(db, () => new Date()).read({
        purpose: 'own_learning_profile',
        actor: carrier,
      })
      if (ownership.state !== 'resolved') throw new Error('Titularidade própria ausente.')
      const request = {
        // Coordenadas declaradas não transformam a sessão regular em autorização Kids.
        actor: {
          kind: 'learner' as const,
          actorId: carrier.userId,
          sessionId: carrier.sessionId,
          effectiveProfileId: carrier.profileId,
          familyId: profile.familyId,
          supportCaseId: null,
          authorizationVersion: ownership.ownershipVersion,
        },
        profileId: s.profile.id,
        action: 'read' as const,
      }
      expect(await access.scope(request, new Date())).toMatchObject({
        actorAllowed: false,
      })
      expect(await access.scope({ ...request, action: 'edit' }, new Date())).toMatchObject({
        actorAllowed: false,
      })
      for (const action of ['manage', 'mediate'] as const)
        expect(await access.scope({ ...request, action }, new Date())).toMatchObject({
          actorAllowed: false,
        })
      expect(await access.scope({ ...request, profileId: randomUUID() }, new Date())).toMatchObject(
        { actorAllowed: false },
      )
      expect(
        await access.scope(
          { ...request, actor: { ...request.actor, familyId: randomUUID() } },
          new Date(),
        ),
      ).toMatchObject({ actorAllowed: false })
      await db
        .update(refreshTokenFamilies)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, carrier.sessionId))
      expect(await access.scope(request, new Date())).toMatchObject({ actorAllowed: false })
    })

    test('o titular pagina seus acessos e revoga a sessão real mesmo após25; responsável e SID encerrado são recusados', async () => {
      const s = await setup(),
        db = fixture.connection.db
      await s.repository.claim(s.owner, s.claim)
      const study = new DrizzleStudyAccessRepository(db)
      const grants = []
      for (let i = 0; i < 2; i++) {
        const codeHash = sha256Hex(randomUUID()),
          deviceHash = sha256Hex(randomUUID())
        await s.repository.createOwnStudyCode(s.owner, {
          id: randomUUID(),
          codeHash,
          accountUserId: s.owner.userId,
          profileId: s.profile.id,
          label: `Meu aparelho ${i + 1}`,
          durationDays: 30,
          expiresAt: new Date(Date.now() + 600_000),
        })
        const grant = await study.redeemCode({ codeHash, deviceHash, now: new Date() })
        if (!grant) throw new Error('Autorização própria sintética ausente.')
        grants.push({ grant, deviceHash })
      }
      const query = { profileId: s.profile.id, limit: 1, cursor: null }
      const first = await s.repository.readOwnStudyGrants(s.owner, query)
      expect(first.grants).toHaveLength(1)
      expect(first.nextCursor).toBe(first.grants[0]?.id ?? null)
      const next = await s.repository.readOwnStudyGrants(s.owner, {
        ...query,
        cursor: first.nextCursor,
      })
      expect(next.grants).toHaveLength(1)
      expect(next.nextCursor).toBeNull()
      expect(new Set([...first.grants, ...next.grants].map((grant) => grant.id)).size).toBe(2)
      expect(
        await rejectionOf(() => s.repository.readOwnStudyGrants(s.parent, query)),
      ).toBeInstanceOf(ValidationError)
      expect(
        await rejectionOf(() =>
          s.repository.readOwnStudyGrants(s.owner, { ...query, profileId: randomUUID() }),
        ),
      ).toBeInstanceOf(ValidationError)
      const active = grants[0]
      if (!active) throw new Error('Aparelho sintético ausente.')
      const sessionId = randomUUID()
      await study.activate(active.deviceHash, s.profile.id, sessionId, new Date())
      await db.insert(refreshTokenFamilies).values({
        id: sessionId,
        userId: s.owner.userId,
        kidsContext: {
          kind: 'student',
          sessionId,
          deviceId: active.grant.deviceId,
          grantId: active.grant.id,
        },
        expiresAt: active.grant.expiresAt,
      })
      const command = { profileId: s.profile.id, grantId: active.grant.id }
      expect(
        await rejectionOf(() => s.repository.revokeOwnStudyGrant(s.parent, command)),
      ).toBeInstanceOf(ValidationError)
      expect(
        await rejectionOf(() =>
          s.repository.revokeOwnStudyGrant(s.owner, { ...command, grantId: randomUUID() }),
        ),
      ).toBeInstanceOf(ValidationError)
      const today = saoPauloDayKey(new Date())
      await db
        .update(profiles)
        .set({ birthDate: `${Number(today.slice(0, 4)) - 25}${today.slice(4)}` })
        .where(eq(profiles.id, s.profile.id))
      expect(await s.repository.revokeOwnStudyGrant(s.owner, command)).toEqual({
        ...command,
        revoked: true,
      })
      expect(await s.repository.revokeOwnStudyGrant(s.owner, command)).toEqual({
        ...command,
        revoked: true,
      })
      const [closed] = await db
        .select()
        .from(refreshTokenFamilies)
        .where(eq(refreshTokenFamilies.id, sessionId))
      expect(Boolean(closed?.revokedAt)).toBe(true)
      const remaining = await s.repository.readOwnStudyGrants(s.owner, query)
      expect(remaining.grants).toHaveLength(1)
      expect(remaining.grants.some((grant) => grant.id === command.grantId)).toBe(false)
      await db
        .update(refreshTokenFamilies)
        .set({ app: 'escola' })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect(
        await rejectionOf(() => s.repository.readOwnStudyGrants(s.owner, query)),
      ).toBeInstanceOf(UnauthorizedError)
      expect(
        await rejectionOf(() => s.repository.revokeOwnStudyGrant(s.owner, command)),
      ).toBeInstanceOf(UnauthorizedError)
      await db
        .update(refreshTokenFamilies)
        .set({ app: 'familia' })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      await db
        .update(refreshTokenFamilies)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokenFamilies.id, s.owner.sessionId))
      expect(
        await rejectionOf(() => s.repository.readOwnStudyGrants(s.owner, query)),
      ).toBeInstanceOf(UnauthorizedError)
      expect(
        await rejectionOf(() => s.repository.revokeOwnStudyGrant(s.owner, command)),
      ).toBeInstanceOf(UnauthorizedError)
    })

    test('o titular emite e resgata estudo próprio; fim da família não troca autoria nem revoga identidade', async () => {
      const s = await setup()
      await s.repository.claim(s.owner, s.claim)
      const now = new Date()
      const code = {
        id: randomUUID(),
        codeHash: sha256Hex('ABCDEFGHJK'),
        accountUserId: s.owner.userId,
        profileId: s.profile.id,
        label: 'Meu acesso',
        durationDays: 30,
        expiresAt: new Date(now.getTime() + 600_000),
      }
      await s.repository.createOwnStudyCode(s.owner, code)
      const study = new DrizzleStudyAccessRepository(fixture.connection.db, {
        clock: () => new Date(),
      })
      const deviceHash = sha256Hex(randomUUID())
      const grant = await study.redeemCode({ codeHash: code.codeHash, deviceHash, now: new Date() })
      if (!grant) throw new Error('Código próprio não gerou autorização de estudo.')
      expect(grant.accountUserId).toBe(s.owner.userId)
      expect(grant.profileId).toBe(s.profile.id)
      const sessionId = randomUUID()
      expect(await study.activate(deviceHash, s.profile.id, sessionId, new Date())).toMatchObject({
        id: grant.id,
      })
      await fixture.connection.db.insert(refreshTokenFamilies).values({
        id: sessionId,
        userId: s.owner.userId,
        kidsContext: { kind: 'student', sessionId, deviceId: grant.deviceId, grantId: grant.id },
        expiresAt: grant.expiresAt,
      })
      const storage = new DrizzleLearnerStorageRepository(fixture.connection.db, () => new Date())
      const actor = { userId: s.owner.userId, profileId: s.profile.id, sessionId }
      const regularActor = { ...actor, sessionId: s.owner.sessionId }
      const expected = {
        state: 'resolved',
        identity: {
          kind: 'learner_profile',
          profileId: s.profile.id,
          creatorAccountSnapshotId: s.profile.creator.id,
        },
      }
      expect(await storage.read(actor)).toMatchObject(expected)
      expect(await storage.read(actor)).not.toHaveProperty('adultSelf')
      expect(await storage.read({ ...actor, includeAdultSelf: true })).toMatchObject({
        adultSelf: {
          accountId: s.owner.userId,
          ownershipVersion: 1,
        },
      })
      expect(await storage.read(regularActor)).toMatchObject({ state: 'denied' })
      expect(
        await storage.read({
          ...regularActor,
          userId: s.parent.userId,
          sessionId: s.parent.sessionId,
        }),
      ).toMatchObject({ state: 'denied' })
      const [profile] = await fixture.connection.db
        .select()
        .from(profiles)
        .where(eq(profiles.id, s.profile.id))
      if (!profile?.familyId) throw new Error('Família sintética ausente.')
      const milestones = familyContinuityMilestones(profile.birthDate)
      if (!milestones) throw new Error('Nascimento sintético ausente.')
      const familyDependency = {
        state: 'known',
        profileId: profile.id,
        familyId: profile.familyId,
        profileAgeVersion: profile.ageVersion,
        dependentUntil: milestones.dependentUntil,
      }
      expect(await storage.read(actor)).toMatchObject({ familyDependency })
      expect(await storage.read(regularActor)).toMatchObject({ state: 'denied' })
      await fixture.connection.db
        .update(familyAccounts)
        .set({ state: 'closed', principalUserId: null })
        .where(eq(familyAccounts.id, profile.familyId))
      // A identidade continua; este recibo não concede nem renova a fonte financeira no Members.
      expect(await storage.read(actor)).toMatchObject(expected)
      expect(await storage.read(regularActor)).toMatchObject({ state: 'denied' })
      const origins = new DrizzleLearnerLegacyAccessOriginV2Repository(
        fixture.connection.db,
        () => new Date(),
      )
      expect(
        await origins.read({ purpose: 'learner_legacy_access_origin_v2', actor: regularActor }),
      ).toMatchObject({
        ...expected,
        financialOrigin: { kind: 'family_legacy', familyId: profile.familyId },
      })
      const ownProfile = new DrizzleLearnerProfileRepository(fixture.connection.db, randomUUID)
      expect(await ownProfile.read(regularActor)).toMatchObject({
        profileId: s.profile.id,
        authorizationVersion: 1,
      })
      expect(
        await ownProfile.edit(
          regularActor,
          {
            requestId: randomUUID(),
            expectedDetailsVersion: profile.detailsVersion,
            expectedAuthorizationVersion: 1,
            changes: { publicNickname: 'Apelido do titular' },
          },
          sha256Hex(randomUUID()),
        ),
      ).toMatchObject({ profileId: s.profile.id, detailsVersion: profile.detailsVersion + 1 })
      expect(await ownProfile.read(regularActor)).toMatchObject({
        publicNickname: 'Apelido do titular',
      })
      expect(await study.recognizedProfiles(deviceHash, new Date())).toMatchObject([
        { id: s.profile.id, available: true },
      ])
      const today = saoPauloDayKey(new Date())
      await fixture.connection.db
        .update(profiles)
        .set({ birthDate: `${Number(today.slice(0, 4)) - 25}${today.slice(4)}` })
        .where(eq(profiles.id, s.profile.id))
      // Aos 25 o Kids fecha, mas a seleção do mesmo perfil na sessão Família preserva o histórico.
      expect(await study.recognizedProfiles(deviceHash, new Date())).toEqual([])
      expect(await storage.read(actor)).toMatchObject({ state: 'denied' })
      expect(await storage.read(regularActor)).toMatchObject({ state: 'denied' })
      const after25 = await new DrizzleOwnedLearningProfileRepository(
        fixture.connection.db,
        () => new Date(),
      ).read({ purpose: 'own_learning_profile', actor: regularActor })
      expect(after25).toMatchObject({
        ...expected,
        familyDependency: {
          ...familyDependency,
          dependentUntil: `${today}T03:00:00.000Z`,
        },
      })
      // Uma correção factual para menor mantém o registro histórico, mas não autoriza acesso adulto.
      await fixture.connection.db
        .update(profiles)
        .set({
          birthDate: `${Number(today.slice(0, 4)) - 10}${today.slice(4)}`,
          ageVersion: profile.ageVersion + 1,
        })
        .where(eq(profiles.id, s.profile.id))
      expect(await rejectionOf(() => ownProfile.read(regularActor))).toMatchObject({
        code: 'STUDY_ACCESS_REQUIRED',
      })
      expect(
        await new DrizzleOwnedLearningProfileRepository(
          fixture.connection.db,
          () => new Date(),
        ).read({ purpose: 'own_learning_profile', actor: regularActor }),
      ).toMatchObject({ state: 'denied' })
      expect(
        await rejectionOf(() =>
          s.repository.createOwnStudyCode(s.owner, {
            ...code,
            id: randomUUID(),
            codeHash: sha256Hex(randomUUID()),
          }),
        ),
      ).toBeInstanceOf(ValidationError)
    })
  },
)
