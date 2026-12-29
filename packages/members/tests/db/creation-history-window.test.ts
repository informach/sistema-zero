/** Virada, lote V4: a janela de 2 s do histórico também vale para o COMMIT (PostgreSQL real).
 * O Auth é um envelope SQL rotulado (o operador); o relógio é o de verdade, como na produção. */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import { CreationHistoryUnavailableError } from '../../src/domain/creations/creation-history'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceCutRepository } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.repository'
import { creationSourceCutOperations as operations } from '../../src/infrastructure/persistence/drizzle/creation-source-cut.schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

function authority(actorId: string): CreationHistoryAuthorityInput {
  const at = Date.now(),
    actor = { userId: actorId, sessionId: randomUUID() },
    facts = [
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
    request = { actor, ids: [actorId] }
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

describe.skipIf(!accessRightsDatabaseUrl)('janela do histórico das criações no COMMIT', () => {
  test('um COMMIT que passaria do prazo é cancelado: nada fica gravado depois da janela', async () => {
    const database = await openAccessRightsDatabase()
    const clock = () => new Date()
    try {
      const db = database.connection.db,
        actorId = randomUUID(),
        repo = new DrizzleCreationSourceCutRepository(db, clock),
        freezeId = randomUUID()
      await new DrizzleCreationSourceRepository(db, clock).freeze(authority(actorId), {
        id: freezeId,
        action: 'freeze',
        expectedVersion: 0,
      })
      const opened = await repo.execute(authority(actorId), {
        purpose: 'creation_source_cut_v1',
        action: 'begin',
        id: randomUUID(),
        freeze: { operationId: freezeId, version: 1 },
      })
      const captured = await repo.execute(authority(actorId), {
        purpose: 'creation_source_cut_v1',
        action: 'capture',
        id: randomUUID(),
        cutId: opened.operation.result.view.id,
        expectedRevision: opened.operation.result.view.revision,
        after: null,
        limit: 1,
      })
      const view = captured.operation.result.view
      expect(view.state).toBe('captured')

      // The INSERT itself takes 400 ms; the deferred receipt check then waits at COMMIT on a gate.
      const nonce = randomUUID(),
        gate = Math.floor(Math.random() * 900000000) + 100000000,
        tag = nonce.replaceAll('-', ''),
        blocker = await database.connection.sql.reserve()
      await database.connection.sql.unsafe(
        `create function members.slow_${tag}() returns trigger language plpgsql as $$ begin if new.id='${nonce}'::uuid then perform pg_sleep(0.4); end if; return new; end $$`,
      )
      await database.connection.sql.unsafe(
        `create trigger slow_${tag} before insert on members.creation_source_cut_operations for each row execute function members.slow_${tag}()`,
      )
      await database.connection.sql.unsafe(
        `create function members.gate_${tag}() returns trigger language plpgsql as $$ begin if new.id='${nonce}'::uuid then perform pg_advisory_xact_lock(${gate}::bigint); end if; return null; end $$`,
      )
      await database.connection.sql.unsafe(
        `create constraint trigger gate_${tag} after insert on members.creation_source_cut_operations deferrable initially deferred for each row execute function members.gate_${tag}()`,
      )
      let pending: Promise<unknown> | undefined
      try {
        await blocker`select pg_advisory_lock(${gate}::bigint)`
        const input = authority(actorId)
        pending = repo
          .execute(input, {
            purpose: 'creation_source_cut_v1',
            action: 'abort',
            id: nonce,
            cutId: view.id,
            expectedRevision: view.revision,
            expectedChainHash: view.chainHash,
          })
          .then(
            () => null,
            (error: unknown) => error,
          )
        let waiting = false
        while (Date.now() < input.startedAt + 1950) {
          const [row] = await database.connection.sql<
            { waiting: boolean }[]
          >`select exists(select 1 from pg_locks where locktype='advisory' and database=(select oid from pg_database where datname=current_database())
            and classid=0 and objid=${gate}::oid and not granted) as waiting`
          if (row?.waiting) {
            waiting = true
            break
          }
          await Bun.sleep(5)
        }
        expect(waiting).toBe(true)
        // Release the COMMIT only after the window has closed (and before the statement timeout
        // armed before the INSERT would have fired on its own).
        while (Date.now() < input.startedAt + 2150) await Bun.sleep(5)
        await blocker`select pg_advisory_unlock(${gate}::bigint)`
        expect(await pending).toBeInstanceOf(CreationHistoryUnavailableError)
      } finally {
        await blocker`select pg_advisory_unlock_all()`
        blocker.release()
        await pending
      }
      expect(await db.select().from(operations).where(eq(operations.id, nonce))).toEqual([])
      expect((await repo.status(authority(actorId), view.id)).manifest).toEqual(view)
    } finally {
      await database.close()
    }
  }, 30000)
})
