import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type {
  CreateGuardianshipPolicyCommand,
  PublishGuardianshipPolicyCommand,
} from '@sistemazero/core/guardianship'
import {
  GuardianshipPolicyDocumentSchema,
  GuardianshipPolicyInspectionSchema,
  GuardianshipPolicyPageSchema,
  GuardianshipPolicyPublicationSchema,
} from '@sistemazero/core/guardianship'
import { createLogger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { GuardianshipPolicyService } from '../../src/application/guardians/guardianship-policy.service'
import { guardianshipPolicyHash } from '../../src/domain/family/guardianship-policy'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGuardianshipPolicyRepository } from '../../src/infrastructure/persistence/drizzle/guardianship-policy.repository'
import {
  auditLogs,
  guardianshipPolicies,
  guardianshipPolicyReviews,
  guardianshipPolicyWithdrawals,
  schema,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { guardianshipPolicyRoutes } from '../../src/interfaces/http/routes/guardianship-policy.routes'

const configuredUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('URL SQL familiar obrigatória.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(parsed.pathname)
  )
    throw new Error('Exige banco local descartável identificado.')
}
const databaseName = `guardianship_auth_${randomUUID().replaceAll('-', '')}`
const now = new Date('2026-11-30T12:00:00.000Z')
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
  throw new Error('A operação deveria falhar.')
}
async function code(action: () => Promise<unknown>) {
  let cause: unknown = await failure(action)
  const seen = new Set<unknown>()
  while (cause && typeof cause === 'object' && !seen.has(cause)) {
    seen.add(cause)
    if ('code' in cause && typeof cause.code === 'string') return cause.code
    cause = 'cause' in cause ? cause.cause : null
  }
  throw new Error('Falha sem código identificável.')
}
function command(): CreateGuardianshipPolicyCommand {
  return {
    requestId: randomUUID(),
    policyVersion: randomUUID(),
    textVersion: 'test-text-v1',
    textBody: 'Texto sintético para prova da política. Nenhuma declaração operacional aprovada.',
    rules: {
      declarationResult: 'accept_scoped_declaration',
      permissions: ['read_progress', 'organize_activities'],
      validitySeconds: null,
    },
  }
}

