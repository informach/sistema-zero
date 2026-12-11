import { and, eq } from 'drizzle-orm'
import type { OriginalWorkStart } from '../../../domain/access-rights/work-start'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { readAccessGrantEvidence } from './access-rights.repository'
import { insertWorkStartsInTransaction } from './access-rights-operations.repository'
import { lockSource } from './access-source-ledger'
import type { Database } from './db'
import { lockCurrentLegacySource } from './legacy-access-source-state'
import { accessGrantSources, activityAttempts } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Called only inside the native operation, after owner/activity/session/attempt locks. */
export async function insertActivityWorkStart(
  tx: Tx,
  original: OriginalWorkStart,
  profileId: string,
  beforeSql: () => Promise<void>,
) {
  const command = original.command
  if (
    command.profileId !== profileId ||
    command.work.kind !== 'activity_attempt' ||
    command.licensedResource.kind !== 'activity_library'
  )
    throw new AccessDeniedError()
  await beforeSql()
  const [attempt] = await tx
    .select()
    .from(activityAttempts)
    .where(
      and(
        eq(activityAttempts.id, command.work.attemptId),
        eq(activityAttempts.profileId, profileId),
      ),
    )
  if (
    !attempt ||
    attempt.libraryId !== command.licensedResource.libraryId ||
    attempt.startedAt.getTime() !== original.startedAt.getTime()
  )
    throw new AccessDeniedError()
  // All source writers use this lock; a release also takes source before allocation.
  for (const source of original.sources) {
    await beforeSql()
    await lockSource(tx, source)
    if (source.kind === 'legacy') {
      await beforeSql()
      const [row] = await tx
        .select()
        .from(accessGrantSources)
        .where(and(eq(accessGrantSources.kind, source.kind), eq(accessGrantSources.id, source.id)))
      await beforeSql()
      if (!row || !(await lockCurrentLegacySource(tx, row))) throw new AccessDeniedError()
    }
  }
  const facts = await readAccessGrantEvidence(
    tx,
    { profileId, resource: command.licensedResource, action: 'start' },
    beforeSql,
    original.dependency,
  )
  original.revalidate(facts)
  await insertWorkStartsInTransaction(tx, original.rows, original.startedAt, beforeSql)
  await beforeSql()
}
