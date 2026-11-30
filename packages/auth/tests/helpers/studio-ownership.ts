import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { createLogger } from '@sistemazero/core/logging'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { Elysia } from 'elysia'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { ProfileAggregate } from '../../src/domain/profile/profile.aggregate'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleProfileRepository } from '../../src/infrastructure/persistence/drizzle/profile.repository'
import { profiles } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { profileOwnershipRoutes } from '../../src/interfaces/http/routes/profile-ownership.routes'

/** Auth's actual ownership route and SQL repositories. No token/profile authorization is mocked. */
export async function createStudioOwnershipRig() {
  const env = assertDisposableEnvironment(process.env),
    connection = createDbConnection(env.databaseUrl, { max: 4 })
  const folder = resolve(import.meta.dir, '../../src/infrastructure/persistence/drizzle/migrations')
  const journal = await Bun.file(resolve(folder, 'meta/_journal.json')).json()
  // This endpoint needs the reviewed 0028 schema only. Never apply the staging-only 0030 cutover.
  if (journal.entries[28]?.tag !== '0028_institution_links')
    throw new Error('Revisar o baseline Auth da prova de propriedade.')
  const history = readMigrationFiles({ migrationsFolder: folder }).slice(0, 29)
  let stopServer: (() => Promise<void>) | undefined
  try {
    for (const [position, file] of history.entries())
      await connection.sql.begin(async (tx) => {
        await tx`set local lock_timeout='1500ms'`
        await tx`set local statement_timeout='5000ms'`
        await tx`select pg_advisory_xact_lock(hashtextextended('mp.test.auth-ownership-history.v1',0))`
        await tx`create schema if not exists drizzle`
        await tx`create table if not exists drizzle.auth_migrations(id serial primary key,hash text not null,created_at bigint not null)`
        const applied = await tx<
          { hash: string; created_at: string }[]
        >`select hash,created_at from drizzle.auth_migrations order by id`
        for (let i = 0; i < applied.length; i++)
          if (
            applied[i]!.hash !== history[i]?.hash ||
            Number(applied[i]!.created_at) !== history[i]?.folderMillis
          )
            throw new Error('O baseline Auth descartável divergiu.')
        if (position < applied.length) return
        if (position !== applied.length) throw new Error('Lacuna no baseline Auth descartável.')
        for (const statement of file.sql) if (statement.trim()) await tx.unsafe(statement)
        await tx`insert into drizzle.auth_migrations(hash,created_at) values (${file.hash},${file.folderMillis})`
      })
  } catch (error) {
    await connection.close()
    throw error
  }
  const users = new DrizzleUserRepository(connection.db),
    profileRepository = new DrizzleProfileRepository(connection.db)
  return {
    ...connection,
    async seedIdentity(accountId = randomUUID(), profileId = randomUUID()) {
      const account = UserAggregate.register({
        id: accountId,
        email: Email.create(`${accountId}@mp-fixture.invalid`),
        passwordHash: 'synthetic-not-a-login-credential',
        firstName: 'Responsável sintético',
        lastName: 'Teste',
      })
      await users.create(account)
      const created = ProfileAggregate.create({
        id: profileId,
        accountUserId: account.id,
        name: 'Participante sintético',
        publicNickname: 'Colega',
        birthDate: '2018-01-01',
      })
      // A ready identity can outlive every entitlement. This fixture grants no paid course or hosting.
      const profile = ProfileAggregate.restore({ ...created.toSnapshot(), admissionState: 'ready' })
      await connection.db.insert(profiles).values(profile.toSnapshot())
      return { accountId: account.id, profileId: profile.id }
    },
    async listen() {
      if (stopServer) throw new Error('O nó de identidade já está rodando.')
      const token = randomUUID() + randomUUID(),
        logger = createLogger({ level: 'error' })
      const app = new Elysia({ prefix: '/auth/internal' })
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const failure = buildErrorResponse({ code, error, logger })
          set.status = failure.status
          return failure.body
        })
        .use(profileOwnershipRoutes({ users, profiles: profileRepository, internalToken: token }))
      app.listen({ port: 0, hostname: '127.0.0.1' })
      if (!app.server) throw new Error('O nó Auth não iniciou.')
      stopServer = async () => {
        await app.stop()
      }
      return { url: `http://127.0.0.1:${app.server.port}`, token }
    },
    async dispose() {
      try {
        if (stopServer) await stopServer()
      } finally {
        await connection.close()
      }
    },
  }
}
