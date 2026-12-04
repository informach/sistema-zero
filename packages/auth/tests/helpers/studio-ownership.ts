import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { migrateAuthDatabase } from '../../scripts/migrate'
import { ReadLearningEventDeliveryLifecycleService } from '../../src/application/internal/read-learning-event-delivery-lifecycle.service'
import { ProfileAggregate } from '../../src/domain/profile/profile.aggregate'
import { UserAggregate } from '../../src/domain/user/user.aggregate'
import { Email } from '../../src/domain/value-objects/email'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearningEventDeliveryLifecycleRepository } from '../../src/infrastructure/persistence/drizzle/learning-event-delivery-lifecycle.repository'
import { DrizzleProfileRepository } from '../../src/infrastructure/persistence/drizzle/profile.repository'
import { profiles } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle/user.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { learningEventDeliveryLifecycleRoutes } from '../../src/interfaces/http/routes/learning-event-delivery-lifecycle.routes'
import { profileOwnershipRoutes } from '../../src/interfaces/http/routes/profile-ownership.routes'

/** Auth's actual ownership route and SQL repositories. No token/profile authorization is mocked. */
export async function createStudioOwnershipRig() {
  const env = assertDisposableEnvironment(process.env),
    connection = createDbConnection(env.databaseUrl, { max: 4 })
  let stopServer: (() => Promise<void>) | undefined
  try {
    // The real repositories now read the Família removal/session guards too.
    // Qualify against the same complete migration owner as deployment, on the
    // already verified disposable database; never a hand-maintained schema slice.
    await migrateAuthDatabase(env.databaseUrl)
  } catch (error) {
    await connection.close()
    throw error
  }
  const users = new DrizzleUserRepository(connection.db),
    profileRepository = new DrizzleProfileRepository(connection.db)
  return {
    ...connection,
    async seedIdentity(accountId: string = randomUUID(), profileId: string = randomUUID()) {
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
      const app = new Elysia()
        .onError({ as: 'global' }, ({ code, error, set }) => {
          const failure = buildErrorResponse({ code, error, logger })
          set.status = failure.status
          return failure.body
        })
        .use(
          new Elysia({ prefix: '/auth/internal' }).use(
            profileOwnershipRoutes({ users, profiles: profileRepository, internalToken: token }),
          ),
        )
        .use(
          learningEventDeliveryLifecycleRoutes({
            service: new ReadLearningEventDeliveryLifecycleService(
              new DrizzleLearningEventDeliveryLifecycleRepository(connection.db, () => new Date()),
            ),
            internalToken: token,
          }),
        )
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
