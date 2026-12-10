import { canonicalJson } from '@sistemazero/core/creations'
import type { HubSubjectSnapshot } from '@sistemazero/core/hub-moderation-delivery'
import type { InstitutionalLearningProvenance } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'

type OriginRow = {
  creatorAccountSnapshotId: string | null
  subjectCreatedAt: string | null
  subjectProvenance: InstitutionalLearningProvenance | null
}
export function hubSubjectStorageFields(subject: HubSubjectSnapshot) {
  return {
    subjectKind: subject.subjectKind,
    creatorAccountSnapshotId: subject.creatorAccountSnapshotId,
    subjectCreatedAt: subject.subjectCreatedAt,
    subjectProvenance: subject.creatorAccountSnapshotId === null ? subject.provenance : null,
  }
}
export function sameStoredHubSubjectOrigin(row: OriginRow, subject: HubSubjectSnapshot) {
  const expected = hubSubjectStorageFields(subject)
  return (
    row.creatorAccountSnapshotId === expected.creatorAccountSnapshotId &&
    row.subjectCreatedAt === expected.subjectCreatedAt &&
    canonicalJson(row.subjectProvenance) === canonicalJson(expected.subjectProvenance)
  )
}
/** Full origin AND generation. NULL creator equality is only one coordinate. */
export function hubSubjectOriginPredicate(
  columns: { [K in keyof OriginRow]: AnyPgColumn },
  subject: HubSubjectSnapshot,
) {
  const expected = hubSubjectStorageFields(subject)
  return sql`${columns.creatorAccountSnapshotId} is not distinct from ${expected.creatorAccountSnapshotId}::uuid
    and ${columns.subjectCreatedAt} is not distinct from ${expected.subjectCreatedAt}
    and ${columns.subjectProvenance} is not distinct from ${expected.subjectProvenance === null ? null : JSON.stringify(expected.subjectProvenance)}::jsonb`
}
