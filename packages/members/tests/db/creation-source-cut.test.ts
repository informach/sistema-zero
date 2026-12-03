/** Real PG/journal0–233 and actual capture/classification/cut repositories.
 * Auth envelopes and generation insertion are labeled SQL fixtures, not real Auth or byte authority. */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type CreationCutManifestCommand,
  type CreationCutView,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
  type HistoryIdentityRecord,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { CreationHistoryUnavailableError } from '../../src/domain/creations/creation-history'
import {
  CreationCutConflictError,
  CreationCutIncompleteError,
} from '../../src/domain/creations/creation-source-cut'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { withCreationHistoryAuthority } from '../../src/infrastructure/persistence/drizzle/creation-history-context'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { lockCreationSource } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import {
  DrizzleCreationSourceCutRepository,
  verifyCreationCutManifestInTransaction,
} from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import {
  creationSourceCuts as cuts,
  creationSourceCutItems as items,
  creationSourceImportObjects as objects,
  creationSourceCutOperations as operations,
} from '../../src/infrastructure/persistence/drizzle/creation-source-cut.schema'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import {
  creationHistoryPlans,
  creationSourceControls,
  learningCreations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { sqlFailureMatches } from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
const base = Date.parse('2027-03-12T12:00:00.000Z')
function authority(
  at: number,
  actorId: string,
  records: HistoryIdentityRecord[] = [],
): CreationHistoryAuthorityInput {
  const actor = { userId: actorId, sessionId: randomUUID() },
    facts = records.length
      ? records
      : [
          {
            id: actorId,
            account: {
              id: actorId,
              createdAt: '2020-01-01T00:00:00.000001Z',
              status: 'active' as const,
              version: 1,
              removalMarked: false,
            },
            profile: null,
            creation: null,
          },
        ],
    request = { actor, ids: facts.map((f) => f.id) }
  return {
    startedAt: at,
    expectedRequest: request,
    inspection: HistoryIdentityInspectionSchema.parse({
      request,
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
      records: facts,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(facts)),
    }),
  }
}
const begin = (freezeId: string): Extract<CreationCutManifestCommand, { action: 'begin' }> => ({
  purpose: 'creation_source_cut_v1',
  action: 'begin',
  id: randomUUID(),
  freeze: { operationId: freezeId, version: 1 },
})
const capture = (
  view: CreationCutView,
  limit = 1,
): Extract<CreationCutManifestCommand, { action: 'capture' }> => ({
  purpose: 'creation_source_cut_v1',
  action: 'capture',
  id: randomUUID(),
  cutId: view.id,
  expectedRevision: view.revision,
  after: view.lastCursor,
  limit,
})

