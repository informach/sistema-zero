import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type {
  AssurancePurpose,
  CreateAssurancePolicyCommand,
  PublishAssurancePolicyCommand,
  RecordAgeAssessmentCommand,
} from '@sistemazero/core/assurance'
import {
  AgeAssessmentReviewSchema,
  AssurancePolicyDocumentSchema,
  AssurancePolicyInspectionSchema,
  AssurancePolicyPageSchema,
  AssurancePolicyPublicationReceiptSchema,
  AssuranceQualificationSchema,
} from '@sistemazero/core/assurance'
import { AgeAssuranceDecisionSchema } from '@sistemazero/core/family-identity'
import { createLogger } from '@sistemazero/core/logging'
import { and, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { AssuranceService } from '../../src/application/assurance/assurance.service'
import { assurancePolicyHash } from '../../src/domain/assurance/assurance-policy'
import { DrizzleAgeAssessmentRepository } from '../../src/infrastructure/persistence/drizzle/age-assessment.repository'
import { DrizzleAssurancePolicyRepository } from '../../src/infrastructure/persistence/drizzle/assurance-policy.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { persistProfileDetails } from '../../src/infrastructure/persistence/drizzle/profile-details-state'
import {
  assuranceDecisionRevocations,
  assuranceDecisions,
  assuranceEvidence,
  assurancePolicies,
  assurancePolicyMethods,
  assurancePolicyReviews,
  auditLogs,
  profiles,
  schema,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import {
  ageQualificationRoutes,
  assuranceAdminRoutes,
} from '../../src/interfaces/http/routes/assurance.routes'

const configuredUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL é obrigatória nesta bateria SQL.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(parsed.pathname)
  )
    throw new Error('A prova de aferição exige PostgreSQL local descartável identificado.')
}
const databaseName = `assurance_auth_${randomUUID().replaceAll('-', '')}`
let connection: DbConnection | null = null,
  admin: ReturnType<typeof postgres> | null = null,
  created = false
const at = new Date('2026-11-30T12:00:00.000Z')
function current() {
  if (!connection) throw new Error('Banco não preparado.')
  return connection
}
async function failureMessageOf(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (error) {
    if (error instanceof Error) return error.message
    throw error
  }
  throw new Error('A operação deveria ter sido recusada.')
}
async function codeOf(action: () => Promise<unknown>) {
  try {
    await action()
    return null
  } catch (error) {
    let cause: unknown = error
    const seen = new Set<unknown>()
    while (cause && typeof cause === 'object' && !seen.has(cause)) {
      seen.add(cause)
      if ('code' in cause && typeof cause.code === 'string') return cause.code
      cause = 'cause' in cause ? cause.cause : null
    }
    throw error
  }
}
function command(
  overrides: Partial<CreateAssurancePolicyCommand> = {},
): CreateAssurancePolicyCommand {
  return {
    requestId: randomUUID(),
    purpose: 'educational_access',
    subjectKind: 'profile',
    policyVersion: randomUUID(),
    rules: {
      methods: ['declared_age', 'manual_age_review'],
      allowedAgeBands: ['under_13', '13_to_15', '16_to_17'],
      maxValiditySeconds: 3600,
      onInconclusive: 'restricted_education',
      rationale: 'Política sintética; nenhuma aprovação operacional real.',
    },
    ...overrides,
  }
}

