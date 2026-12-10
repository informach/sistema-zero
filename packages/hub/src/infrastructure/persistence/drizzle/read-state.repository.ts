import { randomUUID } from 'node:crypto'
import { and, eq, inArray, isNotNull } from 'drizzle-orm'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import { HubSubjectClassificationRequiredError } from '../../../domain/identity/hub-general-context'
import type { ReadStateRepository } from '../../../domain/ports/read-state-repository.port'
import type { Database } from './db'
import { withGeneralHubOperation } from './general-subject-context'
import {
  hubSubjectOriginPredicate,
  hubSubjectStorageFields,
  sameStoredHubSubjectOrigin,
} from './hub-subject-storage'
import { readState } from './schema'

export class DrizzleReadStateRepository implements ReadStateRepository {
  constructor(private readonly db: Database) {}
  async markSeen(
    userId: string,
    channelId: string,
    now: Date,
    context?: HubActorIdentityContext,
  ): Promise<void> {
    await withGeneralHubOperation(this.db, context, userId, async ({ tx, subject, budget }) => {
      await budget()
      const [row] = await tx
        .insert(readState)
        .values({
          id: randomUUID(),
          userId,
          channelId,
          lastSeenAt: now,
          updatedAt: now,
          ...hubSubjectStorageFields(subject),
        })
        .onConflictDoUpdate({
          target: [readState.subjectKind, readState.userId, readState.channelId],
          targetWhere: isNotNull(readState.subjectKind),
          set: { lastSeenAt: now, updatedAt: now },
          setWhere: hubSubjectOriginPredicate(readState, subject),
        })
        .returning({ id: readState.id })
      if (!row) throw new HubSubjectClassificationRequiredError()
    })
  }
  async lastSeen(
    userId: string,
    channelIds: string[],
    context?: HubActorIdentityContext,
  ): Promise<Map<string, Date>> {
    return withGeneralHubOperation(this.db, context, userId, async ({ tx, subject, budget }) => {
      const map = new Map<string, Date>()
      if (!channelIds.length) return map
      await budget()
      const rows = await tx
        .select()
        .from(readState)
        .where(
          and(
            eq(readState.userId, userId),
            eq(readState.subjectKind, subject.subjectKind),
            inArray(readState.channelId, channelIds),
          ),
        )
      for (const row of rows) {
        if (!sameStoredHubSubjectOrigin(row, subject))
          throw new HubSubjectClassificationRequiredError()
        map.set(row.channelId, row.lastSeenAt)
      }
      return map
    })
  }
}