describe.skipIf(!configuredUrl)('política de responsabilidade inicial no PostgreSQL real', () => {
  let repository: DrizzleGuardianshipPolicyRepository
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const url = new URL(configuredUrl)
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
    if (!/^guardianship_auth_[0-9a-f]{32}$/.test(databaseName)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    created = true
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString(), { max: 5 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'auth_migrations',
      migrationsSchema: 'drizzle',
    })
    repository = new DrizzleGuardianshipPolicyRepository(connection.db, () => now, randomUUID)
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
    await db()
      .db.insert(users)
      .values({
        id,
        email: `${id}@example.test`,
        firstName: 'Operador',
        lastName: 'Sintético',
        passwordHash: 'not-a-real-password',
        role,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      })
    return id
  }
  function publishCommand(
    document: Awaited<ReturnType<typeof repository.createDraft>>,
    previous: string | null,
  ): PublishGuardianshipPolicyCommand {
    return {
      requestId: randomUUID(),
      policyId: document.id,
      reviewedBodySha256: document.bodySha256,
      expectedPublishedPolicyId: previous,
      confirmation: 'reviewed_guardianship_policy',
    }
  }
  async function published(actor: string) {
    const previous = await repository.current(),
      draft = await repository.createDraft(actor, command()),
      cmd = publishCommand(draft, previous?.id ?? null),
      review = await repository.publish(actor, cmd)
    return { draft, command: cmd, review }
  }

  test('rascunho é idempotente, canônico, imutável e não vira política em uso', async () => {
    const actor = await user(),
      cmd = command(),
      before = await repository.current(),
      draft = await repository.createDraft(actor, cmd)
    expect(draft).toMatchObject({
      id: cmd.requestId,
      state: 'draft',
      publication: null,
      createdBy: actor,
    })
    expect(draft.bodySha256).toBe(guardianshipPolicyHash(cmd))
    expect(
      await repository.createDraft(actor, {
        ...cmd,
        rules: { ...cmd.rules, permissions: [...cmd.rules.permissions].reverse() },
      }),
    ).toEqual(draft)
    expect(await repository.current()).toEqual(before)
    expect(
      await code(() =>
        repository.createDraft(actor, { ...cmd, textBody: `${cmd.textBody} Modificado.` }),
      ),
    ).toBe('GUARDIANSHIP_POLICY_CONFLICT')
    expect(
      await code(() => repository.createDraft(actor, { ...cmd, requestId: randomUUID() })),
    ).toBe('GUARDIANSHIP_POLICY_CONFLICT')
    const other = await user()
    expect(await code(() => repository.createDraft(other, cmd))).toBe(
      'GUARDIANSHIP_POLICY_CONFLICT',
    )
  })

  test('publicação concorrente respeita CAS e conserva a substituída como histórico válido', async () => {
    const actor = await user(),
      first = await published(actor),
      a = await repository.createDraft(actor, command()),
      b = await repository.createDraft(actor, command())
    const results = await Promise.allSettled([
      repository.publish(actor, publishCommand(a, first.draft.id)),
      repository.publish(actor, publishCommand(b, first.draft.id)),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    expect((await repository.review(actor, first.draft.id)).document.state).toBe('superseded')
    expect(
      await db()
        .db.select()
        .from(guardianshipPolicies)
        .where(eq(guardianshipPolicies.state, 'published')),
    ).toHaveLength(1)
    expect((await repository.current())?.id).not.toBe(first.draft.id)
    expect(
      await db()
        .db.select()
        .from(guardianshipPolicyReviews)
        .where(inArray(guardianshipPolicyReviews.policyId, [a.id, b.id])),
    ).toHaveLength(1)
  })

  test('recibo real é exigido e SQL não aceita corpo/hash ou versão adulterados', async () => {
    const actor = await user(),
      draft = await repository.createDraft(actor, command())
    expect(
      await code(() =>
        db()
          .db.update(guardianshipPolicies)
          .set({ state: 'superseded', publicationRef: randomUUID() })
          .where(eq(guardianshipPolicies.id, draft.id)),
      ),
    ).toBe('23503')
    expect(
      await code(() =>
        db()
          .db.update(guardianshipPolicies)
          .set({ canonicalBody: '{}' })
          .where(eq(guardianshipPolicies.id, draft.id)),
      ),
    ).toBe('23514')
    expect(
      await code(() =>
        db()
          .db.update(guardianshipPolicies)
          .set({ canonicalBody: '{}', bodySha256: sha256Hex('{}') })
          .where(eq(guardianshipPolicies.id, draft.id)),
      ),
    ).toBe('23514')
    const previous = (await repository.current())?.id ?? null
    expect(
      await code(() =>
        repository.publish(actor, {
          ...publishCommand(draft, previous),
          reviewedBodySha256: 'b'.repeat(64),
        }),
      ),
    ).toBe('GUARDIANSHIP_POLICY_REVIEW_REQUIRED')
  })

  test('retirada terminal e replay não ressuscitam política nem repetem auditoria', async () => {
    const actor = await user(),
      f = await published(actor)
    const cmd = {
      requestId: randomUUID(),
      policyId: f.draft.id,
      expectedBodySha256: f.draft.bodySha256,
      reason: 'normative_review' as const,
    }
    const result = await repository.withdraw(actor, cmd)
    expect(result.state).toBe('withdrawn')
    expect(await repository.withdraw(actor, cmd)).toEqual(result)
    expect(await repository.publish(actor, f.command)).toEqual(f.review)
    expect(await repository.current()).toBeNull()
    expect((await repository.review(actor, f.draft.id)).document.state).toBe('withdrawn')
    expect(
      await db()
        .db.select()
        .from(guardianshipPolicyWithdrawals)
        .where(eq(guardianshipPolicyWithdrawals.policyId, f.draft.id)),
    ).toHaveLength(1)
    expect(
      await db()
        .db.select()
        .from(auditLogs)
        .where(
          and(
            eq(auditLogs.requestId, cmd.requestId),
            eq(auditLogs.action, 'auth.guardianship_policy.withdrawn'),
          ),
        ),
    ).toHaveLength(1)
  })

  test('retirar política substituída conserva a vigente e exige mesmo ator/pedido no replay', async () => {
    const actor = await user(),
      first = await published(actor),
      second = await published(actor)
    const cmd = {
      requestId: randomUUID(),
      policyId: first.draft.id,
      expectedBodySha256: first.draft.bodySha256,
      reason: 'retired' as const,
    }
    await repository.withdraw(actor, cmd)
    expect((await repository.current())?.id).toBe(second.draft.id)
    const other = await user()
    expect(await code(() => repository.withdraw(other, cmd))).toBe('GUARDIANSHIP_POLICY_CONFLICT')
    expect(await code(() => repository.publish(other, second.command))).toBe(
      'GUARDIANSHIP_POLICY_CONFLICT',
    )
    expect(
      await code(() => repository.withdraw(actor, { ...cmd, reason: 'incorrect_policy' })),
    ).toBe('GUARDIANSHIP_POLICY_CONFLICT')
  })

  test('namespace do pedido não troca rascunho, publicação e retirada entre si', async () => {
    const actor = await user(),
      f = await published(actor),
      draft = await repository.createDraft(actor, command())
    expect(
      await code(() =>
        repository.publish(actor, { ...publishCommand(draft, f.draft.id), requestId: draft.id }),
      ),
    ).toBe('GUARDIANSHIP_POLICY_CONFLICT')
    expect(
      await code(() =>
        repository.withdraw(actor, {
          requestId: f.command.requestId,
          policyId: f.draft.id,
          expectedBodySha256: f.draft.bodySha256,
          reason: 'retired',
        }),
      ),
    ).toBe('GUARDIANSHIP_POLICY_CONFLICT')
    expect(
      await code(() =>
        repository.createDraft(actor, { ...command(), requestId: f.command.requestId }),
      ),
    ).toBe('GUARDIANSHIP_POLICY_CONFLICT')
  })

  test('papel/estado atuais são conferidos inclusive no replay; visão de aceite não revela atores', async () => {
    const actor = await user(),
      f = await published(actor)
    const view = await repository.current()
    expect(view).not.toBeNull()
    for (const field of ['createdBy', 'publication', 'reviewedBy'])
      expect(field in (view ?? {})).toBe(false)
    await db().db.update(users).set({ role: 'staff' }).where(eq(users.id, actor))
    const cause = await failure(() => repository.publish(actor, f.command))
    expect(cause instanceof Error ? cause.message : '').toContain('conta administrativa ativa')
    expect(await failure(() => repository.list(actor, { limit: 25, after: null }))).toBeInstanceOf(
      Error,
    )
    const admin = await user()
    expect((await repository.review(admin, f.draft.id)).document.publication?.reviewedBy).toBe(
      actor,
    )
  })

  test('listagem filtra/pagina sem N+1 e snapshot inclui a consulta de autorização no prazo', async () => {
    const actor = await user(),
      queries: string[] = []
    const observed = drizzle(db().sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query) {
          queries.push(query)
        },
      },
    })
    const sut = new DrizzleGuardianshipPolicyRepository(observed, () => now, randomUUID)
    const page = await sut.list(actor, { limit: 2, after: null, state: 'draft' })
    expect(page.policies).toHaveLength(2)
    expect(page.policies.every((item) => item.state === 'draft')).toBe(true)
    expect(page.nextCursor).not.toBeNull()
    expect(queries.filter((query) => query.startsWith('select')).length).toBeLessThanOrEqual(3)
    expect(queries.some((query) => /^(insert|update|delete) /i.test(query))).toBe(false)
    const clock = { value: now }
    const slow = drizzle(db().sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query) {
          if (query.includes('from "auth"."users"')) clock.value = new Date(now.getTime() + 2000)
        },
      },
    })
    expect(
      await code(() =>
        new DrizzleGuardianshipPolicyRepository(slow, () => clock.value, randomUUID).list(actor, {
          limit: 2,
          after: null,
        }),
      ),
    ).toBe('GUARDIANSHIP_POLICY_INTEGRITY_ERROR')
  })

  test('falha na auditoria desfaz o rascunho e não deixa aprovação parcial', async () => {
    const actor = await user(),
      cmd = command()
    const [existing] = await db().db.select({ id: auditLogs.id }).from(auditLogs).limit(1)
    if (!existing) throw new Error('Auditoria sintética anterior ausente.')
    const faulty = new DrizzleGuardianshipPolicyRepository(
      db().db,
      () => now,
      () => existing.id,
    )
    expect(await code(() => faulty.createDraft(actor, cmd))).toBe('23505')
    expect(
      await db()
        .db.select()
        .from(guardianshipPolicies)
        .where(eq(guardianshipPolicies.id, cmd.requestId)),
    ).toHaveLength(0)
    expect(
      await db().db.select().from(auditLogs).where(eq(auditLogs.requestId, cmd.requestId)),
    ).toHaveLength(0)
  })

  function http(token: string | undefined = 'synthetic-guardian-token') {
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
      .use(
        guardianshipPolicyRoutes({
          service: new GuardianshipPolicyService(repository),
          internalToken: token,
        }),
      )
  }
  function headers(actor: string): Record<string, string> {
    return {
      'x-internal-token': 'synthetic-guardian-token',
      'x-auth-user-id': actor,
      'x-auth-user-role': 'admin',
      'x-auth-user-status': 'active',
    }
  }
  function request(method: string, path: string, header: Record<string, string>, body?: unknown) {
    return new Request(`http://auth.test${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...header },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  }
  test('HTTP real permite revisar/publicar/retirar somente o documento explicitamente conferido', async () => {
    const actor = await user(),
      app = http(),
      header = headers(actor),
      cmd = command()
    const created = await app.handle(
      request('POST', '/auth/admin/guardianship-policies', header, cmd),
    )
    expect(created.status).toBe(201)
    expect(created.headers.get('cache-control')).toBe('private, no-store')
    const document = GuardianshipPolicyDocumentSchema.parse(await created.json())
    const inspected = await app.handle(
      request('GET', `/auth/admin/guardianship-policies/${document.id}`, header),
    )
    const inspection = GuardianshipPolicyInspectionSchema.parse(await inspected.json())
    const publicationCommand = publishCommand(document, inspection.currentPolicyId)
    const { policyId: _policyId, ...publishBody } = publicationCommand
    const published = await app.handle(
      request(
        'POST',
        `/auth/admin/guardianship-policies/${document.id}/publish`,
        header,
        publishBody,
      ),
    )
    expect(published.status).toBe(200)
    expect(GuardianshipPolicyPublicationSchema.parse(await published.json()).requestId).toBe(
      publicationCommand.requestId,
    )
    const listed = await app.handle(
      request('GET', '/auth/admin/guardianship-policies?state=published', header),
    )
    expect(
      GuardianshipPolicyPageSchema.parse(await listed.json()).policies.map((item) => item.id),
    ).toEqual([document.id])
    const withdrawn = await app.handle(
      request('POST', `/auth/admin/guardianship-policies/${document.id}/withdraw`, header, {
        requestId: randomUUID(),
        expectedBodySha256: document.bodySha256,
        reason: 'incorrect_policy',
      }),
    )
    expect(withdrawn.status).toBe(200)
    expect(GuardianshipPolicyDocumentSchema.parse(await withdrawn.json()).state).toBe('withdrawn')
  })
  test('HTTP recusa origem indevida, corpo/filtros extras e falso papel administrativo', async () => {
    const actor = await user(),
      app = http(),
      header = headers(actor),
      root = '/auth/admin/guardianship-policies'
    expect((await app.handle(request('GET', root, {}))).status).toBe(401)
    expect((await http('').handle(request('GET', root, header))).status).toBe(401)
    const contexts: Record<string, string>[] = [
      { 'x-auth-kids-context': 'parent' },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-account-id': randomUUID() },
      { 'x-auth-impersonator-id': randomUUID() },
      { 'x-auth-desktop-device-id': randomUUID() },
    ]
    for (const context of contexts)
      expect((await app.handle(request('GET', root, { ...header, ...context }))).status).toBe(403)
    for (const query of [
      '?state=bogus',
      '?role=admin',
      '?limit=0',
      '?after=bad',
      '?state=draft&state=published',
    ])
      expect((await app.handle(request('GET', `${root}${query}`, header))).status).toBe(400)
    expect(
      (await app.handle(request('POST', root, header, { ...command(), approved: true }))).status,
    ).toBe(400)
    await db().db.update(users).set({ role: 'customer' }).where(eq(users.id, actor))
    expect((await app.handle(request('GET', root, header))).status).toBe(403)
  })
})
