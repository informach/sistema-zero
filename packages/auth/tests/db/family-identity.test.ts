import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { FamilyAccountSchema, type VerifiedActor } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { createLogger } from '@sistemazero/core/logging'
import { KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { z } from 'zod'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { GuardianInvitationService } from '../../src/application/guardians/guardian-invitation.service'
import { GuardianVersionConflictError } from '../../src/domain/family/family.errors'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyRepository } from '../../src/infrastructure/persistence/drizzle/family.repository'
import { DrizzleGuardianInvitationRepository } from '../../src/infrastructure/persistence/drizzle/guardian-invitation.repository'
import {
  auditLogs,
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  guardianInvitations,
  profileConsentDecisions,
  profileGuardians,
  profiles,
  refreshTokenFamilies,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { guardiansRoutes } from '../../src/interfaces/http/routes/guardians.routes'

const configuredUrl = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('FAMILY_IDENTITY_TEST_DATABASE_URL é obrigatória nesta bateria SQL.')
if (configuredUrl) {
  const parsed = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    !['/fase1_auth', '/marketing_review_tests'].includes(parsed.pathname)
  )
    throw new Error('A prova de família exige PostgreSQL local descartável identificado.')
}

const databaseName = `family_identity_auth_${randomUUID().replaceAll('-', '')}`
const now = new Date('2026-11-29T12:00:00.000Z')
let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let databaseCreated = false

function current() {
  if (!connection) throw new Error('Banco da prova não foi preparado.')
  return connection
}

async function databaseError(action: () => Promise<unknown>): Promise<string | null> {
  try {
    await action()
    return null
  } catch (error) {
    let item: unknown = error
    const visited = new Set<unknown>()
    while (typeof item === 'object' && item !== null && !visited.has(item)) {
      visited.add(item)
      if ('code' in item && typeof item.code === 'string') return item.code
      item = 'cause' in item ? item.cause : null
    }
    throw error
  }
}

async function rejectionOf(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action()
  } catch (error) {
    return error
  }
  throw new Error('A operação deveria ter sido recusada.')
}

