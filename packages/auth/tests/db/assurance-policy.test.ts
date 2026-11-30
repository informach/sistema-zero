import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type {
  CreateAssurancePolicyCommand,
  PublishAssurancePolicyCommand,
} from '@sistemazero/core/assurance'
import { and, eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { assurancePolicyHash } from '../../src/domain/assurance/assurance-policy'
import { DrizzleAssurancePolicyRepository } from '../../src/infrastructure/persistence/drizzle/assurance-policy.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  assuranceDecisionRevocations,
  assuranceDecisions,
  assuranceEvidence,
  assurancePolicies,
  assurancePolicyMethods,
  assurancePolicyReviews,
  auditLogs,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'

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
  async function head() {
    const [row] = await current()
      .db.select({ id: assurancePolicies.id })
      .from(assurancePolicies)
      .where(
        and(
          eq(assurancePolicies.purpose, 'educational_access'),
          eq(assurancePolicies.subjectKind, 'profile'),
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
    const results = await Promise.all([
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
})
