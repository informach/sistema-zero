import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { AssurancePolicyDocument } from '@sistemazero/core/assurance'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  CreateGuardianshipPolicyCommand,
  GuardianshipPolicyDocument,
} from '@sistemazero/core/guardianship'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  type PrepareFamilyProfileCommand,
  PrepareFamilyProfileCommandSchema,
} from '@sistemazero/core/profile-admission'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { GuardianInvitationService } from '../../src/application/guardians/guardian-invitation.service'
import { DrizzleAgeAssessmentRepository } from '../../src/infrastructure/persistence/drizzle/age-assessment.repository'
import { DrizzleAssurancePolicyRepository } from '../../src/infrastructure/persistence/drizzle/assurance-policy.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyRepository } from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleFamilyProfileCreationRepository } from '../../src/infrastructure/persistence/drizzle/family-profile-creation.repository'
import { DrizzleGuardianInvitationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-invitation.repository'
import { DrizzleGuardianshipPolicyRepository } from '../../src/infrastructure/persistence/drizzle/guardianship-policy.repository'
import { DrizzleProfileAdmissionRepository } from '../../src/infrastructure/persistence/drizzle/profile-admission.repository'
import {
  assuranceEvidence,
  auditLogs,
  familyMembers,
  guardianAuthorities,
  guardianCreationDeclarations,
  profileAdmissions,
  profileCreationIntents,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'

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
  async function published(regularize = false, invite = false, restrictedEducation = true) {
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
        validitySeconds: 3600,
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
  async function home(document: GuardianshipPolicyDocument) {
    const age = agePolicies.get(document.id),
      method = age?.methods.find((method) => method.kind === 'declared_age')
    if (!age || !method) throw new Error('Política etária não preparada.')
    const actorId = await user(),
      sessionId = randomUUID(),
      familyId = randomUUID()
    await db()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId: actorId,
        kidsContext: {
          kind: 'parent',
          sessionId,
          authenticatedAt: Math.floor(now.getTime() / 1000),
        },
        expiresAt: new Date(now.getTime() + 3600_000),
        createdAt: now,
        updatedAt: now,
      })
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
      .set({
        kidsContext: {
          kind: 'parent',
          sessionId: h.actor.sessionId,
          authenticatedAt: Math.floor(now.getTime() / 1000) - 900,
        },
      })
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
    const [existingAudit] = await db().db.select().from(auditLogs).limit(1)
    if (!existingAudit) throw new Error('Auditoria não preparada.')
    let calls = 0
    const repository = new DrizzleFamilyProfileCreationRepository(
      db().db,
      () => now,
      () => (++calls === 8 ? existingAudit.id : randomUUID()),
    )
    expect(await code(() => repository.prepare(h.actor, h.command))).toBe('23505')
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
})
