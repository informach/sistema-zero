import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import {
  withLearningStorageRead,
  withLearningStorageWrite,
} from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import {
  learningCreations,
  learningPreferences,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-03-15T12:00:00.000Z')
async function failure(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
const adult = (accountId: string): LearningStorageContext => ({
  kind: 'adult_account',
  accountId,
  executionWindow: {
    checkedAt: new Date(base).toISOString(),
    validUntil: new Date(base + 2000).toISOString(),
  },
})
describe.skipIf(!accessRightsDatabaseUrl)(
  'orçamento SQL da janela original de aprendizagem',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const db = () => database.connection.db
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    test('leitura não entrega o retrato após espera física com relógio civil parado', async () => {
      await expect(
        withLearningStorageRead(
          db(),
          adult(randomUUID()),
          () => new Date(base),
          async (tx, _identity, budget) => {
            await budget()
            await tx.execute(sql`select 1`)
            await Bun.sleep(2_100)
            return 'retrato fora do prazo'
          },
        ),
      ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
    })
    test('gravação atrasada não cria preferência com relógio civil parado', async () => {
      const accountId = randomUUID(),
        context = adult(accountId)
      await expect(
        withLearningStorageWrite(
          db(),
          context,
          () => new Date(base),
          async (tx, identity, at, budget) => {
            await Bun.sleep(2_100)
            await budget()
            if (identity.kind !== 'adult_account') throw new Error('Fixture adulta ausente.')
            await tx.insert(learningPreferences).values({
              subjectKind: 'adult_account',
              subjectId: identity.accountId,
              palette: 'pink',
              updatedAt: at,
            })
          },
        ),
      ).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
      expect(
        await db()
          .select()
          .from(learningPreferences)
          .where(eq(learningPreferences.subjectId, accountId)),
      ).toHaveLength(0)
    })
    test('o commit real também consome o prazo do retrato entregue', async () => {
      const options = database.connection.sql.options,
        previous = options.debug
      let civilAt = new Date(base),
        sawCommit = false
      // Instrumentação oficial do driver: muda só o relógio da prova ao enviar o COMMIT real.
      options.debug = (_connection, query) => {
        if (query.trim().toLowerCase() === 'commit') {
          sawCommit = true
          civilAt = new Date(base + 2000)
        }
      }
      try {
        const error = await withLearningStorageRead(
          db(),
          adult(randomUUID()),
          () => civilAt,
          async (tx) => {
            await tx.execute(sql`select 1`)
            return 'retrato antes do commit'
          },
        ).then(
          () => null,
          (cause: unknown) => cause,
        )
        expect(sawCommit).toBe(true)
        expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
      } finally {
        options.debug = previous
      }
    })
    test('leitura cancela lifecycle bloqueado no PostgreSQL antes de liberar a tabela', async () => {
      const profileId = randomUUID(),
        creator = randomUUID(),
        authorizer = randomUUID(),
        sessionId = randomUUID()
      let release = () => {},
        arrive = () => {}
      const barrier = new Promise<void>((resolve) => {
          release = resolve
        }),
        arrived = new Promise<void>((resolve) => {
          arrive = resolve
        }),
        holder = db().transaction(async (tx) => {
          await tx.execute(
            sql`lock table members.canonical_learner_profiles in access exclusive mode`,
          )
          arrive()
          await barrier
        })
      let pending: Promise<unknown> | undefined, timer: ReturnType<typeof setTimeout> | undefined
      try {
        await Promise.race([
          arrived,
          holder.then(() => {
            throw new Error('O holder precisa atingir a barreira SQL.')
          }),
        ])
        // Fatos de protocolo identificados: testa SQL/janela, não a emissão real de StudySID.
        const input: LearningStorageContext = {
            kind: 'learner_profile',
            scope: {
              state: 'resolved',
              actor: { userId: authorizer, profileId, sessionId },
              identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
              authorizationVersion: 1,
              checkedAt: new Date(base).toISOString(),
              validUntil: new Date(base + 2000).toISOString(),
              verifiedActor: {
                kind: 'learner',
                actorId: authorizer,
                sessionId,
                effectiveProfileId: profileId,
                familyId: null,
                supportCaseId: null,
                authorizationVersion: 1,
              },
            },
          },
          started = Date.now()
        let callback = false
        pending = failure(() =>
          withLearningStorageRead(
            db(),
            input,
            () => new Date(base + Date.now() - started),
            async () => {
              callback = true
            },
          ),
        )
        const deadline = Date.now() + 1000
        let witnessed = false
        do {
          const [state] = await db().execute<{
            waiting: boolean
          }>(sql`select exists(select 1 from pg_locks
          where relation='members.canonical_learner_profiles'::regclass and mode='AccessShareLock' and not granted) as waiting`)
          witnessed = state?.waiting === true
          if (!witnessed) await new Promise((resolve) => setTimeout(resolve, 5))
        } while (!witnessed && Date.now() < deadline)
        expect(witnessed).toBe(true)
        const completed = await Promise.race([
          pending,
          new Promise<string>((resolve) => {
            timer = setTimeout(() => resolve('SQL ultrapassou janela original'), 2400)
          }),
        ])
        expect(completed).toBeInstanceOf(LearningIdentityUnavailableError)
        expect(completed).not.toHaveProperty('cause')
        expect(callback).toBe(false)
      } finally {
        if (timer) clearTimeout(timer)
        release()
        await holder
        await pending
      }
    }, 10000)
    test('budget rearma prazo restante antes de nova instrução e reverte gravação anterior', async () => {
      const accountId = randomUUID(),
        id = randomUUID()
      let now = base
      await insertCreationSubjectGenerationFixture(db(), {
        identity: { kind: 'adult_account', accountId },
        authCreatedAtUTC6: '2027-01-01T00:00:00.000001Z',
        acceptedAt: new Date(base),
      })
      const result = await failure(() =>
        withLearningStorageWrite(
          db(),
          adult(accountId),
          () => new Date(now),
          async (tx, _identity, at, budget) => {
            await budget()
            await tx.insert(learningCreations).values({
              id,
              subjectKind: 'adult_account',
              userId: accountId,
              accountId,
              audience: 'adult',
              tool: 'molda',
              itemId: randomUUID(),
              name: 'Escrita que deve reverter',
              kind: 'model',
              itemUpdatedAt: at,
              createdAt: at,
              syncedAt: at,
            })
            now = base + 1990
            await budget()
            await tx.execute(sql`select pg_sleep(0.1)`)
          },
        ),
      )
      expect(result).toBeInstanceOf(LearningIdentityUnavailableError)
      expect(result).not.toHaveProperty('cause')
      expect(
        await db().select().from(learningCreations).where(eq(learningCreations.id, id)),
      ).toEqual([])
    })
  },
)