describe.skipIf(!accessRightsDatabaseUrl)(
  'C1: manifesto e guards reais, sem ativação/importação fictícia',
  () => {
    test('fresh0–233: vazio percorre o mesmo protocolo, sela sem promover e ledger é INSERT-only inclusive vazio', async () => {
      const database = await openAccessRightsDatabase()
      try {
        const db = database.connection.db,
          clock = () => new Date(base),
          actorId = randomUUID(),
          input = () => authority(base, actorId),
          repo = new DrizzleCreationSourceCutRepository(db, clock),
          freezeId = randomUUID()
        const fks = await db.execute<{ name: string; width: number }>(
          sql`select conname as name,array_length(conkey,1) as width from pg_constraint where conname in ('creation_cut_items_capture_fk','creation_cut_items_generation_fk','creation_cut_operation_domain_fk','creation_import_objects_admission_fk') order by conname`,
        )
        expect(Array.from(fks).map((row) => [row.name, row.width])).toEqual([
          ['creation_cut_items_capture_fk', 7],
          ['creation_cut_items_generation_fk', 4],
          ['creation_cut_operation_domain_fk', 7],
          ['creation_import_objects_admission_fk', 12],
        ])
        // Statement guards fire with zero matching rows, not only when an immutable row exists.
        expect(
          sqlFailureMatches(
            await failure(
              db.execute(sql`update ${operations} set record_hash=record_hash where false`),
            ),
            ['23514'],
          ),
        ).toBe(true)
        expect(
          sqlFailureMatches(await failure(db.execute(sql`truncate ${operations} cascade`)), [
            '23514',
          ]),
        ).toBe(true)
        await new DrizzleCreationSourceRepository(db, clock).freeze(input(), {
          id: freezeId,
          action: 'freeze',
          expectedVersion: 0,
        })
        const opened = await repo.execute(input(), begin(freezeId)),
          command = capture(opened.operation.result.view),
          page = await repo.execute(input(), command)
        expect(page.operation.result.view).toMatchObject({
          state: 'captured',
          pageCount: 1,
          itemCount: 0,
          endReached: true,
        })
        const before = page.operation.result.view,
          sealCommand: CreationCutManifestCommand = {
            purpose: 'creation_source_cut_v1',
            action: 'seal_manifest',
            id: randomUUID(),
            cutId: before.id,
            expectedRevision: before.revision,
            expectedChainHash: before.chainHash,
          }
        const sealed = await repo.execute(input(), sealCommand)
        expect(sealed.operation.result.view.state).toBe('manifest_sealed')
        expect(await repo.execute(input(), command)).toEqual({ ...page, state: 'replayed' })
        expect(await repo.status(input(), before.id)).toMatchObject({
          closure: { bytes: 'not_verified', drain: 'not_verified', retirement: 'not_verified' },
          activationAllowed: false,
        })
        expect(await db.select().from(objects)).toEqual([])
        expect(await db.select().from(learningCreations)).toEqual([])
        expect(await db.select().from(creationSourceControls)).toMatchObject([
          { mode: 'frozen', version: 1, operationId: freezeId },
        ])
      } finally {
        await database.close()
      }
    }, 30000)

    test('três páginas: classificação real, reconcile, selagem integral, replay e guards/rollback dentroINSERT', async () => {
      const database = await openAccessRightsDatabase()
      try {
        const db = database.connection.db,
          owner = randomUUID(),
          actorId = randomUUID(),
          birth = '2020-01-01T00:00:00.000001Z'
        let now = base
        const clock = () => new Date(now),
          facts: HistoryIdentityRecord = {
            id: owner,
            account: {
              id: owner,
              createdAt: birth,
              status: 'active',
              version: 1,
              removalMarked: false,
            },
            profile: {
              id: owner,
              recordCreatorAccountId: owner,
              createdAt: '2020-01-01T00:00:00.000002Z',
              status: 'active',
              detailsVersion: 1,
            },
            creation: null,
          },
          input = () => authority(now, actorId, [facts])
        const legacy = new DrizzleCreationsRepository(db, 'kids')
        for (const itemId of ['Projeto-A', 'Projeto-B', 'Projeto-🎨'])
          expect(
            await legacy.reserveUpload({
              userId: owner,
              accountId: owner,
              tool: 'lesson-molda',
              itemId,
              name: 'Conteúdo privado fora do manifesto',
              kind: 'model',
              itemUpdatedAt: clock(),
              now: clock(),
              bytes: 10,
              baseRevision: 0,
              thumb: null,
              limits: { maxItemBytes: 1000, maxTotalBytes: 4000, maxItemsPerTool: 10 },
            }),
          ).toMatchObject({ ok: true })
        await insertCreationSubjectGenerationFixture(db, {
          identity: { kind: 'adult_account', accountId: owner },
          authCreatedAtUTC6: birth,
          acceptedAt: clock(),
        })
        const source = new DrizzleCreationSourceRepository(db, clock),
          repo = new DrizzleCreationSourceCutRepository(db, clock),
          freezeId = randomUUID()
        await source.freeze(input(), { id: freezeId, action: 'freeze', expectedVersion: 0 })
        const opened = await repo.execute(input(), begin(freezeId)),
          firstCommand = capture(opened.operation.result.view),
          first = await repo.execute(input(), firstCommand)
        expect(first.operation.result.view).toMatchObject({
          state: 'capturing',
          itemCount: 1,
          endReached: false,
        })
        // Exercise the full SQL anti-join on the factual partial manifest, under its real source lock.
        const partial = await failure(
          withCreationHistoryAuthority(db, input(), clock, true, async (tx, current) => {
            await lockCreationSource(tx, current, 'exclusive')
            return verifyCreationCutManifestInTransaction(tx, current, first.operation.result.view)
          }),
        )
        expect(partial).toBeInstanceOf(CreationCutConflictError)
        const stale = { ...firstCommand, id: randomUUID() }
        expect(await failure(repo.execute(input(), stale))).toBeInstanceOf(CreationCutConflictError)
        const second = await repo.execute(input(), capture(first.operation.result.view)),
          third = await repo.execute(input(), capture(second.operation.result.view))
        expect(third.operation.result.view).toMatchObject({
          state: 'captured',
          pageCount: 3,
          itemCount: 3,
          unresolvedCount: 3,
          endReached: true,
        })
        let view = third.operation.result.view
        const seal = () => ({
          purpose: 'creation_source_cut_v1' as const,
          action: 'seal_manifest' as const,
          id: randomUUID(),
          cutId: view.id,
          expectedRevision: view.revision,
          expectedChainHash: view.chainHash,
        })
        expect(await failure(repo.execute(input(), seal()))).toBeInstanceOf(
          CreationCutIncompleteError,
        )
        const classifier = new DrizzleCreationHistoryClassificationRepository(db, clock),
          pages = [first, second, third]
        for (const page of pages) {
          const snapshot = page.operation.result.items[0]
          if (!snapshot) throw Error('physical item missing from real capture')
          await classifier.classify(input(), {
            id: randomUUID(),
            planId: page.operation.command.id,
            key: snapshot.key,
            expectedSourceHash: snapshot.sourceHash,
            expectedIdentityHash: sha256Hex(canonicalHistoryIdentityRecords([facts])),
            expectedHeadId: null,
            decision: {
              kind: 'assign',
              subject: { kind: 'adult_account', accountId: owner },
              review: {
                kind: 'operator_attestation',
                reference: 'SQL fixture explicit adult despite equal profile UUID',
                sha256: 'a'.repeat(64),
              },
            },
          })
        }
        const reconciled = await repo.execute(input(), {
          purpose: 'creation_source_cut_v1',
          action: 'reconcile',
          id: randomUUID(),
          cutId: view.id,
          expectedRevision: view.revision,
          items: pages.flatMap((page) =>
            page.operation.result.items.map((item) => ({
              key: item.key,
              expectedItemHash: creationCutValueHash('item', item),
            })),
          ),
        })
        view = reconciled.operation.result.view
        expect(view.unresolvedCount).toBe(0)
        expect(
          reconciled.operation.result.items.every(
            (item) =>
              item.revision === 1 &&
              item.classification.state === 'anchored' &&
              item.classification.target.identity.kind === 'adult_account',
          ),
        ).toBe(true)
        const sealed = await repo.execute(input(), seal())
        view = sealed.operation.result.view
        expect(view.state).toBe('manifest_sealed')
        expect((await db.select().from(items)).length).toBe(6)
        expect(await repo.execute(input(), firstCommand)).toEqual({ ...first, state: 'replayed' })
        expect(await failure(repo.execute(input(), { ...firstCommand, limit: 2 }))).toBeInstanceOf(
          CreationCutConflictError,
        )

        const [current] = await db.select().from(items).where(eq(items.isCurrent, true)).limit(1)
        if (!current) throw Error('current snapshot missing')
        expect(
          sqlFailureMatches(
            await failure(
              db
                .update(items)
                .set({ summaryHash: 'f'.repeat(64) })
                .where(
                  and(
                    eq(items.cutId, current.cutId),
                    eq(items.keyHash, current.keyHash),
                    eq(items.itemRevision, current.itemRevision),
                  ),
                ),
            ),
            ['23514'],
          ),
        ).toBe(true)
        expect(
          sqlFailureMatches(
            await failure(
              db
                .update(items)
                .set({ isCurrent: false })
                .where(
                  and(
                    eq(items.cutId, current.cutId),
                    eq(items.keyHash, current.keyHash),
                    eq(items.itemRevision, current.itemRevision),
                  ),
                ),
            ),
            ['23514'],
          ),
        ).toBe(true)
        expect(
          sqlFailureMatches(await failure(db.execute(sql`truncate ${items} cascade`)), ['23514']),
        ).toBe(true)
        expect(
          sqlFailureMatches(
            await failure(
              db.update(cuts).set({ createdBy: randomUUID() }).where(eq(cuts.id, view.id)),
            ),
            ['23514'],
          ),
        ).toBe(true)
        const forged = {
          ...view,
          revision: view.revision + 1,
          state: 'aborted' as const,
          chainHash: 'f'.repeat(64),
        }
        const forgedResult = await failure(
          db.transaction(async (tx) => {
            await tx
              .update(cuts)
              .set({
                revision: forged.revision,
                state: forged.state,
                view: forged,
                viewHash: creationCutValueHash('view', forged),
                chainHash: forged.chainHash,
              })
              .where(eq(cuts.id, view.id))
          }),
        )
        expect(sqlFailureMatches(forgedResult, ['23514'])).toBe(true)
        expect((await repo.status(input(), view.id)).manifest).toEqual(view)
        expect(
          sqlFailureMatches(await failure(db.execute(sql`delete from ${operations} where false`)), [
            '23514',
          ]),
        ).toBe(true)

        // INSERT really waits in PG; advance the ORIGINAL captured clock only after the waiter is visible.
        const nonce = randomUUID(),
          gate = Math.floor(Math.random() * 900000000) + 100000000,
          trigger = `cut_insert_gate_${nonce.replaceAll('-', '')}`,
          blocker = await database.connection.sql.reserve()
        let pending: Promise<unknown> | undefined
        try {
          await database.connection.sql.unsafe(
            `create function members.${trigger}() returns trigger language plpgsql as $$ begin if new.id='${nonce}'::uuid then perform pg_advisory_xact_lock(${gate}::bigint); end if; return new; end $$`,
          )
          await database.connection.sql.unsafe(
            `create trigger ${trigger} before insert on members.creation_source_cut_operations for each row execute function members.${trigger}()`,
          )
          await blocker`select pg_advisory_lock(${gate}::bigint)`
          pending = failure(
            repo.execute(input(), {
              purpose: 'creation_source_cut_v1',
              action: 'abort',
              id: nonce,
              cutId: view.id,
              expectedRevision: view.revision,
              expectedChainHash: view.chainHash,
            }),
          )
          let waiting = false
          const until = Date.now() + 1200
          while (Date.now() < until) {
            const [row] = await database.connection.sql<
              { waiting: boolean }[]
            >`select exists(select 1 from pg_locks where locktype='advisory' and classid=0 and objid=${gate}::oid and not granted) as waiting`
            if (row?.waiting) {
              waiting = true
              break
            }
            await Bun.sleep(5)
          }
          expect(waiting).toBe(true)
          now += 2000
          await blocker`select pg_advisory_unlock(${gate}::bigint)`
          expect(await pending).toBeInstanceOf(CreationHistoryUnavailableError)
        } finally {
          await blocker`select pg_advisory_unlock(${gate}::bigint)`
          blocker.release()
          await pending
        }
        expect((await repo.status(input(), view.id)).manifest).toEqual(view)
        expect(await db.select().from(operations).where(eq(operations.id, nonce))).toEqual([])
        expect(await db.select().from(learningCreations)).toEqual([])
        expect(await db.select().from(objects)).toEqual([])
        expect(await db.select().from(creationHistoryPlans)).toHaveLength(3)
      } finally {
        await database.close()
      }
    }, 30000)
  },
)
