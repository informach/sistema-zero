import { eq, sql } from 'drizzle-orm'
import {
  CreationHistoryConflictError,
  type CreationSourceOperationRecord,
  creationHistoryValueHash,
  creationSourceOperationView,
  type FreezeCreationSource,
  FreezeCreationSourceSchema,
} from '../../../domain/creations/creation-history'
import type {
  CreationHistoryAuthorityInput,
  CreationSourceRepository,
} from '../../../domain/ports/creation-history-repository.port'
import {
  creationHistoryAuditInstant,
  withCreationHistoryAuthority,
} from './creation-history-context'
import {
  creationHistoryRequestHash,
  readCreationSourceOperationRecord,
} from './creation-history-records'
import { lockCreationSource, readCreationSourceState } from './creation-source-control'
import type { Database } from './db'
import { creationSourceControls, creationSourceOperations } from './schema'

/** Pausa durável explícita; não ativa store, não copia arquivo e não depende de SID antigo. */
export class DrizzleCreationSourceRepository implements CreationSourceRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(authority: CreationHistoryAuthorityInput) {
    return withCreationHistoryAuthority(this.db, authority, this.clock, false, (tx, current) =>
      readCreationSourceState(tx, current, 'snapshot'),
    )
  }
  freeze(authority: CreationHistoryAuthorityInput, input: FreezeCreationSource) {
    const command = FreezeCreationSourceSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      true,
      async (tx, current, at) => {
        const requestHash = creationHistoryRequestHash('freeze', current.audit.actorId, command)
        await current.beforeSql(tx)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-source-operation:${command.id}`},0))`,
        )
        const previous = await readCreationSourceOperationRecord(tx, current, command.id)
        if (previous) {
          if (
            previous.audit.actorId !== current.audit.actorId ||
            creationHistoryRequestHash('freeze', previous.audit.actorId, previous.command) !==
              requestHash
          )
            throw new CreationHistoryConflictError()
          return { operation: creationSourceOperationView(previous), state: 'replayed' as const }
        }
        await lockCreationSource(tx, current, 'exclusive')
        const before = await readCreationSourceState(tx, current, 'update')
        if (before.mode !== 'legacy' || before.version !== command.expectedVersion)
          throw new CreationHistoryConflictError()
        const record: CreationSourceOperationRecord = {
          version: 'creation-source-operation-v1',
          command,
          audit: current.audit,
          before,
          after: { mode: 'frozen', version: 1, operationId: command.id },
          createdAt: creationHistoryAuditInstant(at),
        }
        await current.beforeSql(tx)
        await tx.insert(creationSourceOperations).values({
          id: command.id,
          actorId: current.audit.actorId,
          actorSessionId: current.audit.actorSessionId,
          mode: 'frozen',
          version: 1,
          requestHash,
          record,
          recordHash: creationHistoryValueHash('source_operation_record', record),
          createdAt: at,
        })
        await current.beforeSql(tx)
        await tx
          .update(creationSourceControls)
          .set({ mode: 'frozen', version: 1, operationId: command.id })
          .where(eq(creationSourceControls.id, 'creations'))
        current.assertCurrent()
        return { operation: creationSourceOperationView(record), state: 'recorded' as const }
      },
    )
  }
}
