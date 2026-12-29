import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { createLogger } from '@sistemazero/core/logging'
import { ProfileAffiliationsSnapshotSchema } from '@sistemazero/core/support-routing'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { ReadProfileAffiliationsService } from '../../src/application/internal/read-profile-affiliations.service'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleProfileAffiliationsRepository } from '../../src/infrastructure/persistence/drizzle/profile-affiliations.repository'
import {
  institutionLinks,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { profileAffiliationsRoutes } from '../../src/interfaces/http/routes/profile-affiliations.routes'

const configured = process.env.FAMILY_IDENTITY_TEST_DATABASE_URL
if (process.env.FAMILY_IDENTITY_TEST_REQUIRED === '1' && !configured)
  throw new Error('URL de teste obrigatória.')
describe.skipIf(!configured)('Auth: vínculos atuais completos para ajuda do perfil', () => {
  const name = `help_affiliations_${randomUUID().replaceAll('-', '')}`
  let connection: DbConnection,
    admin: ReturnType<typeof postgres> | undefined,
    created = false
  const at = Date.parse('2026-12-02T12:00:00.000Z')
  let now = at
  const clock = () => new Date(now)
  beforeAll(async () => {
    const url = new URL(configured!)
    if (
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      !/^help_affiliations_[a-f0-9]{32}$/.test(name)
    )
      throw new Error('Dedicated loopback GUID database required')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice() {} })
    await admin.unsafe(`create database "${name}"`)
    created = true
    url.pathname = `/${name}`
    connection = createDbConnection(url.toString(), { max: 4 })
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
        if (created) await admin.unsafe(`drop database "${name}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
  })
  async function profile() {
    const owner = randomUUID(),
      id = randomUUID(),
      date = new Date(at - 86_400_000)
    await connection.db.insert(users).values({
      id: owner,
      email: `${owner}@example.invalid`,
      passwordHash: 'fixture-not-a-password',
      firstName: 'Pessoa',
      lastName: 'QA',
      status: 'active',
      createdAt: date,
      updatedAt: date,
    })
    await connection.db.insert(profiles).values({
      id,
      accountUserId: owner,
      name: 'Criança QA',
      status: 'active',
      admissionState: 'ready',
      createdAt: date,
      updatedAt: date,
    })
    return { owner, id }
  }
  const request = (profileId: string) => ({
    purpose: 'profile_help_affiliations' as const,
    profileId,
  })
  const repo = () => new DrizzleProfileAffiliationsRepository(connection.db, clock)
  async function link(
    profileId: string,
    overrides: Partial<typeof institutionLinks.$inferInsert> = {},
  ) {
    const id = randomUUID(),
      institutionId = randomUUID()
    await connection.db.insert(institutionLinks).values({
      id,
      subjectId: profileId,
      subjectKind: 'profile',
      institutionId,
      institutionKind: 'escola',
      role: 'aluno',
      status: 'active',
      startsAt: new Date(at - 1_000),
      endsAt: null,
      createdAt: new Date(at),
      updatedAt: new Date(at),
      ...overrides,
    })
    return institutionId
  }
  test('consulta vazia é factual; novos vínculos e o 11º vínculo aparecem sem renovar login', async () => {
    now = at
    const child = await profile()
    expect((await repo().read(request(child.id))).activeInstitutionIds).toEqual([])
    const ids: string[] = []
    for (let index = 0; index < 12; index++) ids.push(await link(child.id))
    await link(child.id, { status: 'pending' })
    await link(child.id, { status: 'ended', endsAt: new Date(at) })
    await link(child.id, { endsAt: new Date(at) })
    await link(child.id, { startsAt: new Date(at + 60_000) })
    // Mesmo UUID com namespace de conta não vira vínculo de aluno.
    await link(child.id, { subjectKind: 'account', role: 'professor' })
    const source = ProfileAffiliationsSnapshotSchema.parse(await repo().read(request(child.id)))
    expect(source.activeInstitutionIds).toEqual(ids.sort())
    expect(source.request).toEqual(request(child.id))
    expect(Date.parse(source.validUntil) - Date.parse(source.checkedAt)).toBe(2_000)
    await connection.db.delete(users).where(eq(users.id, child.owner))
    expect((await repo().read(request(child.id))).activeInstitutionIds).toEqual(ids)
    await connection.db
      .update(profiles)
      .set({ status: 'archived' })
      .where(eq(profiles.id, child.id))
    expect(
      await repo()
        .read(request(child.id))
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(Error)
  })
  test('o fim e o início de um vínculo limitam a validade da lista, sem estender 2s', async () => {
    now = at
    const child = await profile()
    const first = await link(child.id, { endsAt: new Date(at + 800) })
    await link(child.id, { startsAt: new Date(at + 300) })
    const source = await repo().read(request(child.id))
    expect(source.activeInstitutionIds).toEqual([first])
    expect(source.validUntil).toBe(new Date(at + 300).toISOString())
  })
  test('não devolve lista truncada nem transforma perfil pendente em sem vínculo', async () => {
    now = at
    const child = await profile()
    for (let index = 0; index < 101; index++) await link(child.id)
    expect(
      await repo()
        .read(request(child.id))
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(Error)
    const pending = await profile()
    await connection.db
      .update(profiles)
      .set({ admissionState: 'pending' })
      .where(eq(profiles.id, pending.id))
    expect(
      await repo()
        .read(request(pending.id))
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(Error)
  })
  test('somente S2S sem Bearer ou cabeçalho de identidade recebe o snapshot sem cache', async () => {
    now = at
    const child = await profile(),
      token = 'private-affiliations-fixture-token-1234',
      logger = createLogger({ level: 'error' })
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger })
        set.status = response.status
        return response.body
      })
      .use(
        profileAffiliationsRoutes({
          service: new ReadProfileAffiliationsService(repo()),
          internalToken: token,
        }),
      )
    const send = (extra: Record<string, string> = {}, body: unknown = request(child.id)) =>
      app.handle(
        new Request('http://local/auth/internal/profile-help-affiliations', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': token, ...extra },
          body: JSON.stringify(body),
        }),
      )
    const response = await send()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(
      ProfileAffiliationsSnapshotSchema.parse(await response.json()).activeInstitutionIds,
    ).toEqual([])
    for (const headers of [
      { 'x-internal-token': '' },
      { authorization: 'Bearer invalid' },
      { 'x-auth-user-id': child.owner },
    ] as Record<string, string>[])
      expect((await send(headers)).status).toBe(401)
    expect(
      (await send({}, { ...request(child.id), purpose: 'conversation_delivery' })).status,
    ).toBe(400)
  })
  test('recusa recuo observado do relógio dentro da janela original', async () => {
    now = at
    const child = await profile(),
      readings = [at, at + 100, at + 50, at + 60]
    const actual = new DrizzleProfileAffiliationsRepository(
      connection.db,
      () => new Date(readings.shift() ?? at + 60),
    )
    expect(
      await actual.read(request(child.id)).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(Error)
  })
  test('timeout SQL real da fonte responde 503 e não erro interno', async () => {
    now = at
    const child = await profile(),
      token = 'timeout-profile-affiliations-fixture',
      logger = createLogger({ level: 'error' })
    const app = new Elysia()
      .onError(({ code, error, set }) => {
        const response = buildErrorResponse({ code, error, logger })
        set.status = response.status
        return response.body
      })
      .use(
        profileAffiliationsRoutes({
          service: new ReadProfileAffiliationsService(
            new DrizzleProfileAffiliationsRepository(connection.db, () => new Date()),
          ),
          internalToken: token,
        }),
      )
    let entered!: () => void, release!: () => void
    const held = new Promise<void>((resolve) => {
        entered = resolve
      }),
      gate = new Promise<void>((resolve) => {
        release = resolve
      })
    const blocker = connection.db.transaction(async (tx) => {
      await tx.execute(sql`lock table auth.institution_links in access exclusive mode`)
      entered()
      await gate
    })
    await held
    try {
      const response = await app.handle(
        new Request('http://local/auth/internal/profile-help-affiliations', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': token },
          body: JSON.stringify(request(child.id)),
        }),
      )
      const body = await response.text()
      expect({ status: response.status, body }).toMatchObject({ status: 503 })
      expect(body).not.toContain('institution_links')
    } finally {
      release()
      await blocker
    }
  })
  test('uma leitura bloqueada não renova a janela ao conseguir o lock', async () => {
    now = at
    const child = await profile()
    let entered!: () => void, release!: () => void
    const held = new Promise<void>((resolve) => {
        entered = resolve
      }),
      gate = new Promise<void>((resolve) => {
        release = resolve
      })
    const blocker = connection.db.transaction(async (tx) => {
      await tx.execute(sql`lock table auth.institution_links in access exclusive mode`)
      entered()
      await gate
    })
    await held
    const result = repo()
      .read(request(child.id))
      .then(
        () => null,
        (error: unknown) => error,
      )
    try {
      const deadline = Date.now() + 1_500
      let waiting = false
      while (Date.now() < deadline) {
        const rows = await connection.db.execute(
          sql`select 1 from pg_stat_activity where datname=current_database() and cardinality(pg_blocking_pids(pid))>0 limit 1`,
        )
        if (rows.length) {
          waiting = true
          break
        }
        await Bun.sleep(5)
      }
      expect(waiting).toBe(true)
      now = at + 2_000
    } finally {
      release()
      await blocker
    }
    expect(await result).toBeInstanceOf(Error)
    now = Number.NaN
    expect(
      await repo()
        .read(request(child.id))
        .then(
          () => null,
          (error: unknown) => error,
        ),
    ).toBeInstanceOf(Error)
  })
})
