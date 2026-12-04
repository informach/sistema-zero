import { createHash, randomUUID } from 'node:crypto'
import { createServer } from 'node:net'
import { resolve } from 'node:path'
import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { LearningShowcaseSourceSchema } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { createApplication } from '../../src/composition-root'
import type { LearningPublicationAuthority } from '../../src/domain/showcase/learning-publication-authority'
import { loadEnv } from '../../src/infrastructure/config/env'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { channels, spaces } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudioPublicationProofRepository } from '../../src/infrastructure/persistence/drizzle/studio-publication-proof.repository'
import { DrizzleThreadRepository } from '../../src/infrastructure/persistence/drizzle/thread.repository'

async function freePort(): Promise<number> {
  const server = createServer()
  return new Promise((resolvePort, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        server.close()
        reject(new Error('Porta inválida.'))
        return
      }
      server.close((error) => (error ? reject(error) : resolvePort(address.port)))
    })
  })
}

/** SQL fixtures plus a real Hub HTTP node. Does not mint Auth identities or hosting rights. */
export async function createHubProvenanceRig() {
  const env = assertDisposableEnvironment(process.env),
    connection = createDbConnection(env.databaseUrl, { max: 4 })
  let app: Awaited<ReturnType<typeof createApplication>> | undefined
  try {
    await migrate(connection.db, {
      migrationsFolder: resolve(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
    })
  } catch (error) {
    await connection.close()
    throw error
  }
  const repository = new DrizzleThreadRepository(connection.db),
    proofs = new DrizzleStudioPublicationProofRepository(connection.db)
  return {
    ...connection,
    proofs,
    async publishFixture(
      options: {
        identityKind?: 'profile' | 'account' | null
        audience?: 'kids' | 'adult'
        native?: boolean
        profileCreatedAt?: string
        actingAccountId?: string
        authorId?: string
        accountId?: string
      } = {},
    ) {
      const audience = options.audience ?? 'kids',
        now = new Date(),
        slug = CREATOR_SHOWCASE_SLUGS[audience]
      await connection.db
        .insert(spaces)
        .values({
          id: randomUUID(),
          slug,
          name: 'Parede sintética',
          audience,
          accessConfig: { visibility: 'public', courses: [], roles: [] },
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
      const [space] = await connection.db.select().from(spaces).where(eq(spaces.slug, slug))
      if (!space || space.audience !== audience || space.status !== 'active' || space.institutionId)
        throw new Error('A parede sintética possui outro escopo.')
      const channelId = randomUUID(),
        authorId = options.authorId ?? randomUUID(),
        accountId =
          options.identityKind === 'account' ? authorId : (options.accountId ?? randomUUID())
      if (options.identityKind === 'account' && options.accountId && options.accountId !== authorId)
        throw new Error('A conta autora da fixture precisa ser explícita e consistente.')
      await connection.db.insert(channels).values({
        id: channelId,
        spaceId: space.id,
        slug: channelId,
        name: 'Canal sintético',
        createdAt: now,
        updatedAt: now,
      })
      // Members' authority is a declared fixture here; this proves Hub persistence, not consent.
      const observed = new Date().toISOString()
      const adult = options.identityKind === 'account'
      const authority: LearningPublicationAuthority | undefined = options.native
        ? {
            transportStartedAt: observed,
            receivedAt: observed,
            observedAt: observed,
            closed: false,
            source: LearningShowcaseSourceSchema.parse({
              request: {
                actor: adult
                  ? {
                      kind: 'adult_account',
                      accountId,
                      sessionId: randomUUID(),
                      sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
                    }
                  : {
                      kind: 'learner_profile',
                      actor: {
                        userId: options.actingAccountId ?? accountId,
                        profileId: authorId,
                        sessionId: randomUUID(),
                      },
                      sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
                    },
                lessonId: randomUUID(),
                blockId: randomUUID(),
              },
              identity: adult
                ? { kind: 'adult_account', accountId }
                : {
                    kind: 'learner_profile',
                    profileId: authorId,
                    creatorAccountSnapshotId: accountId,
                  },
              learnerProfileCreatedAt: adult
                ? null
                : (options.profileCreatedAt ?? '2026-01-01T00:00:00.000001Z'),
              checkedAt: observed,
              validUntil: new Date(Date.parse(observed) + 2000).toISOString(),
              payload: {
                eligible: true,
                title: 'Projeto sintético',
                summary: 'Descrição sintética',
                defaultCoverUrl: null,
                chain: null,
                courseId: randomUUID(),
                audience,
              },
            }),
          }
        : undefined
      const input = {
        learningAuthority: authority,
        id: randomUUID(),
        scopeKey: createHash('sha256').update(randomUUID()).digest('hex'),
        idempotencyKey: randomUUID(),
        authorId,
        accountId,
        authorIdentity:
          options.identityKind === null ? undefined : (options.identityKind ?? 'profile'),
        audience,
        context: authority
          ? JSON.stringify({
              kind: 'lesson',
              lessonId: authority.source.request.lessonId,
              blockId: authority.source.request.blockId,
            })
          : JSON.stringify({ kind: 'free', audience }),
        semanticHash: 'a'.repeat(64),
        snapshotHash: 'b'.repeat(64),
        now,
      }
      const reserved = await repository.prepareStudioPublication(input)
      if (reserved.state !== 'reserved') throw new Error('A fixture precisa de uma reserva nova.')
      const { thread } = await repository.finalizeStudioPublication(reserved.reservationId, input, {
        learningAuthority: authority,
        id: randomUUID(),
        channelId,
        authorId,
        authorAccountId: accountId,
        authorDisplayName: 'Participante sintético',
        authorPublic: false,
        title: 'Projeto sintético',
        slug: randomUUID(),
        body: '',
        coverImageUrl: null,
        playId: reserved.playId,
        idempotencyKey: input.idempotencyKey,
        now,
        coursePublication: authority
          ? { userId: authorId, accountId, courseId: authority.source.payload.courseId, audience }
          : undefined,
      })
      return {
        publicationId: reserved.playId,
        reservationId: reserved.reservationId,
        thread,
        channelId,
        spaceId: space.id,
        input,
      }
    },
    async listen() {
      if (app) throw new Error('O nó Hub já está rodando.')
      const port = await freePort(),
        secret = randomUUID() + randomUUID()
      app = await createApplication(
        loadEnv({
          NODE_ENV: 'test',
          HOST: '127.0.0.1',
          PORT: String(port),
          DATABASE_URL: env.databaseUrl,
          DATABASE_POOL_MAX: '3',
          GATEWAY_HMAC_SECRET: secret,
          INTERNAL_API_TOKEN: randomUUID(),
        }),
      )
      await app.start()
      return { url: `http://127.0.0.1:${port}`, secret }
    },
    async dispose() {
      try {
        if (app) await app.stop()
      } finally {
        await connection.close()
      }
    },
  }
}
