/** Members, migrations, HTTP e worker reais; armazenamento é dublê explícito, sem acesso ao R2. */
import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import { canonicalCreationRetirementReceipts } from '../../members/src/infrastructure/persistence/drizzle/canonical-creation-retirement.schema'
import {
  learningMoldaObjects,
  learningStudioSealedObjects,
} from '../../members/src/infrastructure/persistence/drizzle/schema'
import {
  accessRightsDatabaseUrl,
  openAccessRightsDatabase,
} from '../../members/tests/db/access-rights-database'
import { createCanonicalRetirementTestApp } from '../../members/tests/support/canonical-retirement-app'
import { insertCreationSubjectGenerationFixture } from '../../members/tests/support/creation-subject-generation-fixture'

mock.module('server-only', () => ({}))
const { drainCanonicalCreationRetirements } = await import(
  '../src/server/canonical-creation-retirement'
)

describe.skipIf(!accessRightsDatabaseUrl)(
  'limpeza canônica: worker → HTTP Members → PostgreSQL',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    const at = new Date('2027-02-03T12:00:00.000Z'),
      clock = () => at
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })

    test.each([
      'studio',
      'molda',
    ] as const)('%s: resposta perdida depois do commit não apaga outro objeto nem perde o recibo', async (tool) => {
      const accountId = randomUUID(),
        queue = tool === 'studio' ? learningStudioSealedObjects : learningMoldaObjects,
        subject = { kind: 'adult_account' as const, accountId },
        objectKey = canonicalCreationObjectKey(
          subject,
          tool === 'studio'
            ? `creations/adult/${accountId}/studio/obra/seals/${randomUUID()}/sealed/project.gz`
            : `creations/adult/${accountId}/molda/obra/1.json.gz`,
        )
      await insertCreationSubjectGenerationFixture(database.connection.db, {
        identity: subject,
        authCreatedAtUTC6: '2026-11-01T12:00:00.123456Z',
        acceptedAt: at,
      })
      await database.connection.db.insert(queue).values({
        id: randomUUID(),
        subjectKind: subject.kind,
        userId: accountId,
        accountId,
        audience: 'adult',
        itemId: 'obra',
        objectKey,
        notBefore: new Date(at.getTime() - 1000),
      })
      const app = createCanonicalRetirementTestApp(database.connection.db, clock)
      const confirmations: unknown[] = [],
        deleted: string[][] = []
      let loseResponse = true
      const gateway = {
        async gatewayFetchHmac(path: string, options: { method: 'POST'; body: unknown }) {
          const response = await app.handle(
            new Request(`http://members.test${path}`, {
              method: options.method,
              headers: {
                'content-type': 'application/json',
                'x-internal-token': 'test-retirement-private',
                'x-consumer-id': 'member-shell',
              },
              body: JSON.stringify(options.body),
            }),
          )
          if (path.endsWith('/confirm')) {
            confirmations.push(options.body)
            expect(response.status).toBe(200)
            if (loseResponse) {
              loseResponse = false
              throw new Error('Resposta perdida depois do commit.')
            }
          }
          return {
            status: response.status,
            body: response.status === 204 ? null : ((await response.json()) as unknown),
          }
        },
      }
      const run = () =>
        drainCanonicalCreationRetirements({
          gateway,
          clock,
          deleteObjects: async (keys) => {
            deleted.push([...keys])
          },
        })
      expect(await run()).toEqual({ completed: 0, failed: 1, unavailable: false })
      expect(deleted).toEqual([[objectKey]])
      expect(await database.connection.db.select().from(queue)).toHaveLength(0)
      const receipts = (
        await database.connection.db.select().from(canonicalCreationRetirementReceipts)
      ).filter((receipt) => receipt.tool === tool)
      expect(receipts).toHaveLength(1)
      expect(JSON.stringify(receipts)).not.toContain(objectKey)
      expect(await run()).toEqual({ completed: 0, failed: 0, unavailable: false })
      expect(deleted).toEqual([[objectKey]])
      const replay = await gateway.gatewayFetchHmac(
        '/members/internal/creation-retirements/confirm',
        {
          method: 'POST',
          body: confirmations[0],
        },
      )
      expect(replay.status).toBe(200)
      expect(confirmations).toHaveLength(2)
      expect(
        (await database.connection.db.select().from(canonicalCreationRetirementReceipts)).filter(
          (receipt) => receipt.tool === tool,
        ),
      ).toHaveLength(1)
    })
  },
)
