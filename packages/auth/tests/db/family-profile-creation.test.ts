import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import {
  type LearnerRemovalPeerRequest,
  learnerRemovalPeerReceiptHash,
} from '@sistemazero/core/account-removal/learner'
import type { AssurancePolicyDocument } from '@sistemazero/core/assurance'
import type { FamilyMemberPermission, VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  CreateGuardianshipPolicyCommand,
  GuardianshipPolicyDocument,
} from '@sistemazero/core/guardianship'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { createLogger } from '@sistemazero/core/logging'
import {
  type CancelFamilyProfileReservationCommand,
  type FamilyProfileReservationCommand,
  type PrepareFamilyProfileCommand,
  PrepareFamilyProfileCommandSchema,
} from '@sistemazero/core/profile-admission'
import { FamilyProfileCreationDirectorySchema } from '@sistemazero/core/profile-admission/families'
import { learnerMaterializationV2RequestHash } from '@sistemazero/core/profile-admission/materialization-v2'
import {
  FamilyProfileRequestPageSchema,
  FamilyProfileRequestResolutionSchema,
} from '@sistemazero/core/profile-admission/requests'
import {
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
  sha256Hex,
} from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { GuardianInvitationService } from '../../src/application/guardians/guardian-invitation.service'
import { ReadLearnerStorageService } from '../../src/application/internal/read-learner-storage.service'
import { LearnerRemovalWorker } from '../../src/application/maintenance/learner-removal-worker'
import { FamilyAdmissionService } from '../../src/application/profiles/family-admission.service'
import { FamilyProfileCreationService } from '../../src/application/profiles/family-profile-creation.service'
import { FamilyProfileRequestService } from '../../src/application/profiles/family-profile-request.service'
import type { LearnerMaterializationGateway } from '../../src/domain/ports/learner-materialization-gateway.port'
import type { ProfileCapacityGateway } from '../../src/domain/ports/profile-capacity-gateway.port'
import { DrizzleAccessIdentityRepository } from '../../src/infrastructure/persistence/drizzle/access-identity.repository'
import { DrizzleAgeAssessmentRepository } from '../../src/infrastructure/persistence/drizzle/age-assessment.repository'
import { DrizzleAssurancePolicyRepository } from '../../src/infrastructure/persistence/drizzle/assurance-policy.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyRepository } from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/family-admission.repository'
import { DrizzleFamilyAuthorityRepository } from '../../src/infrastructure/persistence/drizzle/family-authority.repository'
import { DrizzleFamilyCommerceAuthorityRepository } from '../../src/infrastructure/persistence/drizzle/family-commerce-authority.repository'
import { DrizzleFamilyProfileCreationRepository } from '../../src/infrastructure/persistence/drizzle/family-profile-creation.repository'
import { DrizzleFamilyProfileDirectory } from '../../src/infrastructure/persistence/drizzle/family-profile-directory.repository'
import { DrizzleFamilyProfileRequestRepository } from '../../src/infrastructure/persistence/drizzle/family-profile-request.repository'
import { DrizzleGuardianInvitationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-invitation.repository'
import { DrizzleGuardianshipPolicyRepository } from '../../src/infrastructure/persistence/drizzle/guardianship-policy.repository'
import { DrizzleLearnerLegacyAccessOriginV2Repository } from '../../src/infrastructure/persistence/drizzle/learner-legacy-access-origin-v2.repository'
import { readLearnerProfileLifecycleFacts } from '../../src/infrastructure/persistence/drizzle/learner-profile-lifecycle'
import { DrizzleLearnerRemovalRepository } from '../../src/infrastructure/persistence/drizzle/learner-removal.repository'
import { DrizzleLearnerStorageRepository } from '../../src/infrastructure/persistence/drizzle/learner-storage.repository'
import { DrizzleLegacyFamilyBridgeRepository } from '../../src/infrastructure/persistence/drizzle/legacy-family-bridge.repository'
import { DrizzleProfileAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/profile-admission.repository'
import { DrizzleProfileCreationTermsRepository } from '../../src/infrastructure/persistence/drizzle/profile-creation-terms.repository'
import { DrizzleRankingCohortFactsRepository } from '../../src/infrastructure/persistence/drizzle/ranking-cohort-facts.repository'
import {
  assuranceEvidence,
  auditLogs,
  closedProfileRequests,
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  guardianCreationDeclarations,
  profileAdmissionAttempts,
  profileAdmissions,
  profileCreationIntents,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  refreshTokens,
  studyDevices,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudyAccessRepository } from '../../src/infrastructure/persistence/drizzle/study-access.repository'
import { readSubjectFinancialFactsOn } from '../../src/infrastructure/persistence/drizzle/subject-financial-facts.reader'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { familyProfilesRoutes } from '../../src/interfaces/http/routes/family-profiles.routes'
import { learnerStorageRoutes } from '../../src/interfaces/http/routes/learner-storage.routes'

const configuredUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('URL SQL familiar obrigatória.')
if (configuredUrl) {
  const target = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(target.pathname)
  )
    throw new Error('Exige banco local descartável identificado.')
}
const databaseName = `family_creation_${randomUUID().replaceAll('-', '')}`
const now = new Date('2026-11-30T12:00:00Z')
let connection: DbConnection | null = null,
  admin: ReturnType<typeof postgres> | null = null,
  created = false
function db() {
  if (!connection) throw new Error('Banco não preparado.')
  return connection
}
async function failure(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (cause) {
    return cause
  }
  throw new Error('Deveria falhar.')
}
async function code(action: () => Promise<unknown>) {
  let cause: unknown = await failure(action)
  const seen = new Set<unknown>()
  while (cause && typeof cause === 'object' && !seen.has(cause)) {
    seen.add(cause)
    if ('code' in cause && typeof cause.code === 'string') return cause.code
    cause = 'cause' in cause ? cause.cause : null
  }
  throw new Error('Falha sem código.')
}

describe.skipIf(!configuredUrl)('preparação familiar canônica no PostgreSQL real', () => {
  const agePolicies = new Map<string, AssurancePolicyDocument>()
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const target = new URL(configuredUrl)
    target.pathname = '/postgres'
    admin = postgres(target.toString(), { max: 1, onnotice: () => {} })
    if (!/^family_creation_[0-9a-f]{32}$/.test(databaseName)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    created = true
    target.pathname = `/${databaseName}`
    connection = createDbConnection(target.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsSchema: 'drizzle',
      migrationsTable: 'auth_migrations',
    })
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (admin)
      try {
        if (created) await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
  })
  async function user(role: typeof users.$inferInsert.role = 'customer') {
    const id = randomUUID()
    await db()
      .db.insert(users)
      .values({
        id,
        email: `${id}@example.test`,
        passwordHash: 'synthetic',
        firstName: 'Pessoa',
        lastName: 'Sintética',
        role,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      })
    return id
  }
  async function published(
    regularize = false,
    invite = false,
    restrictedEducation = true,
    { validitySeconds = 3600 }: { validitySeconds?: number } = {},
  ) {
    const actor = await user('admin'),
      repository = new DrizzleGuardianshipPolicyRepository(db().db, () => now, randomUUID)
    const draft: CreateGuardianshipPolicyCommand = {
      requestId: randomUUID(),
      policyVersion: randomUUID(),
      textVersion: 'synthetic-v1',
      textBody:
        'Texto sintético de responsabilidade pelo perfil, usado apenas neste banco descartável.',
      rules: {
        declarationResult: regularize ? 'regularization_required' : 'accept_scoped_declaration',
        permissions: regularize
          ? []
          : invite
            ? ['read_progress', 'organize_activities', 'manage_consents']
            : ['read_progress', 'organize_activities'],
        validitySeconds,
      },
    }
    const doc = await repository.createDraft(actor, draft)
    await repository.publish(actor, {
      requestId: randomUUID(),
      policyId: doc.id,
      reviewedBodySha256: doc.bodySha256,
      expectedPublishedPolicyId: (await repository.current())?.id ?? null,
      confirmation: 'reviewed_guardianship_policy',
    })
    const age = new DrizzleAssurancePolicyRepository(db().db, () => now, randomUUID)
    const draftAge = await age.createDraft(actor, {
      requestId: randomUUID(),
      purpose: 'educational_access',
      subjectKind: 'profile',
      policyVersion: randomUUID(),
      rules: {
        methods: ['declared_age', 'manual_age_review'],
        allowedAgeBands: ['under_13', '13_to_15', '16_to_17'],
        maxValiditySeconds: 3600,
        onInconclusive: restrictedEducation ? 'restricted_education' : 'deny',
        rationale: 'Regra educacional sintética exclusiva deste banco descartável.',
      },
    })
    await age.publish(actor, {
      requestId: randomUUID(),
      policyId: draftAge.id,
      reviewedBodySha256: draftAge.bodySha256,
      expectedPublishedPolicyId: (await age.review(actor, draftAge.id)).currentPolicyId,
      confirmation: 'reviewed_policy_rules',
    })
    agePolicies.set(doc.id, (await age.review(actor, draftAge.id)).document)
    return { actor, repository, document: (await repository.review(actor, doc.id)).document }
  }
  /** Sessão regular própria do responsável: família sem contexto, refresh vivo e login de agora. */
  async function regularFamily(sessionId: string, userId: string) {
    await db()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId,
        authenticatedAt: now,
        expiresAt: new Date(now.getTime() + 3600_000),
        createdAt: now,
        updatedAt: now,
      })
    await db()
      .db.insert(refreshTokens)
      .values({
        id: randomUUID(),
        userId,
        familyId: sessionId,
        tokenHash: sha256Hex(randomUUID()),
        expiresAt: new Date(now.getTime() + 3600_000),
        createdAt: now,
      })
  }
  async function home(document: GuardianshipPolicyDocument) {
    const age = agePolicies.get(document.id),
      method = age?.methods.find((method) => method.kind === 'declared_age')
    if (!age || !method) throw new Error('Política etária não preparada.')
    const actorId = await user(),
      sessionId = randomUUID(),
      familyId = randomUUID()
    await regularFamily(sessionId, actorId)
    const actor: VerifiedActor = {
      actorId,
      sessionId,
      familyId: null,
      kind: 'adult',
      effectiveProfileId: null,
      supportCaseId: null,
      authorizationVersion: 1,
    }
    const family = await new DrizzleFamilyRepository(
      db().db,
      randomUUID,
      () => now,
    ).createForPrincipal(actor, familyId)
    if (!family) throw new Error('Família não criada.')
    const command: PrepareFamilyProfileCommand = {
      requestId: randomUUID(),
      familyId,
      expectedFamilyVersion: family.version,
      source: { kind: 'purchase', id: randomUUID(), version: 3 },
      child: { name: 'Criança Sintética', publicNickname: 'Criador', birthDate: '2017-01-02' },
      declaration: {
        policyId: document.id,
        policyVersion: document.policyVersion,
        textVersion: document.textVersion,
        reviewedBodySha256: document.bodySha256,
        confirmation: 'i_accept_responsibility_for_this_child',
      },
      ageDeclaration: {
        policyId: age.id,
        policyVersion: age.policyVersion,
        methodRef: method.id,
        reviewedBodySha256: age.bodySha256,
        confirmation: 'i_declare_birth_date_for_this_child',
      },
    }
    return {
      actor,
      command,
      repository: new DrizzleFamilyProfileCreationRepository(db().db, () => now, randomUUID),
    }
  }
  const intent = async (profileId: string) =>
    (
      await db()
        .db.select()
        .from(profileCreationIntents)
        .where(eq(profileCreationIntents.profileId, profileId))
    )[0]

  async function admission(
    regularize = false,
    invite = false,
    policyOptions: { validitySeconds?: number } = {},
  ) {
    const p = await published(regularize, invite, true, policyOptions),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    let time = now.getTime(),
      reserveFailure = false,
      materializeFailure = false,
      cancelFailure = false
    let afterMaterialize: (() => Promise<void>) | null = null
    const clock = () => new Date(time),
      repository = new DrizzleFamilyAdmissionRepository(db().db, clock, randomUUID)
    const reservations: FamilyProfileReservationCommand[] = [],
      cancellations: CancelFamilyProfileReservationCommand[] = []
    const capacity: ProfileCapacityGateway = {
      async reserve(command) {
        reservations.push(command)
        if (reserveFailure) return { state: 'conflict', code: 'PROFILE_CAPACITY_FULL' }
        return {
          state: 'reserved',
          receipt: {
            operationId: command.operationId,
            allocationId: command.allocationId,
            profileId: command.learner.profileId,
            source: command.source,
            allocationVersion: 1,
            status: 'reserved',
            checkedAt: clock().toISOString(),
            validUntil: new Date(time + 2000).toISOString(),
          },
        }
      },
      async cancel(command) {
        cancellations.push(command)
        if (cancelFailure) {
          cancelFailure = false
          return { state: 'unavailable' }
        }
        return {
          state: 'cancelled',
          receipt: {
            operationId: command.operationId,
            reservationOperationId: command.reservation.operationId,
            allocationId: command.reservation.allocationId,
            profileId: command.reservation.learner.profileId,
            source: command.reservation.source,
            status: 'cancelled',
          },
        }
      },
    }
    let materializations = 0
    const learner: LearnerMaterializationGateway = {
      async materialize(command) {
        materializations++
        if (materializeFailure) {
          materializeFailure = false
          return { state: 'unavailable' }
        }
        await afterMaterialize?.()
        afterMaterialize = null
        if (command.learner.custody.kind !== 'family_account') throw new Error('Fixture inválida.')
        return {
          state: 'materialized',
          receipt: {
            purpose: command.purpose,
            admissionAttemptId: command.admissionAttemptId,
            authProfileCreatedAtUTC6: command.authProfileCreatedAtUTC6,
            sourceHash: command.sourceHash,
            requestHash: learnerMaterializationV2RequestHash(command),
            operationId: command.operationId,
            profileId: command.learner.profileId,
            familyId: command.learner.custody.familyId,
            creatorAccountSnapshotId: command.creatorAccountSnapshotId,
            policyVersion: 1,
            status: 'materialized',
          },
        }
      },
    }
    const service = new FamilyAdmissionService(repository, capacity, learner, clock, {
      debug() {},
      info() {},
      warn() {},
      error() {},
    })
    const currentAttempt = async () => {
      const [row] = await db()
        .db.select({ attempt: profileAdmissionAttempts })
        .from(profileAdmissions)
        .innerJoin(
          profileAdmissionAttempts,
          eq(profileAdmissionAttempts.id, profileAdmissions.currentAttemptId),
        )
        .where(eq(profileAdmissions.profileId, prepared.profileId))
      if (!row) throw new Error('Tentativa ausente.')
      return row.attempt
    }
    return {
      ...h,
      policy: p,
      prepared,
      clock,
      repository,
      service,
      reservations,
      cancellations,
      currentAttempt,
      capacity,
      learner,
      materializations: () => materializations,
      advance: (ms: number) => {
        time += ms
      },
      failMaterializationOnce: () => {
        materializeFailure = true
      },
      failCancellationOnce: () => {
        cancelFailure = true
      },
      setSourceFull: (value: boolean) => {
        reserveFailure = value
      },
      afterMaterialize: (action: () => Promise<void>) => {
        afterMaterialize = action
      },
      next: () => service.processNext(clock(), new Date(time + 30_000), prepared.profileId),
    }
  }

  test('recuperação própria conserva perfil entre sessões e ACK não apaga o recibo nem altera seu replay', async () => {
    const h = await admission(),
      requests = new DrizzleFamilyProfileRequestRepository(db().db, h.clock, randomUUID),
      ref = { kind: 'create' as const, requestId: h.command.requestId },
      result = await requests.read(h.actor, ref),
      sessionId = randomUUID()
    expect(result).toEqual({
      ...ref,
      state: 'recorded',
      profileLabel: h.command.child.publicNickname,
      preparation: h.prepared,
    })
    expect(JSON.stringify(result)).not.toContain(h.command.child.name)
    expect(JSON.stringify(result)).not.toContain(h.command.child.birthDate)
    await regularFamily(sessionId, h.actor.actorId)
    const reentered = { ...h.actor, sessionId }
    expect(await requests.read(reentered, ref)).toEqual(result)
    expect(
      (await requests.list(reentered, { kind: 'create', cursor: null, limit: 1 })).requests,
    ).toEqual([result])
    const acknowledged = await requests.acknowledge(reentered, ref)
    h.advance(1)
    expect(await requests.acknowledge(reentered, ref)).toEqual(acknowledged)
    expect(
      (await requests.list(reentered, { kind: 'create', cursor: null, limit: 1 })).requests,
    ).toHaveLength(0)
    expect(await requests.read(reentered, ref)).toEqual(result)
    const preparation = new DrizzleFamilyProfileCreationRepository(db().db, h.clock, randomUUID)
    expect(await preparation.prepare(reentered, h.command)).toEqual(h.prepared)
    expect((await intent(h.prepared.profileId))?.acknowledgedAt?.toISOString()).toBe(
      acknowledged.acknowledgedAt,
    )
  })

  test('recuperação não confunde perda de responsabilidade com ausência e isola nonces entre pessoas', async () => {
    const h = await admission(),
      other = await home(h.policy.document),
      requests = new DrizzleFamilyProfileRequestRepository(db().db, h.clock, randomUUID),
      ref = { kind: 'create' as const, requestId: h.command.requestId }
    expect(await requests.read(other.actor, ref)).toEqual({ ...ref, state: 'not_observed' })
    expect(await code(() => requests.acknowledge(other.actor, ref))).toBe('PROFILE_NOT_FOUND')
    expect((await requests.closeIfUncommitted(other.actor, ref)).state).toBe(
      'closed_without_effect',
    )
    expect((await requests.read(h.actor, ref)).state).toBe('recorded')
    await db()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now })
      .where(eq(profileGuardians.profileId, h.prepared.profileId))
    expect(await requests.read(h.actor, ref)).toEqual({ ...ref, state: 'recorded_unavailable' })
    expect(
      (await requests.list(h.actor, { kind: 'create', cursor: null, limit: 20 })).requests,
    ).toEqual([{ ...ref, state: 'recorded_unavailable' }])
  })

  test('encerramento negativo cerca o POST tardio sem criar criança; repetição conserva o recibo', async () => {
    const p = await published(),
      h = await home(p.document),
      requests = new DrizzleFamilyProfileRequestRepository(db().db, () => now, randomUUID),
      ref = { kind: 'create' as const, requestId: h.command.requestId }
    expect(await requests.read(h.actor, ref)).toEqual({ ...ref, state: 'not_observed' })
    const closed = await requests.closeIfUncommitted(h.actor, ref)
    expect(closed.state).toBe('closed_without_effect')
    expect(await requests.closeIfUncommitted(h.actor, ref)).toEqual(closed)
    expect(await code(() => h.repository.prepare(h.actor, h.command))).toBe(
      'PROFILE_CREATION_CONFLICT',
    )
    expect(
      await db().db.select().from(profiles).where(eq(profiles.accountUserId, h.actor.actorId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(closedProfileRequests)
        .where(eq(closedProfileRequests.userId, h.actor.actorId)),
    ).toHaveLength(1)
  })

  test('fechamento depois do commit recupera criação e nunca cancela perfil existente', async () => {
    const h = await admission(),
      requests = new DrizzleFamilyProfileRequestRepository(db().db, h.clock, randomUUID),
      ref = { kind: 'create' as const, requestId: h.command.requestId }
    expect(await requests.closeIfUncommitted(h.actor, ref)).toEqual({
      ...ref,
      state: 'recorded',
      profileLabel: h.command.child.publicNickname,
      preparation: h.prepared,
    })
    expect(
      await db()
        .db.select()
        .from(closedProfileRequests)
        .where(eq(closedProfileRequests.userId, h.actor.actorId)),
    ).toHaveLength(0)
    expect((await h.currentAttempt()).state).toBe('pending')
  })

  test('janela vencida ou relógio recuado desfazem tombstone, ACK e auditoria', async () => {
    for (const offset of [2000, -1]) {
      const p = await published(),
        h = await home(p.document),
        ref = { kind: 'create' as const, requestId: h.command.requestId }
      let calls = 0
      const failing = new DrizzleFamilyProfileRequestRepository(
        db().db,
        () => new Date(now.getTime() + (calls++ === 0 ? 0 : offset)),
        randomUUID,
      )
      expect(await code(() => failing.closeIfUncommitted(h.actor, ref))).toBe(
        'FAMILY_AUTHORITY_UNAVAILABLE',
      )
      expect(
        await db()
          .db.select()
          .from(closedProfileRequests)
          .where(eq(closedProfileRequests.userId, h.actor.actorId)),
      ).toHaveLength(0)
      expect(
        await db().db.select().from(auditLogs).where(eq(auditLogs.requestId, ref.requestId)),
      ).toHaveLength(0)
      const prepared = await h.repository.prepare(h.actor, h.command)
      const beforeAudit = await db()
        .db.select()
        .from(auditLogs)
        .where(eq(auditLogs.requestId, ref.requestId))
      calls = 0
      expect(await code(() => failing.acknowledge(h.actor, ref))).toBe(
        'FAMILY_AUTHORITY_UNAVAILABLE',
      )
      expect((await intent(prepared.profileId))?.acknowledgedAt).toBeNull()
      expect(
        await db().db.select().from(auditLogs).where(eq(auditLogs.requestId, ref.requestId)),
      ).toHaveLength(beforeAudit.length)
    }
  })

  test('recuperação da troca separa tentativa registrada da atual; fechamento por tipo cerca só o comando certo', async () => {
    const h = await admission(),
      current = await h.currentAttempt(),
      requests = new DrizzleFamilyProfileRequestRepository(db().db, h.clock, randomUUID),
      closedRef = { kind: 'change' as const, requestId: h.command.requestId },
      command = {
        requestId: closedRef.requestId,
        profileId: h.prepared.profileId,
        expectedAttemptId: current.id,
        expectedVersion: current.version,
        action: 'replace_source' as const,
        source: { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      }
    expect((await requests.closeIfUncommitted(h.actor, closedRef)).state).toBe(
      'closed_without_effect',
    )
    expect(await code(() => h.repository.change(h.actor, command))).toBe(
      'PROFILE_CREATION_CONFLICT',
    )
    expect(
      (await requests.read(h.actor, { kind: 'create', requestId: h.command.requestId })).state,
    ).toBe('recorded')
    const changedCommand = { ...command, requestId: randomUUID() },
      changed = await h.repository.change(h.actor, changedCommand),
      ref = { kind: 'change' as const, requestId: changedCommand.requestId },
      recovered = await requests.read(h.actor, ref),
      live = await h.repository.view(h.actor, h.prepared.profileId)
    expect(recovered).toEqual({
      ...ref,
      state: 'recorded',
      profileId: h.prepared.profileId,
      recordedAttemptId: changed.attemptId,
      familyId: h.prepared.familyId,
      profileLabel: h.command.child.publicNickname,
    })
    expect(live.attemptId).not.toBe(changed.attemptId)
    expect(live.state).toBe('cancelling')
    expect(await requests.closeIfUncommitted(h.actor, ref)).toEqual(recovered)
    expect(
      (await requests.list(h.actor, { kind: 'change', cursor: null, limit: 1 })).requests,
    ).toEqual([recovered])
    await requests.acknowledge(h.actor, ref)
    expect(
      (await requests.list(h.actor, { kind: 'change', cursor: null, limit: 1 })).requests,
    ).toHaveLength(0)
    expect(await requests.read(h.actor, ref)).toEqual(recovered)
  })

  test('lista de recuperação usa cursor estável sem reconhecer registros durante a leitura', async () => {
    const h = await admission(),
      requests = new DrizzleFamilyProfileRequestRepository(db().db, h.clock, randomUUID),
      creation = new DrizzleFamilyProfileCreationRepository(db().db, h.clock, randomUUID),
      nextId = randomUUID()
    await creation.prepare(h.actor, {
      ...h.command,
      requestId: nextId,
      child: { ...h.command.child, name: 'Outra criança' },
    })
    const first = await requests.list(h.actor, { kind: 'create', cursor: null, limit: 1 })
    expect(first.requests).toHaveLength(1)
    const firstRequest = first.requests[0]
    if (!firstRequest) throw new Error('Página esperada sem pedido.')
    expect(first.page.nextCursor).toBe(firstRequest.requestId)
    const second = await requests.list(h.actor, {
      kind: 'create',
      cursor: first.page.nextCursor,
      limit: 1,
    })
    expect(second.requests).toHaveLength(1)
    expect(second.page.nextCursor).toBeNull()
    expect([...first.requests, ...second.requests].map((item) => item.requestId)).toEqual(
      [h.command.requestId, nextId].sort(),
    )
    expect(
      (await requests.list(h.actor, { kind: 'create', cursor: null, limit: 20 })).requests,
    ).toHaveLength(2)
    expect((await intent(h.prepared.profileId))?.acknowledgedAt).toBeNull()
  })

  test('fechamento e criação concorrentes respeitam a ordem real da cerca do ator', async () => {
    for (const first of ['close', 'prepare'] as const) {
      const p = await published(),
        h = await home(p.document),
        requests = new DrizzleFamilyProfileRequestRepository(db().db, () => now, randomUUID),
        ref = { kind: 'create' as const, requestId: h.command.requestId },
        key = `profile:${h.actor.actorId}`,
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        holder = db().sql.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
          ready.resolve()
          await release.promise
        }),
        start = (kind: 'close' | 'prepare') =>
          kind === 'close'
            ? requests.closeIfUncommitted(h.actor, ref)
            : h.repository.prepare(h.actor, h.command),
        settle = (promise: Promise<unknown>) =>
          promise.then(
            (value) => ({ status: 'fulfilled' as const, value }),
            (reason: unknown) => ({ status: 'rejected' as const, reason }),
          ),
        waitFor = async (count: number) => {
          const deadline = performance.now() + 1000
          while (performance.now() < deadline) {
            const [row] = await db().sql<{ n: number }[]>`select count(*)::int as n from pg_locks
              where locktype='advisory' and not granted
              and database=(select oid from pg_database where datname=current_database())
              and classid::bigint=((hashtextextended(${key},0)>>32)&4294967295)
              and objid::bigint=(hashtextextended(${key},0)&4294967295)`
            if ((row?.n ?? 0) >= count) return
            await new Promise((resolve) => setTimeout(resolve, 5))
          }
          throw new Error(`A cerca não mostrou ${count} pedidos esperando.`)
        }
      await ready.promise
      const firstPending = settle(start(first))
      let secondPending: ReturnType<typeof settle> | undefined
      try {
        await waitFor(1)
        secondPending = settle(start(first === 'close' ? 'prepare' : 'close'))
        await waitFor(2)
      } finally {
        release.resolve()
        await holder
        await firstPending
        await secondPending
      }
      const outcomes = await Promise.all([firstPending, secondPending])
      if (first === 'close') {
        const closed = outcomes[0]
        if (closed?.status !== 'fulfilled') throw new Error('Fechamento deveria ganhar a cerca.')
        expect(FamilyProfileRequestResolutionSchema.parse(closed.value).state).toBe(
          'closed_without_effect',
        )
        expect(outcomes[1]?.status).toBe('rejected')
        expect(
          await db().db.select().from(profiles).where(eq(profiles.accountUserId, h.actor.actorId)),
        ).toHaveLength(0)
      } else {
        expect(outcomes.map((item) => item?.status)).toEqual(['fulfilled', 'fulfilled'])
        expect(
          await db().db.select().from(profiles).where(eq(profiles.accountUserId, h.actor.actorId)),
        ).toHaveLength(1)
        expect(
          await db()
            .db.select()
            .from(closedProfileRequests)
            .where(eq(closedProfileRequests.userId, h.actor.actorId)),
        ).toHaveLength(0)
      }
    }
  })

  test('diretório de criação filtra gestão atual antes do limite sem promover vínculo só financeiro', async () => {
    const p = await published(),
      h = await home(p.document),
      manageable: [string, string] = [
        'ffffffff-ffff-4fff-8fff-fffffffffff0',
        'ffffffff-ffff-4fff-8fff-fffffffffff1',
      ],
      directory = new DrizzleFamilyProfileDirectory(db().db, () => now)
    await db()
      .db.update(familyMembers)
      .set({ endsAt: now })
      .where(eq(familyMembers.userId, h.actor.actorId))
    const billing: FamilyMemberPermission[] = ['manage_billing'],
      management: FamilyMemberPermission[] = ['manage_family']
    const entries = [
      ...[
        '00000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-000000000002',
        '00000000-0000-4000-8000-000000000003',
      ].map((id) => ({
        id,
        permissions: billing,
        startsAt: now,
        endsAt: null,
      })),
      {
        id: '00000000-0000-4000-8000-000000000004',
        permissions: management,
        startsAt: now,
        endsAt: now,
      },
      {
        id: '00000000-0000-4000-8000-000000000005',
        permissions: management,
        startsAt: new Date(now.getTime() + 1000),
        endsAt: null,
      },
      ...manageable.map((id) => ({
        id,
        permissions: management,
        startsAt: now,
        endsAt: new Date(now.getTime() + 1000),
      })),
    ]
    for (const [index, entry] of entries.entries()) {
      const ownerId = await user()
      await db()
        .db.update(users)
        .set({ firstName: `Gestor ${index}` })
        .where(eq(users.id, ownerId))
      await db().db.insert(familyAccounts).values({
        id: entry.id,
        principalUserId: ownerId,
        state: 'active',
        createdAt: now,
        updatedAt: now,
      })
      await db().db.insert(familyMembers).values({
        familyId: entry.id,
        userId: h.actor.actorId,
        permissions: entry.permissions,
        startsAt: entry.startsAt,
        endsAt: entry.endsAt,
      })
    }
    const first = await directory.list(h.actor, { cursor: null, limit: 1 })
    expect(first.families.map((item) => item.familyId)).toEqual([manageable[0]])
    expect(first.page.nextCursor).toBe(manageable[0])
    expect(first.families[0]?.label).toBe('Família de Gestor 5 Sintética')
    expect(JSON.stringify(first)).not.toContain('@example.test')
    const next = await directory.list(h.actor, { cursor: first.page.nextCursor, limit: 1 })
    expect(next.families.map((item) => item.familyId)).toEqual([manageable[1]])
    expect(next.page.nextCursor).toBeNull()
    let ticks = 0
    const expires = new DrizzleFamilyProfileDirectory(
      db().db,
      () => new Date(now.getTime() + (ticks++ === 0 ? 0 : 1000)),
    )
    expect(await code(() => expires.list(h.actor, { cursor: null, limit: 1 }))).toBe(
      'FAMILY_AUTHORITY_UNAVAILABLE',
    )
  })

  test('tentativa inicial usa o mesmo job e fonte imutável; worker conclui só após reconferir reserva', async () => {
    const h = await admission(),
      original = await intent(h.prepared.profileId),
      attempt = await h.currentAttempt()
    expect(attempt).toMatchObject({
      sourceId: original?.sourceId,
      sourceVersion: original?.sourceVersion,
      allocationId: original?.allocationId,
      reservationOperationId: original?.reservationOperationId,
      authorityRef: original?.authorityRef,
      state: 'pending',
    })
    expect(await h.next()).toBe(true)
    expect(h.reservations).toHaveLength(2)
    expect(h.reservations[0]).toEqual(h.reservations[1])
    expect((await h.currentAttempt()).state).toBe('admitted')
    expect(
      (await db().db.select().from(profiles).where(eq(profiles.id, h.prepared.profileId)))[0]
        ?.admissionState,
    ).toBe('ready')
    expect(await intent(h.prepared.profileId)).toEqual(original)
    expect(await h.next()).toBe(false)
  })

  test('perda de resposta depois de reservar retenta o mesmo perfil, fonte e operações', async () => {
    const h = await admission(),
      original = await intent(h.prepared.profileId)
    h.failMaterializationOnce()
    await h.next()
    expect((await h.currentAttempt()).state).toBe('pending')
    expect(await h.next()).toBe(false)
    h.advance(1001)
    await h.next()
    expect((await h.currentAttempt()).state).toBe('admitted')
    expect(h.reservations).toHaveLength(3)
    expect(new Set(h.reservations.map((r) => r.operationId)).size).toBe(1)
    expect(await intent(h.prepared.profileId)).toEqual(original)
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(1)
  })

  test('fonte cheia compensa antes de pedir ação e nova fonte conserva a criança', async () => {
    const h = await admission(),
      original = await intent(h.prepared.profileId)
    h.setSourceFull(true)
    await h.next()
    expect((await h.currentAttempt()).state).toBe('cancelling')
    await h.next()
    const previous = await h.currentAttempt()
    expect(previous.state).toBe('needs_action')
    expect(previous.failureCode).toBe('PROFILE_CAPACITY_FULL')
    expect(await h.next()).toBe(false)
    const command = {
      requestId: randomUUID(),
      profileId: h.prepared.profileId,
      expectedAttemptId: previous.id,
      expectedVersion: previous.version,
      action: 'replace_source' as const,
      source: { kind: 'purchase' as const, id: randomUUID(), version: 1 },
    }
    const successor = await h.repository.change(h.actor, command)
    expect(successor.state).toBe('pending')
    expect(successor.attemptId).not.toBe(previous.id)
    expect(await h.repository.change(h.actor, command)).toEqual(successor)
    expect(
      await failure(() =>
        h.repository.change(h.actor, {
          ...command,
          source: { ...command.source, id: randomUUID() },
        }),
      ),
    ).toBeDefined()
    h.setSourceFull(false)
    await h.next()
    expect((await h.currentAttempt()).state).toBe('admitted')
    expect(h.cancellations[0]?.reservation.operationId).toBe(previous.reservationOperationId)
    expect(await intent(h.prepared.profileId)).toEqual(original)
  })

  test('replay da troca conserva resultado depois de worker admitir a sucessora', async () => {
    const h = await admission(),
      before = await h.currentAttempt()
    h.setSourceFull(true)
    await h.next()
    await h.next()
    const current = await h.currentAttempt()
    const command = {
      requestId: randomUUID(),
      profileId: h.prepared.profileId,
      expectedAttemptId: current.id,
      expectedVersion: current.version,
      action: 'replace_source' as const,
      source: { kind: 'purchase' as const, id: randomUUID(), version: 1 },
    }
    const changed = await h.repository.change(h.actor, command)
    h.setSourceFull(false)
    await h.next()
    expect(await h.repository.change(h.actor, command)).toMatchObject({
      attemptId: changed.attemptId,
      state: 'admitted',
    })
    expect((await h.currentAttempt()).id).not.toBe(before.id)
  })

  test('exclusão definitiva: o perfil criado pelo fluxo da família sai, com a admissão e as tentativas', async () => {
    const h = await admission(false, true, { validitySeconds: 30 * 86_400 })
    await h.next()
    const profileId = h.prepared.profileId
    const operationId = randomUUID()
    const removal = new DrizzleLearnerRemovalRepository(db().db, h.clock)
    await removal.request(h.actor, profileId, operationId)
    h.advance(8 * 86_400_000)
    const peer = {
      namespace: 'members' as const,
      async purge(request: LearnerRemovalPeerRequest) {
        const base = {
          namespace: 'members' as const,
          operationId: request.operationId,
          target: request.target,
          state: 'peer_purged' as const,
          purposeHash: request.expectedPurposeHash,
          policy: 'members-learner-v2',
          completedAt: h.clock().toISOString(),
          deleted: {},
          queued: {},
          retained: {},
        }
        return { ...base, receiptHash: learnerRemovalPeerReceiptHash(base) }
      },
    }
    const worker = new LearnerRemovalWorker(removal, [peer], createLogger({ level: 'error' }))
    expect((await worker.runCycle(50))[operationId]).toBe('finalized')
    expect(await db().db.select().from(profiles).where(eq(profiles.id, profileId))).toEqual([])
    expect(
      await db()
        .db.select()
        .from(profileAdmissionAttempts)
        .where(eq(profileAdmissionAttempts.profileId, profileId)),
    ).toEqual([])
    expect(
      await db()
        .db.select()
        .from(profileAdmissions)
        .where(eq(profileAdmissions.profileId, profileId)),
    ).toEqual([])
  })

  test('cancelamento de needs_action encerra job e tentativa sem apagar criança', async () => {
    const h = await admission()
    h.setSourceFull(true)
    await h.next()
    await h.next()
    const current = await h.currentAttempt()
    const command = {
      requestId: randomUUID(),
      profileId: h.prepared.profileId,
      expectedAttemptId: current.id,
      expectedVersion: current.version,
      action: 'cancel' as const,
    }
    expect(await h.repository.change(h.actor, command)).toMatchObject({ state: 'cancelled' })
    expect(await h.repository.change(h.actor, command)).toMatchObject({ state: 'cancelled' })
    expect(
      (
        await db()
          .db.select()
          .from(profileAdmissions)
          .where(eq(profileAdmissions.profileId, h.prepared.profileId))
      )[0]?.status,
    ).toBe('cancelled')
    expect(
      await db().db.select().from(profiles).where(eq(profiles.id, h.prepared.profileId)),
    ).toHaveLength(1)
    expect(h.cancellations).toHaveLength(1)
    expect(await h.next()).toBe(false)
  })

  test('troca durante RPC invalida ACK antigo e sucessora espera cancelamento confirmado', async () => {
    const h = await admission(),
      original = await intent(h.prepared.profileId),
      before = await h.currentAttempt(),
      newSource = randomUUID()
    h.afterMaterialize(async () => {
      await h.repository.change(h.actor, {
        requestId: randomUUID(),
        profileId: h.prepared.profileId,
        expectedAttemptId: before.id,
        expectedVersion: before.version,
        action: 'replace_source',
        source: { kind: 'purchase', id: newSource, version: 1 },
      })
    })
    await h.next()
    expect((await h.currentAttempt()).state).toBe('cancelling')
    expect(
      (await db().db.select().from(profiles).where(eq(profiles.id, h.prepared.profileId)))[0]
        ?.admissionState,
    ).toBe('pending')
    expect(
      await failure(() =>
        h.repository.change(h.actor, {
          requestId: randomUUID(),
          profileId: h.prepared.profileId,
          expectedAttemptId: before.id,
          expectedVersion: before.version + 1,
          action: 'replace_source',
          source: { kind: 'purchase', id: randomUUID(), version: 1 },
        }),
      ),
    ).toBeDefined()
    h.failCancellationOnce()
    await h.next()
    expect((await h.currentAttempt()).state).toBe('cancelling')
    expect(h.reservations.some((r) => r.source.id === newSource)).toBe(false)
    h.advance(4001)
    await h.next()
    expect((await h.currentAttempt()).state).toBe('pending')
    expect(h.cancellations).toHaveLength(2)
    expect(h.cancellations[0]).toEqual(h.cancellations[1])
    await h.next()
    expect((await h.currentAttempt()).state).toBe('admitted')
    expect(h.reservations.at(-1)?.source.id).toBe(newSource)
    expect(await intent(h.prepared.profileId)).toEqual(original)
  })

  test.each([
    'guardian',
    'age',
    'custody',
  ] as const)('mudança atual de %s durante RPC impede ready e exige compensação', async (kind) => {
    const h = await admission()
    h.afterMaterialize(async () => {
      if (kind === 'guardian')
        await db()
          .db.update(profileGuardians)
          .set({ state: 'revoked', endsAt: now })
          .where(eq(profileGuardians.profileId, h.prepared.profileId))
      else if (kind === 'age')
        await db()
          .db.update(profiles)
          .set({ ageVersion: sql`${profiles.ageVersion} + 1` })
          .where(eq(profiles.id, h.prepared.profileId))
      else
        await db()
          .db.update(profiles)
          .set({ status: 'archived' })
          .where(eq(profiles.id, h.prepared.profileId))
    })
    await h.next()
    expect((await h.currentAttempt()).state).toBe('cancelling')
    expect(
      (await db().db.select().from(profiles).where(eq(profiles.id, h.prepared.profileId)))[0]
        ?.admissionState,
    ).toBe('pending')
    await h.next()
    expect((await h.currentAttempt()).state).toBe('needs_action')
    expect(h.cancellations).toHaveLength(1)
  })

  test('V2 usa UTC6 da criação original e ACK de outra geração não completa', async () => {
    const h = await admission(),
      profileId = h.prepared.profileId
    await db()
      .sql`update auth.profiles set created_at=date_trunc('second',created_at)+interval '0.654321 seconds' where id=${profileId}::uuid`
    await db()
      .sql`update auth.profile_creation_intents i set created_at=p.created_at from auth.profiles p where p.id=i.profile_id and p.id=${profileId}::uuid`
    const job = await h.repository.claim(
      h.clock(),
      new Date(h.clock().getTime() + 30000),
      profileId,
    )
    if (!job) throw new Error('Job V2 ausente.')
    expect(job.materialization.authProfileCreatedAtUTC6).toEndWith('.654321Z')
    expect(job.materialization.creation.createdAtUTC6).toBe(
      job.materialization.authProfileCreatedAtUTC6,
    )
    const reserved = await h.capacity.reserve(job.reservation),
      materialized = await h.learner.materialize(job.materialization)
    if (reserved.state !== 'reserved' || materialized.state !== 'materialized')
      throw new Error('ACK ausente.')
    expect(
      await h.repository.complete(job, reserved.receipt, {
        ...materialized.receipt,
        authProfileCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
      }),
    ).toBe('unavailable')
    expect((await h.currentAttempt()).state).toBe('pending')
    expect(await h.repository.complete(job, reserved.receipt, materialized.receipt)).toBe('ready')
  })

  test('job V2 antigo não adota birth novo e poison não impede a próxima criança', async () => {
    const first = await admission(),
      second = await admission(),
      profileId = first.prepared.profileId
    await db()
      .sql`update auth.profiles set created_at=created_at+interval '1 microsecond' where id=${profileId}::uuid`
    const at = first.clock()
    await db()
      .sql`update auth.profile_admissions set next_attempt_at=${new Date(at.getTime() - 86400000).toISOString()}::timestamptz where profile_id=${profileId}::uuid`
    await db()
      .sql`update auth.profile_admissions set next_attempt_at=${new Date(at.getTime() - 86399999).toISOString()}::timestamptz where profile_id=${second.prepared.profileId}::uuid`
    const next = await first.repository.claim(at, new Date(at.getTime() + 30000))
    expect(next?.profileId).toBe(second.prepared.profileId)
    expect(await first.currentAttempt()).toMatchObject({
      state: 'needs_action',
      failureCode: 'PROFILE_CUSTODY_CHANGED',
    })
    expect(first.reservations).toHaveLength(0)
    expect(first.cancellations).toHaveLength(0)
    expect(second.cancellations).toHaveLength(0)
  })

  test('complete V2 revalida a criação mesmo após materialização aceita', async () => {
    const h = await admission(),
      profileId = h.prepared.profileId,
      job = await h.repository.claim(h.clock(), new Date(h.clock().getTime() + 30000), profileId)
    if (!job) throw new Error('Job V2 ausente.')
    const reserved = await h.capacity.reserve(job.reservation),
      materialized = await h.learner.materialize(job.materialization)
    if (reserved.state !== 'reserved' || materialized.state !== 'materialized')
      throw new Error('ACK ausente.')
    await db()
      .sql`update auth.profiles set created_at=created_at+interval '1 microsecond' where id=${profileId}::uuid`
    expect(await h.repository.complete(job, reserved.receipt, materialized.receipt)).toBe('lost')
    expect(
      (await db().db.select().from(profiles).where(eq(profiles.id, profileId)))[0]?.admissionState,
    ).toBe('pending')
    h.advance(30001)
    expect(
      await h.repository.claim(h.clock(), new Date(h.clock().getTime() + 30000), profileId),
    ).toBeNull()
    expect((await h.currentAttempt()).state).toBe('needs_action')
  })

  test('duas reivindicações concorrentes entregam uma só lease para a mesma tentativa', async () => {
    const h = await admission()
    const jobs = await Promise.all([
      h.repository.claim(h.clock(), new Date(h.clock().getTime() + 30_000), h.prepared.profileId),
      h.repository.claim(h.clock(), new Date(h.clock().getTime() + 30_000), h.prepared.profileId),
    ])
    expect(jobs.filter(Boolean)).toHaveLength(1)
  })

  test('lease expirada e ACK antigo não concluem tentativa reivindicada novamente', async () => {
    const h = await admission()
    const old = await h.repository.claim(
      h.clock(),
      new Date(h.clock().getTime() + 30_000),
      h.prepared.profileId,
    )
    if (!old) throw new Error('Lease ausente.')
    h.advance(30_001)
    const current = await h.repository.claim(
      h.clock(),
      new Date(h.clock().getTime() + 30_000),
      h.prepared.profileId,
    )
    if (!current) throw new Error('Lease nova ausente.')
    const reserved = await h.capacity.reserve(current.reservation),
      materialized = await h.learner.materialize(current.materialization)
    if (reserved.state !== 'reserved' || materialized.state !== 'materialized')
      throw new Error('ACK ausente.')
    expect(await h.repository.complete(old, reserved.receipt, materialized.receipt)).toBe('lost')
    expect(await h.repository.complete(current, reserved.receipt, materialized.receipt)).toBe(
      'ready',
    )
  })

  test('FK impede job de apontar tentativa pertencente a outra criança', async () => {
    const a = await admission(),
      b = await admission(),
      other = await b.currentAttempt()
    expect(
      await code(() =>
        db()
          .db.update(profileAdmissions)
          .set({ currentAttemptId: other.id })
          .where(eq(profileAdmissions.profileId, a.prepared.profileId)),
      ),
    ).toBe('23503')
  })

  test('perfil familiar nativo não anuncia pagador legado e publica alocação para a coorte', async () => {
    const h = await storageStudent()
    const stored = await h.storageRepository.read(h.storageActor)
    if (stored.state !== 'resolved') throw new Error('Scope real não resolvido.')
    const [lifecycle] = await readLearnerProfileLifecycleFacts(db().db, [h.prepared.profileId])
    if (!lifecycle?.profile) throw new Error('Perfil real ausente.')
    const target = { identity: stored.identity, generationCreatedAt: lifecycle.profile.createdAt }
    const legacy = await db().db.transaction((tx) =>
      readSubjectFinancialFactsOn(tx, target, async () => {}),
    )
    expect(legacy).toMatchObject({
      state: 'observed',
      financialOrigin: { state: 'unqualified', reason: 'financial_source_unproven' },
    })
    const answer = await new DrizzleRankingCohortFactsRepository(db().db, h.clock).read({
      purpose: 'ranking_cohort_facts_v1',
      operationId: randomUUID(),
      targets: [target],
      window: {
        checkedAt: h.clock().toISOString(),
        validUntil: new Date(h.clock().getTime() + 2000).toISOString(),
      },
    })
    expect(answer.records[0]?.result).toMatchObject({
      state: 'observed',
      lifecycle: { profile: { creatorAccountSnapshotId: h.actor.actorId } },
      financialOrigin: {
        state: 'known',
        kind: 'profile_allocation',
        accountId: null,
        familyId: h.command.familyId,
      },
    })
  })

  test.each([
    'session',
    'guardian',
    'membership',
  ] as const)('troca exige %s atual inclusive no reenvio', async (kind) => {
    const h = await admission(),
      current = await h.currentAttempt()
    const command = {
      requestId: randomUUID(),
      profileId: h.prepared.profileId,
      expectedAttemptId: current.id,
      expectedVersion: current.version,
      action: 'cancel' as const,
    }
    await h.repository.change(h.actor, command)
    if (kind === 'session')
      await db()
        .db.update(refreshTokenFamilies)
        .set({ revokedAt: now })
        .where(eq(refreshTokenFamilies.id, h.actor.sessionId))
    else if (kind === 'guardian')
      await db()
        .db.update(profileGuardians)
        .set({ state: 'revoked', endsAt: now })
        .where(eq(profileGuardians.profileId, h.prepared.profileId))
    else
      await db()
        .db.update(familyMembers)
        .set({ endsAt: now })
        .where(eq(familyMembers.familyId, h.command.familyId))
    expect(await failure(() => h.repository.change(h.actor, command))).toBeDefined()
    expect((await h.currentAttempt()).state).toBe('cancelling')
  })

  test('prazo da reserva que vence durante UPDATE final desfaz ready, tentativa e job', async () => {
    const h = await admission(),
      job = await h.repository.claim(
        h.clock(),
        new Date(h.clock().getTime() + 30_000),
        h.prepared.profileId,
      )
    if (!job) throw new Error('Lease ausente.')
    const reserved = await h.capacity.reserve(job.reservation),
      materialized = await h.learner.materialize(job.materialization)
    if (reserved.state !== 'reserved' || materialized.state !== 'materialized')
      throw new Error('ACK ausente.')
    await db().db.execute(
      sql`create function auth.test_block_admission_ready() returns trigger language plpgsql as $$ begin if NEW.admission_state = 'ready' and OLD.admission_state = 'pending' then perform pg_advisory_xact_lock(hashtextextended('family-admission-test:ready-write',0)); end if; return NEW; end $$`,
    )
    await db().db.execute(
      sql`create trigger test_block_admission_ready before update on auth.profiles for each row execute function auth.test_block_admission_ready()`,
    )
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = db().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('family-admission-test:ready-write',0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const completion = h.repository
      .complete(
        job,
        { ...reserved.receipt, validUntil: new Date(h.clock().getTime() + 1000).toISOString() },
        materialized.receipt,
      )
      .then(
        (value) => ({ value }),
        (error) => ({ error }),
      )
    try {
      let waiting = false
      for (let i = 0; i < 200 && !waiting; i++) {
        const rows = await db().db.execute(
          sql`select 1 from pg_stat_activity where datname = current_database() and wait_event = 'advisory' and query like ${'update "auth"."profiles"%'}`,
        )
        waiting = rows.length > 0
        if (!waiting) await new Promise((resolve) => setTimeout(resolve, 5))
      }
      expect(waiting).toBe(true)
      h.advance(1001)
      release.resolve()
      const result = await completion
      expect('error' in result).toBe(true)
    } finally {
      release.resolve()
      await holder
      await completion
      await db().db.execute(sql`drop trigger test_block_admission_ready on auth.profiles`)
      await db().db.execute(sql`drop function auth.test_block_admission_ready()`)
    }
    expect(
      (await db().db.select().from(profiles).where(eq(profiles.id, h.prepared.profileId)))[0]
        ?.admissionState,
    ).toBe('pending')
    expect((await h.currentAttempt()).state).toBe('pending')
    expect(
      (
        await db()
          .db.select()
          .from(profileAdmissions)
          .where(eq(profileAdmissions.profileId, h.prepared.profileId))
      )[0]?.status,
    ).toBe('pending')
  })

  async function storageStudent() {
    const h = await admission(false, true),
      recipient = await home(h.policy.document)
    await h.next()
    const invitations = new GuardianInvitationService(
      new DrizzleGuardianInvitationRepository(db().db, randomUUID, h.clock),
      h.clock,
      randomUUID,
    )
    const issued = await invitations.issue(
      h.actor,
      {
        profileId: h.prepared.profileId,
        recipientEmail: `${recipient.actor.actorId}@example.test`,
        permissions: ['organize_activities'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!issued.delivery) throw new Error('Convite ausente.')
    await invitations.accept(recipient.actor, issued.delivery.token, randomUUID(), true)
    const study = new DrizzleStudyAccessRepository(db().db, { clock: h.clock }),
      deviceHash = randomUUID().replaceAll('-', '').padEnd(64, '0'),
      sessionId = randomUUID()
    const created = await study.createGrant({
      accountUserId: recipient.actor.actorId,
      profileId: h.prepared.profileId,
      deviceHash,
      label: 'Aparelho sintético',
      expiresAt: new Date(h.clock().getTime() + 3600_000),
      now: h.clock(),
    })
    if (!created) throw new Error('Grant ausente.')
    const grant = await study.activate(deviceHash, h.prepared.profileId, sessionId, h.clock())
    if (!grant) throw new Error('Ativação ausente.')
    await db()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId: recipient.actor.actorId,
        kidsContext: { kind: 'student', sessionId, grantId: grant.id, deviceId: grant.deviceId },
        expiresAt: new Date(h.clock().getTime() + 3600_000),
        createdAt: h.clock(),
        updatedAt: h.clock(),
      })
    const actor = { userId: recipient.actor.actorId, profileId: h.prepared.profileId, sessionId }
    const repository = new DrizzleLearnerStorageRepository(db().db, h.clock)
    return { ...h, recipient, study, grant, storageActor: actor, storageRepository: repository }
  }

  test('identidade de armazenamento conserva criador A enquanto guardião B autoriza o estudo', async () => {
    const h = await storageStudent()
    const result = await h.storageRepository.read(h.storageActor)
    expect(result).toMatchObject({
      state: 'resolved',
      actor: h.storageActor,
      identity: {
        kind: 'learner_profile',
        profileId: h.prepared.profileId,
        creatorAccountSnapshotId: h.actor.actorId,
      },
    })
    if (result.state !== 'resolved') throw new Error('Scope real não resolvido.')
    expect(result.verifiedActor).toEqual({
      kind: 'learner',
      actorId: h.storageActor.userId,
      sessionId: h.storageActor.sessionId,
      effectiveProfileId: h.prepared.profileId,
      familyId: h.command.familyId,
      authorizationVersion: result.authorizationVersion,
      supportCaseId: null,
    })
    // B owns another financial family; the study context is the child's current custody.
    expect(h.recipient.actor.familyId).not.toBe(h.command.familyId)
    expect(h.storageActor.userId).not.toBe(h.actor.actorId)
    const origin = await new DrizzleLearnerLegacyAccessOriginV2Repository(db().db, h.clock).read({
      purpose: 'learner_legacy_access_origin_v2',
      actor: h.storageActor,
    })
    expect(origin).toMatchObject({
      state: 'resolved',
      identity: { creatorAccountSnapshotId: h.actor.actorId },
      financialOrigin: {
        kind: 'profile_allocation',
        accountId: null,
        familyId: h.command.familyId,
      },
    })
    expect(
      await new DrizzleAccessIdentityRepository(db().db, h.storageRepository).commercialProfile(
        h.prepared.profileId,
        h.clock(),
      ),
    ).toMatchObject({ model: 'profile_allocation' })
    // Unusable creator login proves this reader's independence; physical removal V2 is separate.
    await db().db.update(users).set({ status: 'blocked' }).where(eq(users.id, h.actor.actorId))
    expect(await h.storageRepository.read(h.storageActor)).toMatchObject({
      state: 'resolved',
      identity: { creatorAccountSnapshotId: h.actor.actorId },
    })
    expect(
      await db().db.select().from(profiles).where(eq(profiles.id, h.prepared.profileId)),
    ).toHaveLength(1)
  })

  test.each([
    'session',
    'guardian',
    'device',
    'profile',
  ] as const)('identidade de armazenamento revalida %s atual sem devolver proveniência na negativa', async (kind) => {
    const h = await storageStudent()
    if (kind === 'session')
      await db()
        .db.update(refreshTokenFamilies)
        .set({ revokedAt: now })
        .where(eq(refreshTokenFamilies.id, h.storageActor.sessionId))
    else if (kind === 'guardian')
      await db()
        .db.update(profileGuardians)
        .set({ state: 'revoked', endsAt: now })
        .where(eq(profileGuardians.userId, h.storageActor.userId))
    else if (kind === 'device')
      await h.study.suspend(
        (await db().db.select().from(studyDevices).where(eq(studyDevices.id, h.grant.deviceId)))[0]
          ?.tokenHash ?? '',
        h.clock(),
      )
    else
      await db()
        .db.update(profiles)
        .set({ status: 'archived' })
        .where(eq(profiles.id, h.prepared.profileId))
    expect(await h.storageRepository.read(h.storageActor)).toEqual({
      state: 'denied',
      actor: h.storageActor,
    })
  })

  test.each([
    'profile',
    'authorizer',
    'parent_session',
  ] as const)('identidade de armazenamento recusa contexto trocado de %s', async (kind) => {
    const h = await storageStudent()
    const actor =
      kind === 'profile'
        ? { ...h.storageActor, profileId: randomUUID() }
        : kind === 'authorizer'
          ? { ...h.storageActor, userId: h.actor.actorId }
          : { ...h.storageActor, sessionId: h.recipient.actor.sessionId }
    expect(await h.storageRepository.read(actor)).toEqual({ state: 'denied', actor })
  })

  test('origem canônica inconsistente não vira o delegador ou uma nova conta', async () => {
    const h = await storageStudent()
    await db()
      .db.update(profiles)
      .set({ accountUserId: h.recipient.actor.actorId })
      .where(eq(profiles.id, h.prepared.profileId))
    expect(await code(() => h.storageRepository.read(h.storageActor))).toBe(
      'STUDY_AUTHORITY_UNAVAILABLE',
    )
  })

  test('expiração durante leitura de identidade não devolve snapshot parcialmente autorizado', async () => {
    const h = await storageStudent()
    let calls = 0
    const repository = new DrizzleLearnerStorageRepository(
      db().db,
      () => new Date(h.clock().getTime() + (++calls > 1 ? 2000 : 0)),
    )
    expect(await code(() => repository.read(h.storageActor))).toBe('STUDY_AUTHORITY_UNAVAILABLE')
  })

  test('RPC de armazenamento é estrito e privado mesmo com repo e sessão reais', async () => {
    const h = await storageStudent(),
      app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const result = buildErrorResponse({
            code,
            error,
            logger: { debug() {}, info() {}, warn() {}, error() {} },
          })
          set.status = result.status
          return result.body
        })
        .use(
          learnerStorageRoutes({
            service: new ReadLearnerStorageService(h.storageRepository),
            internalToken: 'synthetic-private',
          }),
        )
    const request = (body: unknown, headers: Record<string, string> = {}) =>
      new Request('http://auth.test/auth/internal/learner-storage', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'synthetic-private',
          ...headers,
        },
        body: JSON.stringify(body),
      })
    const deniedHeaders: Record<string, string>[] = [
      { 'x-internal-token': 'wrong' },
      { authorization: 'Bearer denied' },
      { 'x-auth-user-id': h.storageActor.userId },
    ]
    for (const headers of deniedHeaders)
      expect((await app.handle(request(h.storageActor, headers))).status).toBe(401)
    expect(
      (await app.handle(request({ ...h.storageActor, creatorAccountSnapshotId: randomUUID() })))
        .status,
    ).toBe(400)
    const response = await app.handle(request(h.storageActor))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toMatchObject({
      state: 'resolved',
      identity: { creatorAccountSnapshotId: h.actor.actorId },
    })
  })

  test('declaração de responsabilidade inconclusiva não inicia reserva ou materialização', async () => {
    const h = await admission(true)
    await h.next()
    expect((await h.currentAttempt()).failureCode).toBe('RESPONSIBILITY_REQUIRED')
    expect(h.reservations).toHaveLength(0)
    expect(h.materializations()).toBe(0)
    await h.next()
    expect((await h.currentAttempt()).state).toBe('needs_action')
    expect(h.cancellations).toHaveLength(1)
  })

  test('cria custódia, aceite real, guarda limitada e intenção estável sem assinatura ou falso legado', async () => {
    const policy = await published(),
      h = await home(policy.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    expect(prepared).toMatchObject({
      requestId: h.command.requestId,
      familyId: h.command.familyId,
      admission: 'pending',
      responsibility: 'confirmed',
    })
    const [profile] = await db()
      .db.select()
      .from(profiles)
      .where(eq(profiles.id, prepared.profileId))
    expect(profile).toMatchObject({
      accountUserId: h.actor.actorId,
      familyId: h.command.familyId,
      custodyKind: 'family_account',
      admissionState: 'pending',
      voiceInputEnabled: false,
      publicProfileEnabled: false,
    })
    expect(prepared.profileId).not.toBe(h.actor.actorId)
    const [acceptance] = await db()
      .db.select()
      .from(guardianCreationDeclarations)
      .where(eq(guardianCreationDeclarations.profileId, prepared.profileId))
    expect(acceptance).toMatchObject({
      userId: h.actor.actorId,
      sessionId: h.actor.sessionId,
      policyId: policy.document.id,
      policyReviewRef: policy.document.publication?.id,
      bodySha256: policy.document.bodySha256,
    })
    const family = new DrizzleFamilyRepository(db().db, randomUUID)
    expect(
      await family.authorizeGuardian(
        h.actor.actorId,
        prepared.profileId,
        'read_progress',
        now,
        false,
      ),
    ).toMatchObject({
      activationBasis: 'accepted_creation_declaration',
      acceptedAt: now.toISOString(),
    })
    expect(
      await family.authorizeGuardian(
        h.actor.actorId,
        prepared.profileId,
        'manage_consents',
        now,
        false,
      ),
    ).toBeNull()
    const original = await intent(prepared.profileId)
    expect(original).toMatchObject({
      sourceKind: 'purchase',
      sourceId: h.command.source.id,
      sourceVersion: 3,
    })
    expect(await h.repository.prepare(h.actor, h.command)).toEqual(prepared)
    expect(await intent(prepared.profileId)).toEqual(original)
    expect(
      await db().db.select().from(auditLogs).where(eq(auditLogs.requestId, h.command.requestId)),
    ).toHaveLength(1)
  })

  test('declaração etária real é inconclusiva e só admite estudo restrito por regra educacional explícita', async () => {
    const p = await published(),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    const rows = await db()
      .db.select()
      .from(assuranceEvidence)
      .where(eq(assuranceEvidence.profileId, prepared.profileId))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      recordedBy: h.actor.actorId,
      requestId: h.command.requestId,
      profileAgeVersion: 1,
      methodKind: 'declared_age',
      outcome: 'declared',
      ageBand: 'under_13',
      policyId: h.command.ageDeclaration.policyId,
    })
    const reader = new DrizzleAgeAssessmentRepository(db().db, () => now, randomUUID)
    expect(
      await reader.qualify(
        { kind: 'profile', profileId: prepared.profileId },
        'educational_access',
      ),
    ).toMatchObject({
      status: 'restricted_education',
      assessment: {
        state: 'inconclusive',
        confidence: 'insufficient',
        guardianAuthorityDecisionRef: null,
      },
    })
    expect(
      (
        await reader.qualify(
          { kind: 'profile', profileId: prepared.profileId },
          'social_publication',
        )
      ).status,
    ).not.toBe('confirmed')
    await h.repository.prepare(h.actor, h.command)
    expect(
      await db()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, prepared.profileId)),
    ).toHaveLength(1)
  })

  test('declaração não vira confirmação suficiente quando a política exige regularização', async () => {
    const p = await published(false, false, false),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    expect(
      await new DrizzleAgeAssessmentRepository(db().db, () => now, randomUUID).qualify(
        { kind: 'profile', profileId: prepared.profileId },
        'educational_access',
      ),
    ).toEqual({ status: 'regularization_required', reason: 'inconclusive' })
    expect(prepared.admission).toBe('pending')
  })

  test('método humano ou hash etário adulterado desfaz inclusive a guarda inicial e a custódia', async () => {
    const p = await published(),
      h = await home(p.document),
      policy = agePolicies.get(p.document.id),
      manual = policy?.methods.find((method) => method.kind === 'manual_age_review')
    if (!manual) throw new Error('Método sintético ausente.')
    for (const ageDeclaration of [
      { ...h.command.ageDeclaration, methodRef: manual.id },
      { ...h.command.ageDeclaration, reviewedBodySha256: 'f'.repeat(64) },
    ])
      expect(
        await code(() => h.repository.prepare(h.actor, { ...h.command, ageDeclaration })),
      ).toBe('AGE_ASSESSMENT_CONFLICT')
    expect(
      PrepareFamilyProfileCommandSchema.safeParse({
        ...h.command,
        ageDeclaration: { ...h.command.ageDeclaration, outcome: 'verified' },
      }).success,
    ).toBe(false)
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(guardianCreationDeclarations)
        .where(eq(guardianCreationDeclarations.familyId, h.command.familyId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(profileGuardians)
        .where(eq(profileGuardians.userId, h.actor.actorId)),
    ).toHaveLength(0)
  })

  test('retirada da política etária bloqueia nova criação e não apaga a declaração já aceita', async () => {
    const p = await published(),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command),
      policy = agePolicies.get(p.document.id)
    if (!policy) throw new Error('Política sintética ausente.')
    await new DrizzleAssurancePolicyRepository(db().db, () => now, randomUUID).withdraw(p.actor, {
      requestId: randomUUID(),
      policyId: policy.id,
      expectedBodySha256: policy.bodySha256,
      reason: 'normative_review',
    })
    expect(
      await code(() => h.repository.prepare(h.actor, { ...h.command, requestId: randomUUID() })),
    ).toBe('AGE_ASSESSMENT_CONFLICT')
    expect(await h.repository.prepare(h.actor, h.command)).toEqual(prepared)
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(1)
    expect(
      await db()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.profileId, prepared.profileId)),
    ).toHaveLength(1)
  })

  test('mudança posterior de nascimento invalida a declaração sem alterar a prova de responsabilidade', async () => {
    const p = await published(),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    await db()
      .db.update(profiles)
      .set({ birthDate: '2016-01-02', ageVersion: 2 })
      .where(eq(profiles.id, prepared.profileId))
    expect(
      await new DrizzleAgeAssessmentRepository(db().db, () => now, randomUUID).qualify(
        { kind: 'profile', profileId: prepared.profileId },
        'educational_access',
      ),
    ).toEqual({ status: 'regularization_required', reason: 'subject_changed' })
    expect(
      await new DrizzleFamilyRepository(db().db, randomUUID).authorizeGuardian(
        h.actor.actorId,
        prepared.profileId,
        'read_progress',
        now,
        false,
      ),
    ).not.toBeNull()
  })

  test('duas preparações concorrentes da mesma operação criam somente um perfil e uma reserva futura', async () => {
    const p = await published(),
      h = await home(p.document)
    const [a, b] = await Promise.all([
      h.repository.prepare(h.actor, h.command),
      h.repository.prepare(h.actor, h.command),
    ])
    expect(a).toEqual(b)
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(1)
    expect(
      await db()
        .db.select()
        .from(profileCreationIntents)
        .where(eq(profileCreationIntents.userId, h.actor.actorId)),
    ).toHaveLength(1)
    expect(
      await code(() =>
        h.repository.prepare(h.actor, {
          ...h.command,
          child: { ...h.command.child, publicNickname: 'Outro nome' },
        }),
      ),
    ).toBe('PROFILE_CREATION_CONFLICT')
  })

  test('política que exige regularização conserva evidência inconclusiva sem conceder guarda', async () => {
    const p = await published(true),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    expect(prepared.responsibility).toBe('regularization_required')
    expect(
      await db()
        .db.select()
        .from(profileGuardians)
        .where(eq(profileGuardians.profileId, prepared.profileId)),
    ).toHaveLength(0)
    expect(
      (
        await db()
          .db.select()
          .from(guardianAuthorities)
          .where(eq(guardianAuthorities.profileId, prepared.profileId))
      )[0],
    ).toMatchObject({
      method: 'parental_declaration',
      state: 'inconclusive',
      verifiedBy: null,
      parentAuthorityId: null,
    })
    expect(await h.repository.prepare(h.actor, h.command)).toEqual(prepared)
  })

  test('texto/hash ou versão familiar obsoletos não criam nenhum perfil nem evidência', async () => {
    const p = await published(),
      h = await home(p.document)
    expect(
      await code(() =>
        h.repository.prepare(h.actor, {
          ...h.command,
          declaration: { ...h.command.declaration, reviewedBodySha256: 'f'.repeat(64) },
        }),
      ),
    ).toBe('GUARDIANSHIP_POLICY_CONFLICT')
    expect(
      await code(() => h.repository.prepare(h.actor, { ...h.command, expectedFamilyVersion: 2 })),
    ).toBe('FAMILY_STATE_CONFLICT')
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(0)
  })

  test('substituição preserva o aceite anterior mas rejeita novos aceites do texto antigo; retirada é terminal', async () => {
    const p = await published(),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    await published()
    const family = new DrizzleFamilyRepository(db().db, randomUUID)
    expect(
      await family.authorizeGuardian(
        h.actor.actorId,
        prepared.profileId,
        'read_progress',
        now,
        false,
      ),
    ).not.toBeNull()
    expect(
      await code(() => h.repository.prepare(h.actor, { ...h.command, requestId: randomUUID() })),
    ).toBe('GUARDIANSHIP_POLICY_CONFLICT')
    await p.repository.withdraw(p.actor, {
      requestId: randomUUID(),
      policyId: p.document.id,
      expectedBodySha256: p.document.bodySha256,
      reason: 'retired',
    })
    expect(
      await family.authorizeGuardian(
        h.actor.actorId,
        prepared.profileId,
        'read_progress',
        now,
        false,
      ),
    ).toBeNull()
    expect((await h.repository.prepare(h.actor, h.command)).responsibility).toBe(
      'regularization_required',
    )
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(1)
  })

  test('sessão real, recência e permissão familiar são obrigatórias inclusive no replay', async () => {
    const p = await published(),
      h = await home(p.document)
    expect(
      await failure(() => h.repository.prepare({ ...h.actor, sessionId: randomUUID() }, h.command)),
    ).toBeInstanceOf(UnauthorizedError)
    const prepared = await h.repository.prepare(h.actor, h.command)
    await db()
      .db.update(familyMembers)
      .set({ permissions: ['manage_billing'] })
      .where(eq(familyMembers.familyId, h.command.familyId))
    expect(await failure(() => h.repository.prepare(h.actor, h.command))).toBeInstanceOf(
      ForbiddenError,
    )
    await db()
      .db.update(familyMembers)
      .set({ permissions: ['manage_family'] })
      .where(eq(familyMembers.familyId, h.command.familyId))
    await db()
      .db.update(refreshTokenFamilies)
      .set({ authenticatedAt: new Date(now.getTime() - 900_000) })
      .where(eq(refreshTokenFamilies.id, h.actor.sessionId))
    expect(await code(() => h.repository.prepare(h.actor, h.command))).toBe(
      'PARENT_REAUTH_REQUIRED',
    )
    expect(await intent(prepared.profileId)).toBeDefined()
  })

  test('cadastro inválido ou flags de consentimento injetadas não deixam efeitos parciais', async () => {
    const p = await published(),
      h = await home(p.document)
    expect(
      PrepareFamilyProfileCommandSchema.safeParse({
        ...h.command,
        child: { ...h.command.child, voiceInputEnabled: true },
      }).success,
    ).toBe(false)
    await failure(() =>
      h.repository.prepare(h.actor, {
        ...h.command,
        child: { ...h.command.child, birthDate: '2000-01-01' },
      }),
    )
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(guardianCreationDeclarations)
        .where(eq(guardianCreationDeclarations.familyId, h.command.familyId)),
    ).toHaveLength(0)
  })

  test('worker legado não pode reivindicar nem concluir intenção com custódia explícita', async () => {
    const p = await published(),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command),
      worker = new DrizzleProfileAdmissionRepository(db().db)
    expect(
      await worker.claimProfile(
        prepared.profileId,
        h.actor.actorId,
        now,
        new Date(now.getTime() + 30_000),
      ),
    ).toBeNull()
    const leaseId = randomUUID()
    await db()
      .db.update(profileAdmissions)
      .set({ leaseId, leaseUntil: new Date(now.getTime() + 30_000), attempts: 1 })
      .where(eq(profileAdmissions.profileId, prepared.profileId))
    expect(
      await worker.complete(
        { profileId: prepared.profileId, accountUserId: h.actor.actorId, leaseId, attempts: 1 },
        now,
      ),
    ).toBe('lost')
    expect(
      (await db().db.select().from(profiles).where(eq(profiles.id, prepared.profileId)))[0]
        ?.admissionState,
    ).toBe('pending')
  })

  test('arquivo ou mudança de custódia impede que replay ressuscite a preparação', async () => {
    const p = await published(),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    await db()
      .db.update(profiles)
      .set({ status: 'archived' })
      .where(eq(profiles.id, prepared.profileId))
    expect(await code(() => h.repository.prepare(h.actor, h.command))).toBe('PROFILE_NOT_FOUND')
    expect(
      await db()
        .db.select()
        .from(profileCreationIntents)
        .where(eq(profileCreationIntents.profileId, prepared.profileId)),
    ).toHaveLength(1)
  })

  test('janela ou prazo familiar que vence durante o insert desfaz toda a criação', async () => {
    const p = await published(),
      h = await home(p.document)
    await db()
      .db.update(familyMembers)
      .set({ endsAt: new Date(now.getTime() + 1000) })
      .where(eq(familyMembers.familyId, h.command.familyId))
    let calls = 0
    const repository = new DrizzleFamilyProfileCreationRepository(
      db().db,
      () => new Date(now.getTime() + (++calls > 1 ? 1000 : 0)),
      randomUUID,
    )
    expect(await code(() => repository.prepare(h.actor, h.command))).toBe(
      'FAMILY_AUTHORITY_UNAVAILABLE',
    )
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(0)
    expect(
      await db().db.select().from(auditLogs).where(eq(auditLogs.requestId, h.command.requestId)),
    ).toHaveLength(0)
  })

  test('convite real conserva a mesma política de origem e perde autoridade quando ela é retirada', async () => {
    const p = await published(false, true),
      h = await home(p.document),
      recipient = await home(p.document)
    const prepared = await h.repository.prepare(h.actor, h.command)
    const invitations = new GuardianInvitationService(
      new DrizzleGuardianInvitationRepository(db().db, randomUUID, () => now),
      () => now,
      randomUUID,
    )
    const issued = await invitations.issue(
      h.actor,
      {
        profileId: prepared.profileId,
        recipientEmail: `${recipient.actor.actorId}@example.test`,
        permissions: ['read_progress'],
        requestId: randomUUID(),
        replaces: null,
      },
      true,
    )
    if (!issued.delivery) throw new Error('Segredo não entregue.')
    await invitations.accept(recipient.actor, issued.delivery.token, randomUUID(), true)
    const family = new DrizzleFamilyRepository(db().db, randomUUID)
    expect(
      await family.authorizeGuardian(
        recipient.actor.actorId,
        prepared.profileId,
        'read_progress',
        now,
        false,
      ),
    ).not.toBeNull()
    await p.repository.withdraw(p.actor, {
      requestId: randomUUID(),
      policyId: p.document.id,
      expectedBodySha256: p.document.bodySha256,
      reason: 'normative_review',
    })
    expect(
      await family.authorizeGuardian(
        recipient.actor.actorId,
        prepared.profileId,
        'read_progress',
        now,
        false,
      ),
    ).toBeNull()
    expect(
      await failure(() =>
        invitations.accept(recipient.actor, issued.delivery?.token ?? '', randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('falha real na auditoria desfaz perfil, aceite, guarda, intenção e job juntos', async () => {
    const p = await published(),
      h = await home(p.document)
    await db().db.execute(
      sql`create function auth.test_reject_preparation_audit() returns trigger language plpgsql as $$ begin if NEW.action = 'auth.family_profile.prepared' then raise exception 'synthetic audit failure' using errcode = '23514'; end if; return NEW; end $$`,
    )
    await db().db.execute(
      sql`create trigger test_reject_preparation_audit before insert on auth.audit_logs for each row execute function auth.test_reject_preparation_audit()`,
    )
    try {
      expect(await code(() => h.repository.prepare(h.actor, h.command))).toBe('23514')
    } finally {
      await db().db.execute(sql`drop trigger test_reject_preparation_audit on auth.audit_logs`)
      await db().db.execute(sql`drop function auth.test_reject_preparation_audit()`)
    }
    expect(
      await db()
        .db.select()
        .from(profileAdmissionAttempts)
        .where(eq(profileAdmissionAttempts.userId, h.actor.actorId)),
    ).toHaveLength(0)
    expect(
      await db().db.select().from(profiles).where(eq(profiles.familyId, h.command.familyId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(guardianCreationDeclarations)
        .where(eq(guardianCreationDeclarations.familyId, h.command.familyId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(profileCreationIntents)
        .where(eq(profileCreationIntents.familyId, h.command.familyId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(profileAdmissions)
        .where(eq(profileAdmissions.accountUserId, h.actor.actorId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(profileGuardians)
        .where(eq(profileGuardians.userId, h.actor.actorId)),
    ).toHaveLength(0)
    expect(
      await db()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.recordedBy, h.actor.actorId)),
    ).toHaveLength(0)
  })

  test('SQL recusa UUID de aceite fictício e leitura não aceita ampliar permissões pela linha da guarda', async () => {
    const p = await published(),
      h = await home(p.document),
      prepared = await h.repository.prepare(h.actor, h.command)
    expect(
      await code(() =>
        db()
          .db.update(guardianAuthorities)
          .set({ creationDeclarationRef: randomUUID(), evidenceRef: randomUUID() })
          .where(eq(guardianAuthorities.profileId, prepared.profileId)),
      ),
    ).toBe('23514')
    const fake = randomUUID()
    expect(
      await code(() =>
        db()
          .db.update(guardianAuthorities)
          .set({ creationDeclarationRef: fake, evidenceRef: fake })
          .where(eq(guardianAuthorities.profileId, prepared.profileId)),
      ),
    ).toBe('23503')
    await db()
      .db.update(profileGuardians)
      .set({ permissions: ['manage_consents'] })
      .where(eq(profileGuardians.profileId, prepared.profileId))
    expect(
      await new DrizzleFamilyRepository(db().db, randomUUID).authorizeGuardian(
        h.actor.actorId,
        prepared.profileId,
        'manage_consents',
        now,
        false,
      ),
    ).toBeNull()
  })
  describe('rotas públicas da criação por fonte (P1-02)', () => {
    const internalToken = 'family-profile-routes-internal-token'
    const silent = { debug() {}, info() {}, warn() {}, error() {} }
    function headers(actor: VerifiedActor, extra: Record<string, string> = {}) {
      return {
        'x-internal-token': internalToken,
        'x-auth-user-id': actor.actorId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        [REGULAR_SESSION_HEADER]: actor.sessionId,
        [REGULAR_SESSION_AUTH_TIME_HEADER]: String(Math.floor(now.getTime() / 1000)),
        'content-type': 'application/json',
        ...extra,
      }
    }
    function app(
      admissions: DrizzleFamilyAdmissionRepository,
      worker?: Pick<FamilyAdmissionService, 'processNext'>,
      clock: () => Date = () => now,
    ) {
      return new Elysia()
        .onError({ as: 'global' }, ({ code: errorCode, error, set }) => {
          const result = buildErrorResponse({ code: errorCode, error, logger: silent })
          set.status = result.status
          return result.body
        })
        .use(
          familyProfilesRoutes({
            guardians: new GuardianService(
              new DrizzleFamilyRepository(db().db, randomUUID, clock),
              clock,
            ),
            creation: new FamilyProfileCreationService(
              new DrizzleFamilyProfileCreationRepository(db().db, clock, randomUUID),
              admissions,
              clock,
              silent,
              new DrizzleFamilyProfileDirectory(db().db, clock),
              worker,
            ),
            terms: new DrizzleProfileCreationTermsRepository(db().db),
            requests: new FamilyProfileRequestService(
              new DrizzleFamilyProfileRequestRepository(db().db, clock, randomUUID),
            ),
            internalToken,
          }),
        )
    }
    async function call(
      target: { handle(request: Request): Promise<Response> },
      method: string,
      url: string,
      init: { headers: Record<string, string>; body?: unknown },
    ) {
      const response = await target.handle(
        new Request(`http://auth.test${url}`, {
          method,
          headers: init.headers,
          body: init.body === undefined ? undefined : JSON.stringify(init.body),
        }),
      )
      return { status: response.status, body: (await response.json()) as Record<string, unknown> }
    }

    test('rotas de recuperação usam sessão própria, não cacheiam e nunca acionam admissão', async () => {
      const h = await admission(),
        base = '/auth/parents/profile-requests',
        ref = { kind: 'create' as const, requestId: h.command.requestId }
      let nudges = 0
      const target = app(h.repository, {
          processNext: async () => {
            nudges++
            return false
          },
        }),
        request = (
          method: string,
          path: string,
          body?: unknown,
          extra: Record<string, string> = {},
        ) =>
          target.handle(
            new Request(`http://auth.test${base}${path}`, {
              method,
              headers: headers(h.actor, extra),
              ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            }),
          )
      const read = await request('GET', `/create/${ref.requestId}`)
      expect(read.status).toBe(200)
      expect(read.headers.get('cache-control')).toBe('private, no-store')
      expect(FamilyProfileRequestResolutionSchema.parse(await read.json())).toMatchObject({
        ...ref,
        state: 'recorded',
        preparation: h.prepared,
      })
      const page = await request('GET', '?kind=create&limit=1')
      expect(page.status).toBe(200)
      expect(FamilyProfileRequestPageSchema.parse(await page.json()).requests).toHaveLength(1)
      const closeRecorded = await request(
        'POST',
        `/create/${ref.requestId}/close-if-uncommitted`,
        {},
      )
      expect(FamilyProfileRequestResolutionSchema.parse(await closeRecorded.json()).state).toBe(
        'recorded',
      )
      const acknowledge = await request('POST', `/create/${ref.requestId}/acknowledgement`, {})
      expect(acknowledge.status).toBe(200)
      const empty = await request('GET', '?kind=create')
      expect(FamilyProfileRequestPageSchema.parse(await empty.json()).requests).toHaveLength(0)
      const closedId = randomUUID(),
        closed = await request('POST', `/create/${closedId}/close-if-uncommitted`, {})
      expect(FamilyProfileRequestResolutionSchema.parse(await closed.json())).toMatchObject({
        kind: 'create',
        requestId: closedId,
        state: 'closed_without_effect',
      })
      const forbiddenBody = await request('POST', `/create/${randomUUID()}/close-if-uncommitted`, {
        userId: h.actor.actorId,
      })
      expect(forbiddenBody.status).toBe(400)
      expect((await request('GET', '?kind=create&limit=51')).status).toBe(400)
      const missing = await request('GET', `/create/${ref.requestId}`, undefined, {
        [REGULAR_SESSION_HEADER]: randomUUID(),
      })
      expect(missing.status).toBe(401)
      expect(missing.headers.get('cache-control')).toBe('private, no-store')
      expect(nudges).toBe(0)
      const families = await call(
        target,
        'GET',
        '/auth/parents/profile-creation-families?limit=1',
        { headers: headers(h.actor) },
      )
      expect(families.status).toBe(200)
      expect(
        FamilyProfileCreationDirectorySchema.parse(families.body).families.map(
          (item) => item.familyId,
        ),
      ).toEqual([h.command.familyId])
      expect(nudges).toBe(0)
    })

    test('responsável lê os termos publicados, prepara pela rota e o worker admite a criança', async () => {
      const p = await published(),
        h = await home(p.document)
      const admissions = new DrizzleFamilyAdmissionRepository(db().db, () => now, randomUUID)
      const reserved: string[] = []
      const worker = new FamilyAdmissionService(
        admissions,
        {
          async reserve(command) {
            reserved.push(command.operationId)
            return {
              state: 'reserved',
              receipt: {
                operationId: command.operationId,
                allocationId: command.allocationId,
                profileId: command.learner.profileId,
                source: command.source,
                allocationVersion: 1,
                status: 'reserved',
                checkedAt: now.toISOString(),
                validUntil: new Date(now.getTime() + 1500).toISOString(),
              },
            }
          },
          async cancel() {
            return { state: 'unavailable' }
          },
        },
        {
          async materialize(command) {
            if (command.learner.custody.kind !== 'family_account') throw new Error('Fixture.')
            return {
              state: 'materialized',
              receipt: {
                purpose: command.purpose,
                admissionAttemptId: command.admissionAttemptId,
                authProfileCreatedAtUTC6: command.authProfileCreatedAtUTC6,
                sourceHash: command.sourceHash,
                requestHash: learnerMaterializationV2RequestHash(command),
                operationId: command.operationId,
                profileId: command.learner.profileId,
                familyId: command.learner.custody.familyId,
                creatorAccountSnapshotId: command.creatorAccountSnapshotId,
                policyVersion: 1,
                status: 'materialized',
              },
            }
          },
        },
        () => now,
        silent,
      )
      const target = app(admissions, worker)
      const terms = await call(target, 'GET', '/auth/parents/profile-creation-terms', {
        headers: headers(h.actor),
      })
      expect(terms.status).toBe(200)
      expect(terms.body).toMatchObject({
        guardianship: {
          id: h.command.declaration.policyId,
          bodySha256: h.command.declaration.reviewedBodySha256,
        },
        ageDeclaration: {
          policyId: h.command.ageDeclaration.policyId,
          methodRef: h.command.ageDeclaration.methodRef,
          bodySha256: h.command.ageDeclaration.reviewedBodySha256,
        },
      })
      const { familyId, ...body } = h.command
      const created = await call(target, 'POST', `/auth/families/${familyId}/profiles`, {
        headers: headers(h.actor),
        body,
      })
      expect(created.status).toBe(202)
      expect(created.body).toMatchObject({
        familyId,
        admission: 'pending',
        responsibility: 'confirmed',
      })
      const profileId = String(created.body.profileId)
      // O worker real rodou depois do commit: reserva reconferida (duas chamadas) e perfil pronto.
      expect(reserved).toHaveLength(2)
      const [profile] = await db().db.select().from(profiles).where(eq(profiles.id, profileId))
      expect(profile?.admissionState).toBe('ready')
      const view = await call(target, 'GET', `/auth/profiles/${profileId}/admission`, {
        headers: headers(h.actor),
      })
      expect(view.status).toBe(200)
      expect(view.body).toMatchObject({ profileId, state: 'admitted', source: h.command.source })
      // Repetir o mesmo pedido devolve a mesma criança, sem outra reserva.
      const replay = await call(target, 'POST', `/auth/families/${familyId}/profiles`, {
        headers: headers(h.actor),
        body,
      })
      expect(replay.status).toBe(202)
      expect(replay.body).toMatchObject({ profileId, admission: 'ready' })
      expect(reserved).toHaveLength(2)
    })

    test('consulta da admissão exige guarda atual; outra conta e suporte são recusados', async () => {
      const h = await admission()
      const target = app(h.repository)
      const own = await call(target, 'GET', `/auth/profiles/${h.prepared.profileId}/admission`, {
        headers: headers(h.actor),
      })
      expect(own.status).toBe(200)
      expect(own.body).toMatchObject({ profileId: h.prepared.profileId, state: 'pending' })
      const stranger = await home(h.policy.document)
      const other = await call(target, 'GET', `/auth/profiles/${h.prepared.profileId}/admission`, {
        headers: headers(stranger.actor),
      })
      expect(other.status).toBe(403)
      const support = await call(
        target,
        'GET',
        `/auth/profiles/${h.prepared.profileId}/admission`,
        {
          headers: headers(h.actor, { 'x-auth-impersonator-id': randomUUID() }),
        },
      )
      expect(support.status).toBe(403)
      const forged = await call(target, 'GET', `/auth/profiles/${h.prepared.profileId}/admission`, {
        headers: headers(h.actor, { 'x-internal-token': 'wrong-token-value-for-test' }),
      })
      expect(forged.status).toBe(401)
    })

    test('fonte cheia pede ação e a troca pela rota admite a mesma criança com a nova fonte', async () => {
      const h = await admission()
      h.setSourceFull(true)
      await h.next()
      await h.next()
      const previous = await h.currentAttempt()
      expect(previous.state).toBe('needs_action')
      const target = app(h.repository, h.service, h.clock)
      const source = { kind: 'scholarship' as const, id: randomUUID(), version: 1 }
      h.setSourceFull(false)
      const changed = await call(
        target,
        'POST',
        `/auth/profiles/${h.prepared.profileId}/admission/changes`,
        {
          headers: headers(h.actor),
          body: {
            requestId: randomUUID(),
            expectedAttemptId: previous.id,
            expectedVersion: previous.version,
            action: 'replace_source',
            source,
          },
        },
      )
      expect(changed.status).toBe(202)
      expect(changed.body).toMatchObject({ profileId: h.prepared.profileId, source })
      const view = await call(target, 'GET', `/auth/profiles/${h.prepared.profileId}/admission`, {
        headers: headers(h.actor),
      })
      expect(view.body).toMatchObject({ state: 'admitted', source })
      const stale = await call(
        target,
        'POST',
        `/auth/profiles/${h.prepared.profileId}/admission/changes`,
        {
          headers: headers(h.actor),
          body: {
            requestId: randomUUID(),
            expectedAttemptId: previous.id,
            expectedVersion: previous.version,
            action: 'cancel',
          },
        },
      )
      expect(stale.status).toBe(409)
    })
  })
  describe('D2: autoridade familiar atual (P1-02)', () => {
    test('gestor com sessão parental própria é atestado; demais casos negam sem fatos', async () => {
      const p = await published(),
        h = await home(p.document),
        repository = new DrizzleFamilyAuthorityRepository(db().db),
        request = {
          actor: { userId: h.actor.actorId, sessionId: h.actor.sessionId },
          familyId: h.command.familyId,
          permission: 'manage_family' as const,
        }
      const allowed = await repository.authorize(request, now)
      expect(allowed).toMatchObject({
        allowed: true,
        familyVersion: h.command.expectedFamilyVersion,
      })
      expect(Date.parse(allowed.validUntil) - now.getTime()).toBeLessThanOrEqual(2_000)
      // Outra conta, mesma família: sem associação, sem autoridade.
      const stranger = await home(p.document)
      expect(
        (
          await repository.authorize(
            {
              ...request,
              actor: { userId: stranger.actor.actorId, sessionId: stranger.actor.sessionId },
            },
            now,
          )
        ).allowed,
      ).toBe(false)
      // SID de outra conta não serve ao adulto.
      expect(
        (
          await repository.authorize(
            { ...request, actor: { ...request.actor, sessionId: stranger.actor.sessionId } },
            now,
          )
        ).allowed,
      ).toBe(false)
      // Associação encerrada nega também a cobrança.
      await db()
        .db.update(familyMembers)
        .set({ endsAt: new Date(now.getTime() + 500) })
        .where(eq(familyMembers.userId, h.actor.actorId))
      const ending = await repository.authorize({ ...request, permission: 'manage_billing' }, now)
      if (ending.allowed)
        expect(Date.parse(ending.validUntil)).toBeLessThanOrEqual(now.getTime() + 500)
      expect((await repository.authorize(request, new Date(now.getTime() + 600))).allowed).toBe(
        false,
      )
      // Sessão de suporte e família fechada negam.
      await db()
        .db.update(familyMembers)
        .set({ endsAt: null })
        .where(eq(familyMembers.userId, h.actor.actorId))
      await db()
        .db.update(refreshTokenFamilies)
        .set({ impersonatorUserId: stranger.actor.actorId })
        .where(eq(refreshTokenFamilies.id, h.actor.sessionId))
      expect((await repository.authorize(request, now)).allowed).toBe(false)
      await db()
        .db.update(refreshTokenFamilies)
        .set({ impersonatorUserId: null })
        .where(eq(refreshTokenFamilies.id, h.actor.sessionId))
      expect((await repository.authorize(request, now)).allowed).toBe(true)
      await db()
        .db.update(familyAccounts)
        .set({ state: 'closed' })
        .where(eq(familyAccounts.id, h.command.familyId))
      const closed = await repository.authorize(request, now)
      expect(closed).toMatchObject({ allowed: false, familyVersion: null })
    })
  })
  describe('autoridade familiar do comércio (P1-05, por conta)', () => {
    test('família de quem compra, gestão para escolher perfis e só perfis admitidos', async () => {
      const h = await admission(),
        repository = new DrizzleFamilyCommerceAuthorityRepository(db().db),
        familyId = h.command.familyId
      expect(
        await repository.answer({ op: 'buyer_family', accountId: h.actor.actorId }, now),
      ).toEqual({
        op: 'buyer_family',
        family: { familyId, familyVersion: expect.any(Number) },
      })
      const stranger = await home(h.policy.document)
      expect(await repository.answer({ op: 'buyer_family', accountId: randomUUID() }, now)).toEqual(
        { op: 'buyer_family', family: null },
      )
      expect(
        (
          await repository.answer(
            { op: 'select_profiles', accountId: h.actor.actorId, familyId },
            now,
          )
        ).op === 'select_profiles',
      ).toBe(true)
      expect(
        await repository.answer(
          { op: 'select_profiles', accountId: h.actor.actorId, familyId },
          now,
        ),
      ).toEqual({ op: 'select_profiles', allowed: true })
      expect(
        await repository.answer(
          { op: 'select_profiles', accountId: stranger.actor.actorId, familyId },
          now,
        ),
      ).toEqual({ op: 'select_profiles', allowed: false })
      // Perfil ainda pendente não conta como admitido; depois do worker, conta.
      expect(await repository.answer({ op: 'admitted_profiles', familyId }, now)).toEqual({
        op: 'admitted_profiles',
        profileIds: [],
      })
      await h.next()
      expect(await repository.answer({ op: 'admitted_profiles', familyId }, now)).toEqual({
        op: 'admitted_profiles',
        profileIds: [h.prepared.profileId],
      })
    })
  })
  describe('D3: ponte perfil → família → conta antiga', () => {
    test('fatos na ordem pedida, perfil ausente explícito e sem dono inventado', async () => {
      const h = await admission(),
        missing = randomUUID(),
        bridge = new DrizzleLegacyFamilyBridgeRepository(db().db)
      const result = await bridge.read({ profileIds: [missing, h.prepared.profileId] })
      expect(result.records.map((record) => record.profileId)).toEqual([
        missing,
        h.prepared.profileId,
      ])
      expect(result.records[0]).toMatchObject({
        found: false,
        familyId: null,
        legacyAccountUserId: null,
        backfill: null,
      })
      expect(result.records[1]).toMatchObject({
        found: true,
        status: 'active',
        custody: 'family_account',
        familyId: h.command.familyId,
        familyPrincipalUserId: h.actor.actorId,
        legacyAccountUserId: h.actor.actorId,
        backfill: null,
      })
      expect(
        await bridge.read({ profileIds: [missing, missing] }).then(
          () => null,
          (cause: Error) => cause.name,
        ),
      ).toBe('ZodError')
    })
  })
})