describe.skipIf(!configuredUrl)('políticas e integridade etária no PostgreSQL real', () => {
  let repository: DrizzleAssurancePolicyRepository
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const base = new URL(configuredUrl)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
    if (!/^assurance_auth_[0-9a-f]{32}$/.test(databaseName)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    created = true
    base.pathname = `/${databaseName}`
    connection = createDbConnection(base.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    repository = new DrizzleAssurancePolicyRepository(connection.db, () => at, randomUUID)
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
  async function user(role: typeof users.$inferInsert.role = 'admin') {
    const id = randomUUID()
    await current()
      .db.insert(users)
      .values({
        id,
        email: `${id}@example.test`,
        firstName: 'Teste',
        lastName: 'Sintético',
        passwordHash: 'not-a-real-password',
        status: 'active',
        role,
        createdAt: at,
        updatedAt: at,
      })
    return id
  }
  async function publish(
    actor: string,
    cmd = command(),
    expectedPublishedPolicyId: string | null = null,
  ) {
    const draft = await repository.createDraft(actor, cmd)
    const input: PublishAssurancePolicyCommand = {
      requestId: randomUUID(),
      policyId: draft.id,
      reviewedBodySha256: draft.bodySha256,
      expectedPublishedPolicyId,
      confirmation: 'reviewed_policy_rules',
    }
    const receipt = await repository.publish(actor, input)
    return { draft, receipt, input, document: await repository.inspect(actor, draft.id) }
  }
  async function head(
    purpose: AssurancePurpose = 'educational_access',
    subjectKind: 'profile' | 'account' = 'profile',
  ) {
    const [row] = await current()
      .db.select({ id: assurancePolicies.id })
      .from(assurancePolicies)
      .where(
        and(
          eq(assurancePolicies.purpose, purpose),
          eq(assurancePolicies.subjectKind, subjectKind),
          eq(assurancePolicies.state, 'published'),
        ),
      )
      .limit(1)
    return row?.id ?? null
  }

  test('rascunho é imutável e idempotente; métodos têm identidade real e hash cobre as regras', async () => {
    const actor = await user(),
      cmd = command(),
      first = await repository.createDraft(actor, cmd)
    expect(await repository.createDraft(actor, cmd)).toEqual(first)
    expect(first.state).toBe('draft')
    expect(first.publication).toBeNull()
    expect(first.methods).toHaveLength(2)
    expect(new Set(first.methods.map((method) => method.id)).size).toBe(2)
    expect(first.bodySha256).toBe(assurancePolicyHash(cmd))
    expect(
      await codeOf(() =>
        repository.createDraft(actor, { ...cmd, rules: { ...cmd.rules, maxValiditySeconds: 60 } }),
      ),
    ).toBe('ASSURANCE_POLICY_CONFLICT')
    expect(
      await codeOf(() => repository.createDraft(actor, { ...cmd, requestId: randomUUID() })),
    ).toBe('ASSURANCE_POLICY_CONFLICT')
  })

  test('revisão exige hash atual e gera recibo/auditoria reais na mesma transação', async () => {
    const actor = await user(),
      draft = await repository.createDraft(actor, command())
    const input: PublishAssurancePolicyCommand = {
      requestId: randomUUID(),
      policyId: draft.id,
      reviewedBodySha256: '0'.repeat(64),
      expectedPublishedPolicyId: await head(),
      confirmation: 'reviewed_policy_rules',
    }
    expect(await codeOf(() => repository.publish(actor, input))).toBe(
      'ASSURANCE_POLICY_REVIEW_REQUIRED',
    )
    const reviewed = { ...input, reviewedBodySha256: draft.bodySha256 }
    const receipt = await repository.publish(actor, reviewed)
    expect(await repository.publish(actor, reviewed)).toEqual(receipt)
    const document = await repository.inspect(actor, draft.id)
    expect(document.publication).toEqual(receipt)
    expect(
      await current()
        .db.select()
        .from(assurancePolicyReviews)
        .where(eq(assurancePolicyReviews.id, receipt.id)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.targetId, draft.id),
            eq(auditLogs.action, 'auth.assurance_policy.published'),
          ),
        ),
    ).toHaveLength(1)
    expect(
      await codeOf(() => repository.publish(actor, { ...reviewed, requestId: randomUUID() })),
    ).toBe('ASSURANCE_POLICY_CONFLICT')
  })

  test('publicações concorrentes com a mesma versão esperada têm uma única vencedora', async () => {
    const actor = await user(),
      other = await user(),
      expected = await head()
    const drafts = await Promise.all([
      repository.createDraft(actor, command()),
      repository.createDraft(other, command()),
    ])
    const inputs: PublishAssurancePolicyCommand[] = drafts.map((draft) => ({
      requestId: randomUUID(),
      policyId: draft.id,
      expectedPublishedPolicyId: expected,
      reviewedBodySha256: draft.bodySha256,
      confirmation: 'reviewed_policy_rules',
    }))
    const results = await Promise.allSettled([
      repository.publish(actor, inputs[0]!),
      repository.publish(other, inputs[1]!),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    const states = await Promise.all(drafts.map((draft) => repository.inspect(actor, draft.id)))
    expect(states.map((state) => state.state).sort()).toEqual(['draft', 'published'])
    if (expected) expect((await repository.inspect(actor, expected)).state).toBe('withdrawn')
  })

  test('retirada é terminal e replay da publicação antiga não ressuscita a política', async () => {
    const actor = await user(),
      result = await publish(actor, command(), await head())
    const input = {
      requestId: randomUUID(),
      policyId: result.draft.id,
      expectedBodySha256: result.draft.bodySha256,
      reason: 'normative_review' as const,
    }
    const withdrawn = await repository.withdraw(actor, input)
    expect(withdrawn.state).toBe('withdrawn')
    expect(await repository.withdraw(actor, input)).toEqual(withdrawn)
    expect(await codeOf(() => repository.publish(actor, result.input))).toBe(
      'ASSURANCE_POLICY_CONFLICT',
    )
    expect(await codeOf(() => repository.withdraw(actor, { ...input, reason: 'retired' }))).toBe(
      'ASSURANCE_POLICY_CONFLICT',
    )
    expect(await head()).toBeNull()
  })

  test('papel atual é exigido também em replay, inspeção e retirada', async () => {
    const actor = await user(),
      customer = await user('customer'),
      cmd = command()
    expect(await failureMessageOf(() => repository.createDraft(customer, cmd))).toContain(
      'administrativa ativa',
    )
    const result = await publish(actor, cmd, await head())
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, actor))
    expect(await failureMessageOf(() => repository.publish(actor, result.input))).toContain(
      'administrativa ativa',
    )
    expect(await failureMessageOf(() => repository.inspect(actor, result.draft.id))).toContain(
      'administrativa ativa',
    )
    expect(
      await failureMessageOf(() =>
        repository.withdraw(actor, {
          requestId: randomUUID(),
          policyId: result.draft.id,
          expectedBodySha256: result.draft.bodySha256,
          reason: 'retired',
        }),
      ),
    ).toContain('administrativa ativa')
    const privileged = await user('superadmin')
    expect((await repository.inspect(privileged, result.draft.id)).state).toBe('published')
  })

  test('nonce não pode atravessar criação, publicação e retirada', async () => {
    const actor = await user(),
      cmd = command(),
      draft = await repository.createDraft(actor, cmd)
    const expectedPublishedPolicyId = await head()
    expect(
      await codeOf(() =>
        repository.publish(actor, {
          requestId: cmd.requestId,
          policyId: draft.id,
          reviewedBodySha256: draft.bodySha256,
          expectedPublishedPolicyId,
          confirmation: 'reviewed_policy_rules',
        }),
      ),
    ).toBe('ASSURANCE_POLICY_CONFLICT')
    const result = await publish(actor, command(), await head())
    expect(
      await codeOf(() =>
        repository.withdraw(actor, {
          requestId: result.input.requestId,
          policyId: result.draft.id,
          expectedBodySha256: result.draft.bodySha256,
          reason: 'retired',
        }),
      ),
    ).toBe('ASSURANCE_POLICY_CONFLICT')
  })

  test('FK recusa aprovação inventada e hash divergente não passa no leitor', async () => {
    const actor = await user(),
      draft = await repository.createDraft(
        actor,
        (() => {
          const cmd = command({ purpose: 'guardian_transfer' })
          return { ...cmd, rules: { ...cmd.rules, onInconclusive: 'deny' as const } }
        })(),
      )
    expect(
      await codeOf(() =>
        current()
          .db.update(assurancePolicies)
          .set({
            state: 'published',
            publicationRef: randomUUID(),
            publishedBy: actor,
            publishedAt: at,
          })
          .where(eq(assurancePolicies.id, draft.id)),
      ),
    ).toBe('23503')
    await current()
      .db.update(assurancePolicies)
      .set({
        rules: {
          ...draft.rules,
          rationale: 'Conteúdo adulterado apenas nesta prova SQL sintética.',
        },
      })
      .where(eq(assurancePolicies.id, draft.id))
    expect(await codeOf(() => repository.inspect(actor, draft.id))).toBe(
      'ASSURANCE_POLICY_INTEGRITY_ERROR',
    )
    await current()
      .db.update(assurancePolicies)
      .set({ rules: draft.rules })
      .where(eq(assurancePolicies.id, draft.id))
    expect((await repository.inspect(actor, draft.id)).state).toBe('draft')
  })

  test('mesmo id de rascunho concorre entre atores/finalidades sem falha de unicidade bruta', async () => {
    const actor = await user(),
      other = await user(),
      cmd = command()
    const different = {
      ...cmd,
      purpose: 'profile_administration' as const,
      rules: { ...cmd.rules, onInconclusive: 'deny' as const },
    }
    const results: (string | null)[] = await Promise.all([
      codeOf(() => repository.createDraft(actor, cmd)),
      codeOf(() => repository.createDraft(other, different)),
    ])
    expect(results.sort()).toEqual(['ASSURANCE_POLICY_CONFLICT', null].sort())
  })

  test('evidência declarada não admite resultado verificado; método/revogação/período têm cercas SQL', async () => {
    const actor = await user(),
      cmd = command({ subjectKind: 'account' })
    const result = await publish(actor, { ...cmd, rules: { ...cmd.rules, onInconclusive: 'deny' } })
    const declared = result.document.methods.find((method) => method.kind === 'declared_age')
    if (!declared) throw new Error('Método declarado ausente.')
    const evidence = {
      id: randomUUID(),
      accountId: actor,
      policyId: result.draft.id,
      methodRef: declared.id,
      methodKind: 'declared_age' as const,
      outcome: 'declared' as const,
      ageBand: 'adult' as const,
      recordedBy: actor,
      recordedAt: at,
      reviewNote: 'Declaração sintética sem prova documental.',
      requestId: randomUUID(),
      requestHash: 'a'.repeat(64),
    }
    expect(
      await codeOf(() =>
        current()
          .db.insert(assuranceEvidence)
          .values({ ...evidence, outcome: 'verified' }),
      ),
    ).toBe('23514')
    expect(
      await codeOf(() =>
        current()
          .db.insert(assuranceEvidence)
          .values({ ...evidence, methodRef: randomUUID() }),
      ),
    ).toBe('23503')
    expect(
      await codeOf(() =>
        current()
          .db.insert(assuranceEvidence)
          .values({ ...evidence, profileId: randomUUID() }),
      ),
    ).toBe('23514')
    await current().db.insert(assuranceEvidence).values(evidence)
    const decision = {
      id: randomUUID(),
      evidenceId: evidence.id,
      assessedAt: at,
      expiresAt: new Date(at.getTime() + 60_000),
    }
    expect(
      await codeOf(() =>
        current()
          .db.insert(assuranceDecisions)
          .values({ ...decision, expiresAt: at }),
      ),
    ).toBe('23514')
    await current().db.insert(assuranceDecisions).values(decision)
    expect(
      await codeOf(() =>
        current()
          .db.insert(assuranceDecisionRevocations)
          .values({
            id: randomUUID(),
            decisionId: randomUUID(),
            requestId: randomUUID(),
            requestHash: 'b'.repeat(64),
            revokedBy: actor,
            revokedAt: at,
            reason: 'incorrect_evidence',
          }),
      ),
    ).toBe('23503')
    // Remover o sujeito leva seus dados etários; revisão de política mantém autoria histórica sem FK de login.
    await current().db.delete(users).where(eq(users.id, actor))
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.id, evidence.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(assuranceDecisions)
        .where(eq(assuranceDecisions.id, decision.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(assurancePolicyReviews)
        .where(eq(assurancePolicyReviews.id, result.receipt.id)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(assurancePolicyMethods)
        .where(eq(assurancePolicyMethods.policyId, result.draft.id)),
    ).toHaveLength(2)
  })

  async function manualFixture(subjectKind: 'profile' | 'account' = 'profile') {
    const actor = await user(),
      target = await user('customer'),
      profileId = randomUUID()
    if (subjectKind === 'profile')
      await current().db.insert(profiles).values({
        id: profileId,
        accountUserId: target,
        name: 'Perfil sintético',
        birthDate: '2016-05-10',
        createdAt: at,
        updatedAt: at,
      })
    const cmd = command({ subjectKind })
    const publication = await publish(
      actor,
      {
        ...cmd,
        rules: {
          ...cmd.rules,
          allowedAgeBands: subjectKind === 'account' ? ['adult'] : cmd.rules.allowedAgeBands,
          onInconclusive: 'deny',
        },
      },
      await head('educational_access', subjectKind),
    )
    const method = publication.document.methods.find(
      (method) => method.kind === 'manual_age_review',
    )
    if (!method) throw new Error('Método ausente.')
    const clock = { now: at }
    const sut = new DrizzleAgeAssessmentRepository(current().db, () => clock.now, randomUUID)
    const input: RecordAgeAssessmentCommand = {
      requestId: randomUUID(),
      policyId: publication.draft.id,
      methodRef: method.id,
      subject:
        subjectKind === 'profile'
          ? { kind: 'profile', profileId }
          : { kind: 'account', accountId: target },
      expectedProfileAgeVersion: subjectKind === 'profile' ? 1 : null,
      outcome: 'verified',
      ageBand: subjectKind === 'profile' ? 'under_13' : 'adult',
      expiresAt: new Date(at.getTime() + 60_000).toISOString(),
      reviewNote: 'Revisão humana sintética, sem documento real.',
    }
    return { actor, target, profileId, clock, sut, input, publication }
  }

  test('revisão humana grava evidência/decisão/auditoria e o leitor qualifica sem conceder guarda', async () => {
    const f = await manualFixture(),
      result = await f.sut.recordReviewed(f.actor, f.input)
    expect(await f.sut.recordReviewed(f.actor, f.input)).toEqual(result)
    expect(result.guardianAuthorityDecisionRef).toBeNull()
    expect(result).toMatchObject({
      state: 'confirmed',
      confidence: 'sufficient',
      subject: f.input.subject,
    })
    const qualified = await f.sut.qualify(f.input.subject, 'educational_access')
    expect(qualified.status).toBe('confirmed')
    if (qualified.status !== 'confirmed') throw new Error('Qualificação esperada.')
    expect(qualified.validUntil).toBe(new Date(at.getTime() + 2000).toISOString())
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.id, result.evidenceRef)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.targetId, result.id),
            eq(auditLogs.action, 'auth.age_assessment.recorded'),
          ),
        ),
    ).toHaveLength(1)
    expect(
      await codeOf(() =>
        f.sut.recordReviewed(f.actor, {
          ...f.input,
          reviewNote: 'Outra avaliação para o mesmo pedido sintético.',
        }),
      ),
    ).toBe('AGE_ASSESSMENT_CONFLICT')
  })

  test('revisão inconclusiva substitui confirmação anterior e não faz fallback ao fato mais favorável', async () => {
    const f = await manualFixture(),
      original = await f.sut.recordReviewed(f.actor, f.input)
    const updated = await f.sut.recordReviewed(f.actor, {
      ...f.input,
      requestId: randomUUID(),
      outcome: 'inconclusive',
    })
    expect(updated.state).toBe('inconclusive')
    expect(await f.sut.qualify(f.input.subject, 'educational_access')).toEqual({
      status: 'regularization_required',
      reason: 'inconclusive',
    })
    expect((await f.sut.recordReviewed(f.actor, f.input)).state).toBe('revoked')
    expect(
      await current()
        .db.select()
        .from(assuranceDecisionRevocations)
        .where(eq(assuranceDecisionRevocations.decisionId, original.id)),
    ).toHaveLength(1)
  })

  test('revogação é idempotente e não restaura avaliação; nonce não atravessa registro e retirada', async () => {
    const f = await manualFixture(),
      assessment = await f.sut.recordReviewed(f.actor, f.input)
    expect(
      await codeOf(() =>
        f.sut.revoke(f.actor, {
          requestId: f.input.requestId,
          assessmentId: assessment.id,
          reason: 'incorrect_evidence',
        }),
      ),
    ).toBe('AGE_ASSESSMENT_CONFLICT')
    const input = {
      requestId: randomUUID(),
      assessmentId: assessment.id,
      reason: 'incorrect_evidence' as const,
    }
    const revoked = await f.sut.revoke(f.actor, input)
    expect(revoked.state).toBe('revoked')
    expect(await f.sut.revoke(f.actor, input)).toEqual(revoked)
    expect(await f.sut.qualify(f.input.subject, 'educational_access')).toEqual({
      status: 'regularization_required',
      reason: 'revoked',
    })
    expect(
      await codeOf(() => f.sut.recordReviewed(f.actor, { ...f.input, requestId: input.requestId })),
    ).toBe('AGE_ASSESSMENT_CONFLICT')
    expect(await codeOf(() => f.sut.revoke(f.actor, { ...input, reason: 'policy_review' }))).toBe(
      'AGE_ASSESSMENT_CONFLICT',
    )
  })

  test('papel, método humano, versão do cadastro e faixa são atuais, inclusive em replay', async () => {
    const f = await manualFixture(),
      declared = f.publication.document.methods.find((method) => method.kind === 'declared_age')
    if (!declared) throw new Error('Método ausente.')
    expect(
      await codeOf(() => f.sut.recordReviewed(f.actor, { ...f.input, methodRef: declared.id })),
    ).toBe('AGE_ASSESSMENT_CONFLICT')
    expect(
      await codeOf(() =>
        f.sut.recordReviewed(f.actor, { ...f.input, expectedProfileAgeVersion: 2 }),
      ),
    ).toBe('AGE_ASSESSMENT_CONFLICT')
    expect(
      await codeOf(() => f.sut.recordReviewed(f.actor, { ...f.input, ageBand: 'adult' })),
    ).toBe('AGE_ASSESSMENT_CONFLICT')
    const result = await f.sut.recordReviewed(f.actor, f.input)
    await current().db.update(profiles).set({ ageVersion: 2 }).where(eq(profiles.id, f.profileId))
    expect(await f.sut.qualify(f.input.subject, 'educational_access')).toEqual({
      status: 'regularization_required',
      reason: 'subject_changed',
    })
    expect(await codeOf(() => f.sut.recordReviewed(f.actor, f.input))).toBe(
      'AGE_ASSESSMENT_CONFLICT',
    )
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, f.actor))
    expect(
      await failureMessageOf(() =>
        f.sut.revoke(f.actor, {
          requestId: randomUUID(),
          assessmentId: result.id,
          reason: 'subject_request',
        }),
      ),
    ).toContain('administrativa ativa')
  })

  test('expiração e substituição da política retiram qualificação sem apagar histórico', async () => {
    const f = await manualFixture(),
      decision = await f.sut.recordReviewed(f.actor, f.input)
    f.clock.now = new Date(decision.expiresAt)
    expect(await f.sut.qualify(f.input.subject, 'educational_access')).toEqual({
      status: 'regularization_required',
      reason: 'expired',
    })
    f.clock.now = at
    await publish(f.actor, command(), f.publication.draft.id)
    expect(await f.sut.qualify(f.input.subject, 'educational_access')).toEqual({
      status: 'regularization_required',
      reason: 'policy_changed',
    })
    expect(
      await current()
        .db.select()
        .from(assuranceDecisions)
        .where(eq(assuranceDecisions.id, decision.id)),
    ).toHaveLength(1)
  })

  test('duas revisões concorrentes conservam somente um fato não revogado, mesmo no mesmo milissegundo', async () => {
    const f = await manualFixture(),
      other = await user()
    const results = await Promise.all([
      f.sut.recordReviewed(f.actor, f.input),
      f.sut.recordReviewed(other, { ...f.input, requestId: randomUUID(), outcome: 'inconclusive' }),
    ])
    const revocations = await current()
      .db.select({ id: assuranceDecisionRevocations.decisionId })
      .from(assuranceDecisionRevocations)
      .where(eq(assuranceDecisionRevocations.decisionId, results[0]!.id))
    const winner = revocations.length ? results[1]! : results[0]!
    const qualified = await f.sut.qualify(f.input.subject, 'educational_access')
    expect(qualified.status).toBe(
      winner.state === 'confirmed' ? 'confirmed' : 'regularization_required',
    )
    const second = await f.sut.recordReviewed(other, {
      ...f.input,
      requestId: randomUUID(),
      outcome: 'inconclusive',
    })
    expect((await f.sut.recordReviewed(f.actor, f.input)).state).toBe('revoked')
    expect(second.state).toBe('inconclusive')
  })

  test('atraso após o SQL desfaz avaliação nova e revogação da anterior integralmente', async () => {
    const f = await manualFixture(),
      original = await f.sut.recordReviewed(f.actor, f.input)
    const input = { ...f.input, requestId: randomUUID(), outcome: 'inconclusive' as const }
    const observed = drizzle(current().sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query, params) {
          if (
            query.startsWith('insert into "auth"."audit_logs"') &&
            params.includes('auth.age_assessment.recorded')
          )
            f.clock.now = new Date(at.getTime() + 2000)
        },
      },
    })
    const sut = new DrizzleAgeAssessmentRepository(observed, () => f.clock.now, randomUUID)
    expect(await codeOf(() => sut.recordReviewed(f.actor, input))).toBe(
      'AGE_ASSESSMENT_UNAVAILABLE',
    )
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.requestId, input.requestId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(assuranceDecisionRevocations)
        .where(eq(assuranceDecisionRevocations.decisionId, original.id)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, input.requestId)),
    ).toHaveLength(0)
    f.clock.now = at
    expect((await f.sut.qualify(f.input.subject, 'educational_access')).status).toBe('confirmed')
  })

  test('avaliação adulta não cria guarda nem permite avaliar conta inativa', async () => {
    const f = await manualFixture('account')
    const decision = await f.sut.recordReviewed(f.actor, f.input)
    expect(decision).toMatchObject({ ageBand: 'adult', guardianAuthorityDecisionRef: null })
    expect((await f.sut.qualify(f.input.subject, 'educational_access')).status).toBe('confirmed')
    await current().db.update(users).set({ status: 'suspended' }).where(eq(users.id, f.target))
    expect(await codeOf(() => f.sut.recordReviewed(f.actor, f.input))).toBe(
      'AGE_ASSESSMENT_CONFLICT',
    )
    expect(await f.sut.qualify(f.input.subject, 'educational_access')).toEqual({
      status: 'temporarily_unavailable',
      reason: 'assessment_unavailable',
    })
  })

  test('registro duplicado concorrente repete o mesmo fato e auditoria uma única vez', async () => {
    const f = await manualFixture()
    const results = await Promise.all([
      f.sut.recordReviewed(f.actor, f.input),
      f.sut.recordReviewed(f.actor, f.input),
    ])
    expect(results[0]).toEqual(results[1])
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.requestId, f.input.requestId)),
    ).toHaveLength(1)
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, f.input.requestId)),
    ).toHaveLength(1)
  })

  test('leitura que ultrapassa a janela devolve indisponibilidade e não altera a avaliação', async () => {
    const f = await manualFixture(),
      decision = await f.sut.recordReviewed(f.actor, f.input)
    const observed = drizzle(current().sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query) {
          if (query.includes('from "auth"."assurance_decisions"'))
            f.clock.now = new Date(at.getTime() + 2000)
        },
      },
    })
    const sut = new DrizzleAgeAssessmentRepository(observed, () => f.clock.now, randomUUID)
    expect(await sut.qualify(f.input.subject, 'educational_access')).toEqual({
      status: 'temporarily_unavailable',
      reason: 'assessment_unavailable',
    })
    expect(
      await current()
        .db.select()
        .from(assuranceDecisions)
        .where(eq(assuranceDecisions.id, decision.id)),
    ).toHaveLength(1)
    f.clock.now = at
    expect((await f.sut.qualify(f.input.subject, 'educational_access')).status).toBe('confirmed')
  })

  test('revogação que ultrapassa a janela faz rollback também da auditoria', async () => {
    const f = await manualFixture(),
      decision = await f.sut.recordReviewed(f.actor, f.input)
    const input = {
      requestId: randomUUID(),
      assessmentId: decision.id,
      reason: 'subject_request' as const,
    }
    const observed = drizzle(current().sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query, params) {
          if (
            query.startsWith('insert into "auth"."audit_logs"') &&
            params.includes('auth.age_assessment.revoked')
          )
            f.clock.now = new Date(at.getTime() + 2000)
        },
      },
    })
    const sut = new DrizzleAgeAssessmentRepository(observed, () => f.clock.now, randomUUID)
    expect(await codeOf(() => sut.revoke(f.actor, input))).toBe('AGE_ASSESSMENT_UNAVAILABLE')
    expect(
      await current()
        .db.select()
        .from(assuranceDecisionRevocations)
        .where(eq(assuranceDecisionRevocations.decisionId, decision.id)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(auditLogs).where(eq(auditLogs.requestId, input.requestId)),
    ).toHaveLength(0)
    f.clock.now = at
    expect((await f.sut.qualify(f.input.subject, 'educational_access')).status).toBe('confirmed')
  })

  function http(internalToken: string | undefined = 'synthetic-assurance-token') {
    const service = new AssuranceService(
      repository,
      new DrizzleAgeAssessmentRepository(current().db, () => at, randomUUID),
    )
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const response = buildErrorResponse({
          code,
          error,
          logger: createLogger({ level: 'error' }),
        })
        set.status = response.status
        return response.body
      })
      .use(assuranceAdminRoutes({ service, internalToken }))
      .use(ageQualificationRoutes({ service, internalToken }))
  }
  function operatorHeaders(actor: string): Record<string, string> {
    return {
      'x-internal-token': 'synthetic-assurance-token',
      'x-auth-user-id': actor,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
  }
  function request(method: string, path: string, headers: Record<string, string>, body?: unknown) {
    return new Request(`http://localhost${path}`, {
      method,
      headers: {
        ...headers,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  }

  test('HTTP real cria/revisa/publica política e faz paginação estrita sem default de finalidade', async () => {
    const actor = await user(),
      app = http(),
      headers = operatorHeaders(actor)
    const cmd = command({ purpose: 'profile_claim', subjectKind: 'account' })
    const input: CreateAssurancePolicyCommand = {
      ...cmd,
      rules: { ...cmd.rules, onInconclusive: 'deny' },
    }
    const created = await app.handle(
      request('POST', '/auth/admin/assurance-policies', headers, input),
    )
    expect(created.status).toBe(201)
    const draft = AssurancePolicyDocumentSchema.parse(await created.json())
    const review = await app.handle(
      request('GET', `/auth/admin/assurance-policies/${draft.id}`, headers),
    )
    expect(review.status).toBe(200)
    const inspection = AssurancePolicyInspectionSchema.parse(await review.json())
    expect(inspection.currentPolicyId).toBeNull()
    const publication = {
      requestId: randomUUID(),
      reviewedBodySha256: draft.bodySha256,
      expectedPublishedPolicyId: null,
      confirmation: 'reviewed_policy_rules',
    }
    expect(
      (
        await app.handle(
          request('POST', `/auth/admin/assurance-policies/${draft.id}/publish`, headers, {
            ...publication,
            reviewedBodySha256: '0'.repeat(64),
          }),
        )
      ).status,
    ).toBe(409)
    const published = await app.handle(
      request('POST', `/auth/admin/assurance-policies/${draft.id}/publish`, headers, publication),
    )
    expect(published.status).toBe(200)
    expect(AssurancePolicyPublicationReceiptSchema.parse(await published.json()).policyId).toBe(
      draft.id,
    )
    await repository.createDraft(actor, {
      ...input,
      requestId: randomUUID(),
      policyVersion: randomUUID(),
    })
    await repository.createDraft(actor, {
      ...input,
      requestId: randomUUID(),
      policyVersion: randomUUID(),
    })
    const firstResponse = await app.handle(
      request(
        'GET',
        '/auth/admin/assurance-policies?purpose=profile_claim&subjectKind=account&limit=2',
        headers,
      ),
    )
    expect(firstResponse.status).toBe(200)
    expect(firstResponse.headers.get('cache-control')).toBe('private, no-store')
    const first = AssurancePolicyPageSchema.parse(await firstResponse.json())
    expect(first.policies).toHaveLength(2)
    expect(first.nextCursor === null).toBe(false)
    const secondResponse = await app.handle(
      request(
        'GET',
        `/auth/admin/assurance-policies?purpose=profile_claim&subjectKind=account&limit=2&after=${first.nextCursor}`,
        headers,
      ),
    )
    const second = AssurancePolicyPageSchema.parse(await secondResponse.json())
    expect(second.policies).toHaveLength(1)
    expect(new Set([...first.policies, ...second.policies].map((policy) => policy.id)).size).toBe(3)
    expect(second.nextCursor).toBeNull()
    await repository.createDraft(actor, command())
    const allResponse = await app.handle(
      request('GET', '/auth/admin/assurance-policies?limit=100', headers),
    )
    expect(allResponse.status).toBe(200)
    const all = AssurancePolicyPageSchema.parse(await allResponse.json())
    expect(all.policies.some((policy) => policy.purpose === 'profile_claim')).toBe(true)
    expect(all.policies.some((policy) => policy.purpose !== 'profile_claim')).toBe(true)
    for (const query of [
      'purpose=bogus',
      'limit=0',
      'limit=1.5',
      'subjectKind=bogus',
      'state=bogus',
      'unrecognized=true',
    ])
      expect(
        (await app.handle(request('GET', `/auth/admin/assurance-policies?${query}`, headers)))
          .status,
      ).toBe(400)
  })

  test('HTTP real registra e revoga avaliação; consulta interna não revela evidência privada', async () => {
    const f = await manualFixture(),
      app = http(),
      headers = operatorHeaders(f.actor)
    const recorded = await app.handle(
      request('POST', '/auth/admin/age-assessments', headers, f.input),
    )
    expect(recorded.status).toBe(201)
    const decision = AgeAssuranceDecisionSchema.parse(await recorded.json())
    const internal = { 'x-internal-token': 'synthetic-assurance-token' }
    const selection = { subject: f.input.subject, purpose: 'educational_access' }
    const currentResponse = await app.handle(
      request('POST', '/auth/internal/age-qualification', internal, selection),
    )
    expect(currentResponse.status).toBe(200)
    expect(currentResponse.headers.get('cache-control')).toBe('private, no-store')
    const qualified = AssuranceQualificationSchema.parse(await currentResponse.json())
    expect(qualified.status).toBe('confirmed')
    expect(JSON.stringify(qualified).includes('reviewNote')).toBe(false)
    expect(JSON.stringify(qualified).includes('birthDate')).toBe(false)
    const revoked = await app.handle(
      request('POST', `/auth/admin/age-assessments/${decision.id}/revoke`, headers, {
        requestId: randomUUID(),
        reason: 'incorrect_evidence',
      }),
    )
    expect(revoked.status).toBe(200)
    expect(AgeAssuranceDecisionSchema.parse(await revoked.json()).state).toBe('revoked')
    const after = await app.handle(
      request('POST', '/auth/internal/age-qualification', internal, selection),
    )
    expect(AssuranceQualificationSchema.parse(await after.json())).toEqual({
      status: 'regularization_required',
      reason: 'revoked',
    })
  })

  test('HTTP exige token configurado/gestão real e bloqueia contextos de criança, família, suporte e desktop', async () => {
    const actor = await user(),
      customer = await user('customer'),
      app = http(),
      headers = operatorHeaders(actor)
    const rejected: Record<string, string>[] = [{}, { ...headers, 'x-internal-token': 'wrong' }]
    for (const invalid of rejected)
      expect(
        (await app.handle(request('GET', '/auth/admin/assurance-policies', invalid))).status,
      ).toBe(401)
    expect(
      (await http('').handle(request('GET', '/auth/admin/assurance-policies', headers))).status,
    ).toBe(401)
    const contexts: Record<string, string>[] = [
      { 'x-auth-user-role': 'staff' },
      { 'x-auth-kids-context': 'parent' },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-impersonator-id': randomUUID() },
      { 'x-auth-account-id': randomUUID() },
      { 'x-auth-desktop-device-id': randomUUID() },
      { 'x-auth-user-id': customer },
    ]
    for (const context of contexts)
      expect(
        (
          await app.handle(
            request('GET', '/auth/admin/assurance-policies', { ...headers, ...context }),
          )
        ).status,
      ).toBe(403)
    const selection = {
      subject: { kind: 'account', accountId: actor },
      purpose: 'educational_access',
    }
    const browserHeaders: Record<string, string>[] = [
      headers,
      { authorization: 'Bearer forged' },
      { 'x-auth-user-id': actor },
    ]
    for (const browser of browserHeaders)
      expect(
        (
          await app.handle(
            request(
              'POST',
              '/auth/internal/age-qualification',
              { 'x-internal-token': 'synthetic-assurance-token', ...browser },
              selection,
            ),
          )
        ).status,
      ).toBe(401)
  })

  test('HTTP rejeita campos autorizadores extras e refinamentos inválidos antes de persistir', async () => {
    const f = await manualFixture(),
      app = http(),
      headers = operatorHeaders(f.actor)
    const cmd = command()
    expect(
      (
        await app.handle(
          request('POST', '/auth/admin/assurance-policies', headers, {
            ...cmd,
            publishedBy: f.actor,
          }),
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await app.handle(
          request('POST', '/auth/admin/age-assessments', headers, {
            ...f.input,
            confidence: 'sufficient',
          }),
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await app.handle(
          request('POST', '/auth/admin/age-assessments', headers, {
            ...f.input,
            expectedProfileAgeVersion: null,
          }),
        )
      ).status,
    ).toBe(400)
    expect(
      (
        await app.handle(
          request(
            'POST',
            '/auth/internal/age-qualification',
            { 'x-internal-token': 'synthetic-assurance-token' },
            { subject: f.input.subject, purpose: 'educational_access', actor: f.actor },
          ),
        )
      ).status,
    ).toBe(400)
    expect(
      await current()
        .db.select()
        .from(assuranceEvidence)
        .where(eq(assuranceEvidence.requestId, f.input.requestId)),
    ).toHaveLength(0)
  })

  test('apelido e reenviar o mesmo nascimento preservam avaliação; mudar nascimento exige nova prova', async () => {
    const f = await manualFixture()
    await f.sut.recordReviewed(f.actor, f.input)
    const change = (changes: { publicNickname?: string; birthDate?: string }) =>
      current().db.transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(profiles)
          .where(eq(profiles.id, f.profileId))
          .for('update')
        if (!row) throw new Error('Perfil ausente.')
        return persistProfileDetails(tx, row, { changes, voiceActor: null, now: at })
      })
    const renamed = await change({ publicNickname: 'Cometa Azul' })
    expect(renamed?.detailsVersion).toBe(2)
    expect((await f.sut.qualify(f.input.subject, 'educational_access')).status).toBe('confirmed')
    await change({ birthDate: '2016-05-10' })
    expect((await f.sut.qualify(f.input.subject, 'educational_access')).status).toBe('confirmed')
    await change({ birthDate: '2016-06-10' })
    expect(await f.sut.qualify(f.input.subject, 'educational_access')).toEqual({
      status: 'regularization_required',
      reason: 'subject_changed',
    })
  })

  test('caso administrativo resolve cadastro e política reais sem divulgar nascimento, nota ou segredo', async () => {
    const f = await manualFixture()
    const before = await f.sut.reviewSubject(f.actor, f.input.subject, 'educational_access')
    expect(before).toMatchObject({
      subject: f.input.subject,
      purpose: 'educational_access',
      label: 'Perfil sintético',
      profileAgeVersion: 1,
      declaredAgeBand: 'under_13',
      latest: null,
      qualification: { status: 'regularization_required', reason: 'missing' },
    })
    expect(before.policy?.id).toBe(f.input.policyId)
    const decision = await f.sut.recordReviewed(f.actor, f.input)
    const after = await f.sut.reviewSubject(f.actor, f.input.subject, 'educational_access')
    expect(AgeAssessmentReviewSchema.parse(after).latest).toEqual({
      assessment: decision,
      policyId: f.input.policyId,
      profileAgeVersion: 1,
      recordedBy: f.actor,
      requestId: f.input.requestId,
    })
    expect(after.qualification.status).toBe('confirmed')
    const serialized = JSON.stringify(after)
    for (const privateValue of [
      '2016-05-10',
      f.input.reviewNote,
      'passwordHash',
      'password_hash',
      'email',
      'reviewNote',
    ])
      expect(serialized.includes(privateValue)).toBe(false)
  })

  test('caso adulto conserva tipo, finalidade e faixa sem inventar nascimento ou guarda', async () => {
    const f = await manualFixture('account')
    await f.sut.recordReviewed(f.actor, f.input)
    const result = await f.sut.reviewSubject(f.actor, f.input.subject, 'educational_access')
    expect(result).toMatchObject({
      subject: f.input.subject,
      label: 'Teste Sintético',
      profileAgeVersion: null,
      declaredAgeBand: null,
      qualification: { status: 'confirmed' },
    })
    expect(result.latest?.assessment.guardianAuthorityDecisionRef).toBeNull()
    expect(AgeAssessmentReviewSchema.safeParse({ ...result, profileAgeVersion: 1 }).success).toBe(
      false,
    )
    expect(
      AgeAssessmentReviewSchema.safeParse({ ...result, purpose: 'guardian_transfer' }).success,
    ).toBe(false)
    expect(
      AgeAssessmentReviewSchema.safeParse({
        ...result,
        latest: {
          ...result.latest,
          assessment: {
            ...result.latest?.assessment,
            subject: { kind: 'account', accountId: randomUUID() },
          },
        },
      }).success,
    ).toBe(false)
  })

  test('caso exige operador administrativo atual e sujeito disponível', async () => {
    const f = await manualFixture(),
      customer = await user('customer')
    expect(
      await failureMessageOf(() =>
        f.sut.reviewSubject(customer, f.input.subject, 'educational_access'),
      ),
    ).toContain('conta administrativa ativa')
    await current().db.update(users).set({ role: 'staff' }).where(eq(users.id, f.actor))
    expect(
      await failureMessageOf(() =>
        f.sut.reviewSubject(f.actor, f.input.subject, 'educational_access'),
      ),
    ).toContain('conta administrativa ativa')
    const admin = await user()
    for (const subject of [
      { kind: 'profile' as const, profileId: randomUUID() },
      { kind: 'account' as const, accountId: randomUUID() },
    ])
      expect(await codeOf(() => f.sut.reviewSubject(admin, subject, 'educational_access'))).toBe(
        'AGE_ASSESSMENT_SUBJECT_NOT_FOUND',
      )
    await current()
      .db.update(profiles)
      .set({ status: 'archived' })
      .where(eq(profiles.id, f.profileId))
    expect(
      await codeOf(() => f.sut.reviewSubject(admin, f.input.subject, 'educational_access')),
    ).toBe('AGE_ASSESSMENT_SUBJECT_NOT_FOUND')
    await current().db.update(users).set({ status: 'suspended' }).where(eq(users.id, f.target))
    expect(
      await codeOf(() =>
        f.sut.reviewSubject(admin, { kind: 'account', accountId: f.target }, 'educational_access'),
      ),
    ).toBe('AGE_ASSESSMENT_SUBJECT_NOT_FOUND')
  })

  test('caso mostra regularização após substituir ou retirar política, preservando referência anterior', async () => {
    const f = await manualFixture(),
      original = await f.sut.recordReviewed(f.actor, f.input)
    const replacement = await publish(f.actor, command(), f.input.policyId)
    const changed = await f.sut.reviewSubject(f.actor, f.input.subject, 'educational_access')
    expect(changed.policy?.id).toBe(replacement.draft.id)
    expect(changed.latest?.assessment.id).toBe(original.id)
    expect(changed.qualification).toEqual({
      status: 'regularization_required',
      reason: 'policy_changed',
    })
    await repository.withdraw(f.actor, {
      requestId: randomUUID(),
      policyId: replacement.draft.id,
      expectedBodySha256: replacement.document.bodySha256,
      reason: 'correction',
    })
    const withdrawn = await f.sut.reviewSubject(f.actor, f.input.subject, 'educational_access')
    expect(withdrawn.policy).toBeNull()
    expect(withdrawn.latest?.assessment.id).toBe(original.id)
    expect(withdrawn.qualification).toEqual({
      status: 'temporarily_unavailable',
      reason: 'policy_unavailable',
    })
  })

  test('caso não devolve snapshot administrativo após expirar sua janela de leitura', async () => {
    const f = await manualFixture()
    const queries: string[] = []
    const observed = drizzle(current().sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query) {
          queries.push(query)
          if (query.includes('from "auth"."assurance_decisions"'))
            f.clock.now = new Date(at.getTime() + 2000)
        },
      },
    })
    const sut = new DrizzleAgeAssessmentRepository(observed, () => f.clock.now, randomUUID)
    expect(
      await codeOf(() => sut.reviewSubject(f.actor, f.input.subject, 'educational_access')),
    ).toBe('AGE_ASSESSMENT_UNAVAILABLE')
    expect(queries.some((query) => /^(insert|update|delete) /i.test(query))).toBe(false)
  })

  test('HTTP do caso mantém contrato estrito, privacidade e autoridade administrativa', async () => {
    const f = await manualFixture(),
      app = http(),
      headers = operatorHeaders(f.actor)
    const path = `/auth/admin/age-assessments/review?subjectKind=profile&subjectId=${f.profileId}&purpose=educational_access`
    const result = await app.handle(request('GET', path, headers))
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(AgeAssessmentReviewSchema.parse(await result.json()).profileAgeVersion).toBe(1)
    expect((await app.handle(request('GET', path, {}))).status).toBe(401)
    expect(
      (await app.handle(request('GET', path, { ...headers, 'x-auth-kids-context': 'parent' })))
        .status,
    ).toBe(403)
    for (const extra of [`&actorId=${f.actor}`, '&purpose=guardian_transfer', '&role=admin'])
      expect((await app.handle(request('GET', path + extra, headers))).status).toBe(400)
    expect(
      (await app.handle(request('GET', '/auth/admin/age-assessments/review', headers))).status,
    ).toBe(400)
    await current().db.update(users).set({ role: 'customer' }).where(eq(users.id, f.actor))
    expect((await app.handle(request('GET', path, headers))).status).toBe(403)
  })

  test('janela administrativa inclui a primeira consulta que estabelece o snapshot', async () => {
    const f = await manualFixture()
    const observed = drizzle(current().sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query, params) {
          if (
            query.includes('from "auth"."users"') &&
            query.includes('"role"') &&
            params.includes(f.actor)
          )
            f.clock.now = new Date(at.getTime() + 2000)
        },
      },
    })
    const sut = new DrizzleAgeAssessmentRepository(observed, () => f.clock.now, randomUUID)
    expect(
      await codeOf(() => sut.reviewSubject(f.actor, f.input.subject, 'educational_access')),
    ).toBe('AGE_ASSESSMENT_UNAVAILABLE')
  })
})