describe.skipIf(!configuredUrl)('família durável e guardiões no PostgreSQL real', () => {
  let repository: DrizzleFamilyRepository

  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const base = new URL(configuredUrl)
    base.pathname = '/postgres'
    admin = postgres(base.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
    if (!/^family_identity_auth_[0-9a-f]{32}$/.test(databaseName)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    databaseCreated = true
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
    repository = new DrizzleFamilyRepository(connection.db, randomUUID)
  })

  afterAll(async () => {
    if (connection) await connection.close()
    if (admin) {
      try {
        if (databaseCreated) await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    }
  })

  async function newUser() {
    const user = UserAggregate.register({
      id: randomUUID(),
      email: Email.create(`family-${randomUUID()}@example.invalid`),
      passwordHash: 'synthetic-test-hash',
      firstName: 'Responsável',
      lastName: 'Teste',
      now,
    })
    await new DrizzleUserRepository(current().db).create(user)
    return user.id
  }

  async function legacyProfile(userId: string, profileId: string = randomUUID()) {
    await current().db.insert(profiles).values({
      id: profileId,
      accountUserId: userId,
      name: 'Criança Teste',
      admissionState: 'ready',
      birthDate: '2018-01-10',
      createdAt: now,
      updatedAt: now,
    })
    return profileId
  }

  async function household() {
    const principalId = await newUser()
    const profileId = await legacyProfile(principalId)
    const family = await repository.preserveLegacyOwner(principalId, profileId, now)
    if (!family) throw new Error('Família não preservada.')
    return { principalId, profileId, family }
  }

  async function companion(
    profileId: string,
    permissions: ('read_progress' | 'manage_consents')[] = ['read_progress'],
  ) {
    const userId = await newUser()
    const [principal] = await current()
      .db.select()
      .from(profileGuardians)
      .where(and(eq(profileGuardians.profileId, profileId), eq(profileGuardians.role, 'principal')))
    if (!principal) throw new Error('Principal ausente na fixture.')
    const authorityId = randomUUID()
    await current().db.insert(guardianAuthorities).values({
      id: authorityId,
      profileId,
      userId,
      method: 'invitation_chain',
      purpose: 'profile_guardianship',
      state: 'confirmed',
      policyVersion: 'guardian-test-v1',
      evidenceRef: randomUUID(),
      parentAuthorityId: principal.authorityDecisionRef,
      assessedAt: now,
    })
    await current().db.insert(profileGuardians).values({
      profileId,
      userId,
      role: 'companion',
      state: 'active',
      permissions,
      authorityDecisionRef: authorityId,
      activationBasis: 'accepted_invitation',
      acceptedAt: now,
      startsAt: now,
    })
    return { userId, authorityId }
  }

  function actor(userId: string): VerifiedActor {
    return {
      actorId: userId,
      sessionId: randomUUID(),
      familyId: null,
      kind: 'adult',
      effectiveProfileId: null,
      supportCaseId: null,
      authorizationVersion: 1,
    }
  }

  async function parentSession(userId: string, authenticatedAt = Math.floor(now.getTime() / 1000)) {
    const sessionId = randomUUID()
    await current()
      .db.insert(refreshTokenFamilies)
      .values({
        id: sessionId,
        userId,
        kidsContext: { kind: 'parent', sessionId, authenticatedAt },
        expiresAt: new Date(now.getTime() + 3_600_000),
        createdAt: now,
        updatedAt: now,
      })
    return {
      sessionId,
      headers: {
        'x-internal-token': 'family-http-test-internal-token',
        'x-auth-user-id': userId,
        'x-auth-user-role': 'customer',
        'x-auth-user-status': 'active',
        [KIDS_IDENTITY_HEADERS.context]: 'parent',
        [KIDS_IDENTITY_HEADERS.authTime]: String(authenticatedAt),
        [KIDS_IDENTITY_HEADERS.sessionId]: sessionId,
        'content-type': 'application/json',
      },
    }
  }

  function httpApp() {
    const logger = createLogger({ level: 'error' })
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        guardiansRoutes({
          service: new GuardianService(repository, () => now),
          internalToken: 'family-http-test-internal-token',
        }),
      )
  }

  function invitationService(at = now) {
    return new GuardianInvitationService(
      new DrizzleGuardianInvitationRepository(current().db, randomUUID),
      () => at,
      randomUUID,
    )
  }

  async function invitationFixture() {
    const home = await household()
    const recipientId = await newUser()
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, recipientId))
    if (!recipient) throw new Error('Destinatário ausente.')
    const permissions: ('read_progress' | 'manage_consents')[] = [
      'read_progress',
      'manage_consents',
    ]
    const command = {
      profileId: home.profileId,
      recipientEmail: ` ${recipient.email.toUpperCase()} `,
      permissions,
      requestId: randomUUID(),
      replaces: null,
    }
    const service = invitationService()
    const issued = await service.issue(actor(home.principalId), command, true)
    if (!issued.delivery) throw new Error('Primeira emissão deveria entregar o segredo uma vez.')
    return { ...home, recipientId, command, service, issued, token: issued.delivery.token }
  }

  test('convite entrega segredo uma vez e mantém somente hash; replay não aumenta permissões', async () => {
    const fixture = await invitationFixture()
    expect(fixture.token).toMatch(/^[A-Za-z0-9_-]{43}$/)
    const [stored] = await current()
      .db.select()
      .from(guardianInvitations)
      .where(eq(guardianInvitations.id, fixture.issued.invitationId))
    expect(stored?.tokenHash).toMatch(/^[0-9a-f]{64}$/)
    expect(JSON.stringify(stored)).not.toContain(fixture.token)
    const replay = await fixture.service.issue(actor(fixture.principalId), fixture.command, true)
    expect(replay).toEqual({
      invitationId: fixture.issued.invitationId,
      version: 1,
      delivery: null,
    })
    let conflict: unknown = null
    try {
      await fixture.service.issue(
        actor(fixture.principalId),
        { ...fixture.command, permissions: ['read_progress'] },
        true,
      )
    } catch (error) {
      conflict = error
    }
    expect(conflict).toBeInstanceOf(GuardianVersionConflictError)
    expect(
      await repository.authorizeGuardian(
        fixture.recipientId,
        fixture.profileId,
        'read_progress',
        now,
        true,
      ),
    ).toBeNull()
  })

  test('conta errada não consome convite; dois aceites concorrentes produzem uma única relação', async () => {
    const fixture = await invitationFixture()
    const stranger = await newUser()
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(stranger), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const accepted = await Promise.all([
      fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
    ])
    expect(accepted[0]).toEqual(accepted[1])
    const guards = await current()
      .db.select()
      .from(profileGuardians)
      .where(
        and(
          eq(profileGuardians.profileId, fixture.profileId),
          eq(profileGuardians.userId, fixture.recipientId),
        ),
      )
    expect(guards).toHaveLength(1)
    expect(guards[0]?.permissions).toEqual(['manage_consents', 'read_progress'])
    expect(
      await repository.authorizeMember(
        fixture.family.id,
        fixture.recipientId,
        'manage_billing',
        now,
      ),
    ).toBeNull()
    const audit = await current()
      .db.select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.targetId, fixture.issued.invitationId),
          eq(auditLogs.action, 'auth.guardian.invitation_accepted'),
        ),
      )
    expect(audit).toHaveLength(1)
    expect(JSON.stringify(audit)).not.toContain(fixture.token)
  })

  test('reemissão invalida segredo anterior atomicamente e não o restaura em replay', async () => {
    const fixture = await invitationFixture()
    const replacementCommand = {
      ...fixture.command,
      requestId: randomUUID(),
      replaces: { invitationId: fixture.issued.invitationId, expectedVersion: 1 },
    }
    const replacement = await fixture.service.issue(
      actor(fixture.principalId),
      replacementCommand,
      true,
    )
    if (!replacement.delivery) throw new Error('Reemissão deve entregar o segredo novo.')
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      (await fixture.service.issue(actor(fixture.principalId), fixture.command, true)).delivery,
    ).toBeNull()
    expect(
      await rejectionOf(() =>
        fixture.service.issue(
          actor(fixture.principalId),
          { ...replacementCommand, requestId: randomUUID() },
          true,
        ),
      ),
    ).toBeInstanceOf(GuardianVersionConflictError)
    const accepted = await fixture.service.accept(
      actor(fixture.recipientId),
      replacement.delivery.token,
      randomUUID(),
      true,
    )
    expect(accepted.profileId).toBe(fixture.profileId)
  })

  test('convite expira na borda exata e exige autoridade atual do emitente', async () => {
    const expired = await invitationFixture()
    expect(
      await rejectionOf(() =>
        invitationService(new Date(now.getTime() + 7 * 86_400_000)).accept(
          actor(expired.recipientId),
          expired.token,
          randomUUID(),
          true,
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const revoked = await invitationFixture()
    await current()
      .db.update(profileGuardians)
      .set({ state: 'revoked', endsAt: now, authorizationVersion: 2 })
      .where(
        and(
          eq(profileGuardians.profileId, revoked.profileId),
          eq(profileGuardians.userId, revoked.principalId),
        ),
      )
    expect(
      await rejectionOf(() =>
        revoked.service.accept(actor(revoked.recipientId), revoked.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('replay de aceite não ressuscita acompanhante removido nem autoriza reinvitar a si', async () => {
    const fixture = await invitationFixture()
    await fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true)
    await repository.revokeCompanion({
      actorUserId: fixture.principalId,
      profileId: fixture.profileId,
      guardianUserId: fixture.recipientId,
      expectedVersion: 1,
      requestId: randomUUID(),
      now,
    })
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        fixture.service.issue(
          actor(fixture.recipientId),
          { ...fixture.command, requestId: randomUUID() },
          true,
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('falha ao auditar aceite não consome convite nem cria autoridade ou guardião', async () => {
    const fixture = await invitationFixture()
    const tag = `reject_invite_audit_${randomUUID().replaceAll('-', '')}`
    await current().sql.unsafe(
      `create function auth.${tag}() returns trigger language plpgsql as $$ begin if NEW.action = 'auth.guardian.invitation_accepted' then raise exception 'synthetic invitation audit failure'; end if; return NEW; end $$`,
    )
    await current().sql.unsafe(
      `create trigger ${tag} before insert on auth.audit_logs for each row execute function auth.${tag}()`,
    )
    try {
      expect(
        await databaseError(() =>
          fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
        ),
      ).toBe('P0001')
    } finally {
      await current().sql.unsafe(`drop trigger ${tag} on auth.audit_logs`)
      await current().sql.unsafe(`drop function auth.${tag}()`)
    }
    const [invitation] = await current()
      .db.select()
      .from(guardianInvitations)
      .where(eq(guardianInvitations.id, fixture.issued.invitationId))
    expect(invitation?.state).toBe('pending')
    expect(
      await repository.authorizeGuardian(
        fixture.recipientId,
        fixture.profileId,
        'read_progress',
        now,
        true,
      ),
    ).toBeNull()
    expect(
      await current()
        .db.select()
        .from(guardianAuthorities)
        .where(eq(guardianAuthorities.id, fixture.issued.invitationId)),
    ).toHaveLength(0)
    expect(
      (await fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true))
        .profileId,
    ).toBe(fixture.profileId)
  })

  test('retirada invalida convites anteriores e só emissão nova pode restabelecer', async () => {
    const fixture = await invitationFixture()
    const pending = await fixture.service.issue(
      actor(fixture.principalId),
      { ...fixture.command, requestId: randomUUID() },
      true,
    )
    if (!pending.delivery) throw new Error('Segredo do segundo convite ausente.')
    const previousToken = pending.delivery.token
    await fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true)
    await repository.revokeCompanion({
      actorUserId: fixture.principalId,
      profileId: fixture.profileId,
      guardianUserId: fixture.recipientId,
      expectedVersion: 1,
      requestId: randomUUID(),
      now,
    })
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), previousToken, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const fresh = await fixture.service.issue(
      actor(fixture.principalId),
      { ...fixture.command, requestId: randomUUID() },
      true,
    )
    if (!fresh.delivery) throw new Error('Novo convite deve entregar segredo.')
    const restored = await fixture.service.accept(
      actor(fixture.recipientId),
      fresh.delivery.token,
      randomUUID(),
      true,
    )
    expect(restored.authorizationVersion).toBe(3)
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), previousToken, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('email de destinatário cadastrado não transfere convite para outra conta', async () => {
    const fixture = await invitationFixture()
    const [recipient] = await current()
      .db.select({ email: users.email })
      .from(users)
      .where(eq(users.id, fixture.recipientId))
    if (!recipient) throw new Error('Destinatário ausente.')
    await current()
      .db.update(users)
      .set({ email: `changed-${randomUUID()}@example.invalid` })
      .where(eq(users.id, fixture.recipientId))
    const impostor = await newUser()
    await current().db.update(users).set({ email: recipient.email }).where(eq(users.id, impostor))
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(impostor), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await repository.authorizeGuardian(impostor, fixture.profileId, 'read_progress', now, true),
    ).toBeNull()
  })

  test('principal pode retirar convite pendente com versão; retry não duplica auditoria', async () => {
    const fixture = await invitationFixture()
    const command = {
      invitationId: fixture.issued.invitationId,
      expectedVersion: 1,
      requestId: randomUUID(),
    }
    const stranger = await newUser()
    expect(
      await rejectionOf(() => fixture.service.withdraw(actor(stranger), command, true)),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejectionOf(() =>
        fixture.service.withdraw(
          actor(fixture.principalId),
          { ...command, expectedVersion: 2 },
          true,
        ),
      ),
    ).toBeInstanceOf(GuardianVersionConflictError)
    expect(await fixture.service.withdraw(actor(fixture.principalId), command, true)).toEqual({
      version: 2,
    })
    expect(await fixture.service.withdraw(actor(fixture.principalId), command, true)).toEqual({
      version: 2,
    })
    expect(
      await rejectionOf(() =>
        fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      ),
    ).toBeInstanceOf(ForbiddenError)
    const audit = await current()
      .db.select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.targetId, command.invitationId),
          eq(auditLogs.action, 'auth.guardian.invitation_withdrawn'),
        ),
      )
    expect(audit).toHaveLength(1)
  })

  test('retirada e aceite concorrentes têm uma única transição vencedora', async () => {
    const fixture = await invitationFixture()
    const [accepted, withdrawn] = await Promise.allSettled([
      fixture.service.accept(actor(fixture.recipientId), fixture.token, randomUUID(), true),
      fixture.service.withdraw(
        actor(fixture.principalId),
        { invitationId: fixture.issued.invitationId, expectedVersion: 1, requestId: randomUUID() },
        true,
      ),
    ])
    expect([accepted, withdrawn].filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const currentGuardian = await repository.authorizeGuardian(
      fixture.recipientId,
      fixture.profileId,
      'read_progress',
      now,
      true,
    )
    expect(currentGuardian !== null).toBe(accepted.status === 'fulfilled')
  })

  test('criação repetida usa a mesma família e não cria guarda por consequência financeira', async () => {
    const userId = await newUser()
    const familyId = randomUUID()
    const first = await repository.createForPrincipal(userId, familyId, now)
    const second = await repository.createForPrincipal(userId, familyId, now)
    expect(second).toEqual(first)
    expect(
      (await repository.listForUser(userId, now, { limit: 25, after: null })).families.length,
    ).toBe(1)
    expect((await repository.authorizeMember(familyId, userId, 'manage_billing', now))?.id).toBe(
      familyId,
    )
    const stranger = await newUser()
    const profileId = await legacyProfile(stranger)
    expect(
      await repository.authorizeGuardian(userId, profileId, 'read_progress', now, true),
    ).toBeNull()
    expect(await repository.createForPrincipal(stranger, familyId, now)).toBeNull()
  })

  test('duas contas disputam o mesmo ID sem erro SQL ou autoridade compartilhada', async () => {
    const a = await newUser()
    const b = await newUser()
    const familyId = randomUUID()
    const results = await Promise.all([
      repository.createForPrincipal(a, familyId, now),
      repository.createForPrincipal(b, familyId, now),
    ])
    expect(results.filter((result) => result !== null).length).toBe(1)
    const members = await current()
      .db.select()
      .from(familyMembers)
      .where(eq(familyMembers.familyId, familyId))
    expect(members.length).toBe(1)
  })

  test('HTTP resolve principal na sessão atual e não aceita outro ator no corpo', async () => {
    const userId = await newUser()
    const stranger = await newUser()
    const { headers } = await parentSession(userId)
    const requestId = randomUUID()
    const app = httpApp()
    const response = await app.handle(
      new Request('http://family.test/auth/families', {
        method: 'POST',
        headers,
        body: JSON.stringify({ requestId, principalUserId: stranger, actorId: stranger }),
      }),
    )
    expect(response.status).toBe(201)
    const result = z.object({ family: FamilyAccountSchema }).parse(await response.json())
    expect(result.family.principalUserId).toBe(userId)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(
      await repository.authorizeMember(result.family.id, stranger, 'manage_billing', now),
    ).toBeNull()
    const page = await app.handle(
      new Request('http://family.test/auth/families?limit=1', { headers }),
    )
    expect(page.status).toBe(200)
    expect(await page.json()).toMatchObject({ families: [{ id: requestId }], nextCursor: null })
    const malformed = await app.handle(
      new Request('http://family.test/auth/families?limit=1.5', { headers }),
    )
    expect(malformed.status).toBe(400)
  })

  test('HTTP recusa sessão revogada, SID de outra conta e ausência de prova da borda', async () => {
    const userId = await newUser()
    const stranger = await newUser()
    const { headers, sessionId } = await parentSession(userId)
    const app = httpApp()
    const read = (patch: Record<string, string>) =>
      app.handle(
        new Request('http://family.test/auth/families', { headers: { ...headers, ...patch } }),
      )
    expect((await read({ 'x-internal-token': 'incorreto' })).status).toBe(401)
    expect((await read({ 'x-auth-user-id': stranger })).status).toBe(401)
    expect((await read({ [KIDS_IDENTITY_HEADERS.sessionId]: '' })).status).toBe(401)
    expect((await read({ 'x-auth-impersonator-id': stranger })).status).toBe(403)
    await current()
      .db.update(refreshTokenFamilies)
      .set({ revokedAt: now })
      .where(eq(refreshTokenFamilies.id, sessionId))
    expect((await read({})).status).toBe(401)
  })

  test('HTTP não transforma hora de login forjada em autorização recente', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const { headers } = await parentSession(principalId, Math.floor(now.getTime() / 1000) - 901)
    headers[KIDS_IDENTITY_HEADERS.authTime] = String(Math.floor(now.getTime() / 1000))
    const response = await httpApp().handle(
      new Request(`http://family.test/auth/profiles/${profileId}/guardians/${other.userId}`, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({ expectedVersion: 1, requestId: randomUUID() }),
      }),
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ error: { code: 'PARENT_REAUTH_REQUIRED' } })
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })

  test('HTTP apresenta conflito de versão e remove o acompanhante pela sessão verificada', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const { headers } = await parentSession(principalId)
    const app = httpApp()
    const revoke = (expectedVersion: number) =>
      app.handle(
        new Request(`http://family.test/auth/profiles/${profileId}/guardians/${other.userId}`, {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ expectedVersion, requestId: randomUUID() }),
        }),
      )
    const conflict = await revoke(2)
    expect(conflict.status).toBe(409)
    expect(await conflict.json()).toMatchObject({ error: { code: 'GUARDIAN_VERSION_CONFLICT' } })
    expect((await revoke(1)).status).toBe(200)
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).toBeNull()
  })

  test('mais de cem famílias têm paginação explícita, sem sumiço ou vazamento', async () => {
    const userId = await newUser()
    const ids = Array.from({ length: 101 }, () => randomUUID())
    await current()
      .db.insert(familyAccounts)
      .values(
        ids.map((id): typeof familyAccounts.$inferInsert => ({
          id,
          principalUserId: userId,
          state: 'active',
          createdAt: now,
          updatedAt: now,
        })),
      )
    await current()
      .db.insert(familyMembers)
      .values(
        ids.map((familyId): typeof familyMembers.$inferInsert => ({
          familyId,
          userId,
          permissions: ['manage_family'],
          startsAt: now,
        })),
      )
    const service = new GuardianService(repository, () => now)
    const first = await service.listFamilies(actor(userId), { limit: 100, after: null })
    expect(first.families.length).toBe(100)
    expect(first.nextCursor).not.toBeNull()
    const second = await service.listFamilies(actor(userId), {
      limit: 100,
      after: first.nextCursor,
    })
    expect(second.families.length).toBe(1)
    expect(second.nextCursor).toBeNull()
    expect(new Set([...first.families, ...second.families].map((family) => family.id)).size).toBe(
      101,
    )
    const stranger = await newUser()
    expect(
      (await service.listFamilies(actor(stranger), { limit: 100, after: first.nextCursor }))
        .families.length,
    ).toBe(0)
  })

  test('backfill preserva profileId inclusive quando coincide com a conta, sem inventar aceite', async () => {
    const userId = await newUser()
    const profileId = await legacyProfile(userId, userId)
    const first = await repository.preserveLegacyOwner(userId, profileId, now)
    const second = await repository.preserveLegacyOwner(userId, profileId, now)
    expect(second?.id).toBe(first?.id)
    expect(first?.id === userId).toBe(false)
    const guardian = await repository.authorizeGuardian(
      userId,
      profileId,
      'read_progress',
      now,
      true,
    )
    expect(guardian?.profileId).toBe(profileId)
    expect(guardian?.activationBasis).toBe('preserved_legacy_owner')
    expect(guardian?.acceptedAt).toBeNull()
    const decisions = await current()
      .db.select()
      .from(profileConsentDecisions)
      .where(eq(profileConsentDecisions.profileId, profileId))
    expect(decisions.length).toBe(0)
    const proofs = await current()
      .db.select()
      .from(guardianAuthorities)
      .where(eq(guardianAuthorities.profileId, profileId))
    expect(proofs.length).toBe(1)
  })

  test('financiador não herda acompanhamento e acompanhante não herda financeiro', async () => {
    const { profileId, family } = await household()
    const payer = await newUser()
    await current()
      .db.insert(familyMembers)
      .values({
        familyId: family.id,
        userId: payer,
        permissions: ['manage_billing'],
        startsAt: now,
      })
    expect(await repository.authorizeMember(family.id, payer, 'manage_billing', now)).not.toBeNull()
    expect(await repository.authorizeMember(family.id, payer, 'manage_family', now)).toBeNull()
    expect(
      await repository.authorizeGuardian(payer, profileId, 'read_progress', now, true),
    ).toBeNull()
    const other = await companion(profileId)
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'manage_consents', now, true),
    ).toBeNull()
    expect(
      await repository.authorizeMember(family.id, other.userId, 'manage_billing', now),
    ).toBeNull()
  })

  test('revogação invalida a leitura atual mesmo com ator da sessão antigo', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const oldActor = actor(other.userId)
    expect(
      (await repository.authorizeGuardian(oldActor.actorId, profileId, 'read_progress', now, true))
        ?.authorizationVersion,
    ).toBe(1)
    const service = new GuardianService(repository, () => now)
    expect(
      await service.revokeCompanion(
        actor(principalId),
        { profileId, guardianUserId: other.userId, expectedVersion: 1, requestId: randomUUID() },
        true,
      ),
    ).toEqual({ authorizationVersion: 2 })
    expect(
      await repository.authorizeGuardian(oldActor.actorId, profileId, 'read_progress', now, true),
    ).toBeNull()
  })

  test('versão antiga não altera vínculo e acompanhante não remove principal', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId, ['read_progress', 'manage_consents'])
    expect(
      (
        await repository.revokeCompanion({
          actorUserId: principalId,
          profileId,
          guardianUserId: other.userId,
          expectedVersion: 2,
          requestId: randomUUID(),
          now,
        })
      ).outcome,
    ).toBe('version_conflict')
    expect(
      (
        await repository.revokeCompanion({
          actorUserId: other.userId,
          profileId,
          guardianUserId: principalId,
          expectedVersion: 1,
          requestId: randomUUID(),
          now,
        })
      ).outcome,
    ).toBe('not_found')
    expect(
      (
        await repository.revokeCompanion({
          actorUserId: principalId,
          profileId,
          guardianUserId: principalId,
          expectedVersion: 1,
          requestId: randomUUID(),
          now,
        })
      ).outcome,
    ).toBe('principal_requires_transfer')
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })

  test('duas revogações concorrentes produzem uma mudança e uma auditoria', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const command = {
      actorUserId: principalId,
      profileId,
      guardianUserId: other.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
      now,
    }
    const results = await Promise.all([
      repository.revokeCompanion(command),
      repository.revokeCompanion(command),
    ])
    expect(results.every((result) => result.outcome === 'revoked')).toBe(true)
    const rows = await current()
      .db.select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.targetId, `${profileId}:${other.userId}`),
          eq(auditLogs.action, 'auth.guardian.revoked'),
        ),
      )
    expect(rows.length).toBe(1)
  })

  test('falha na auditoria desfaz a revogação na mesma transação', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const tag = `guardian_audit_${randomUUID().replaceAll('-', '')}`
    await current().sql.unsafe(
      `create function auth.${tag}() returns trigger language plpgsql as $$ begin if NEW.action='auth.guardian.revoked' then raise exception 'owned guardian audit failure'; end if; return NEW; end $$`,
    )
    await current().sql.unsafe(
      `create trigger ${tag} before insert on auth.audit_logs for each row execute function auth.${tag}()`,
    )
    try {
      expect(
        await databaseError(() =>
          repository.revokeCompanion({
            actorUserId: principalId,
            profileId,
            guardianUserId: other.userId,
            expectedVersion: 1,
            requestId: randomUUID(),
            now,
          }),
        ),
      ).toBe('P0001')
    } finally {
      await current().sql.unsafe(`drop trigger ${tag} on auth.audit_logs`)
      await current().sql.unsafe(`drop function auth.${tag}()`)
    }
    expect(
      (await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true))
        ?.authorizationVersion,
    ).toBe(1)
  })

  test('chave composta impede reutilizar prova de outra criança', async () => {
    const left = await household()
    const right = await household()
    const other = await companion(left.profileId)
    expect(
      await databaseError(() =>
        current()
          .db.insert(profileGuardians)
          .values({
            profileId: right.profileId,
            userId: other.userId,
            role: 'companion',
            state: 'active',
            permissions: ['read_progress'],
            authorityDecisionRef: other.authorityId,
            activationBasis: 'accepted_invitation',
            acceptedAt: now,
            startsAt: now,
          }),
      ),
    ).toBe('23503')
  })

  test('CHECK de custódia não deixa NULL contornar a combinação exclusiva', async () => {
    const { principalId, family } = await household()
    const profileId = await legacyProfile(principalId)
    expect(
      await databaseError(() =>
        current()
          .db.update(profiles)
          .set({ familyId: family.id })
          .where(eq(profiles.id, profileId)),
      ),
    ).toBe('23514')
    expect(
      await databaseError(() =>
        current()
          .db.update(profiles)
          .set({
            custodyKind: 'family_account',
            familyId: family.id,
            custodyInstitutionId: randomUUID(),
          })
          .where(eq(profiles.id, profileId)),
      ),
    ).toBe('23514')
    await current()
      .db.update(profiles)
      .set({ custodyKind: 'family_account', familyId: family.id })
      .where(eq(profiles.id, profileId))
    expect(
      await databaseError(() =>
        current().db.execute(
          sql`update auth.profiles set custody_kind='inexistente' where id=${profileId}`,
        ),
      ),
    ).toBe('23514')
  })

  test('conta suspensa e prova expirada são recusadas na borda exata', async () => {
    const { profileId } = await household()
    const other = await companion(profileId)
    await current()
      .db.update(guardianAuthorities)
      .set({ expiresAt: new Date(now.getTime() + 1) })
      .where(eq(guardianAuthorities.id, other.authorityId))
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
    expect(
      await repository.authorizeGuardian(
        other.userId,
        profileId,
        'read_progress',
        new Date(now.getTime() + 1),
        true,
      ),
    ).toBeNull()
    await current().db.update(users).set({ status: 'suspended' }).where(eq(users.id, other.userId))
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).toBeNull()
  })

  test('serviço recusa suporte e aprendiz antes de uma alteração', async () => {
    const { principalId, profileId } = await household()
    const other = await companion(profileId)
    const service = new GuardianService(repository, () => now)
    const command = {
      profileId,
      guardianUserId: other.userId,
      expectedVersion: 1,
      requestId: randomUUID(),
    }
    await expect(
      service.revokeCompanion(
        { ...actor(principalId), supportCaseId: randomUUID() },
        command,
        true,
      ),
    ).rejects.toThrow()
    await expect(
      service.revokeCompanion(
        { ...actor(principalId), kind: 'learner', effectiveProfileId: profileId },
        command,
        true,
      ),
    ).rejects.toThrow()
    await expect(service.revokeCompanion(actor(principalId), command, false)).rejects.toThrow()
    expect(
      await repository.authorizeGuardian(other.userId, profileId, 'read_progress', now, true),
    ).not.toBeNull()
  })
})
