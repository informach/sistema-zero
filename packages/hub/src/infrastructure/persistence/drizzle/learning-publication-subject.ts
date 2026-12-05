import { canonicalJson } from '@sistemazero/core/creations'
import { LearningShowcaseSourceSchema } from '@sistemazero/core/learning-identity'
import { and, eq } from 'drizzle-orm'
import { LearningPublicationClassificationRequiredError } from '../../../domain/hub-errors'
import type { LearningPublicationAuthority } from '../../../domain/showcase/learning-publication-authority'
import type { Database } from './db'
import { learningPublicationSubjects as bindings } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Target = { kind: 'thread' | 'reservation'; id: string }

function subjectOf(authority: LearningPublicationAuthority) {
  const source = LearningShowcaseSourceSchema.parse(authority.source),
    identity = source.identity
  return {
    subjectKind: identity.kind,
    subjectId: identity.kind === 'learner_profile' ? identity.profileId : identity.accountId,
    creatorAccountSnapshotId:
      identity.kind === 'learner_profile' ? identity.creatorAccountSnapshotId : identity.accountId,
    subjectProvenance:
      identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null
        ? identity.provenance
        : null,
    learnerProfileCreatedAt: source.learnerProfileCreatedAt,
    courseId: source.payload.courseId,
  }
}

/** Só sob a TX/janela/barreira do publicador. Ausência não classifica um registro antigo. */
export async function requireLearningPublicationSubject(
  tx: Transaction,
  target: Target,
  authority?: LearningPublicationAuthority,
) {
  if (!authority) return
  const expected = subjectOf(authority)
  const [row] = await tx
    .select()
    .from(bindings)
    .where(and(eq(bindings.targetKind, target.kind), eq(bindings.targetId, target.id)))
  if (
    !row ||
    row.subjectKind !== expected.subjectKind ||
    row.subjectId !== expected.subjectId ||
    row.creatorAccountSnapshotId !== expected.creatorAccountSnapshotId ||
    row.learnerProfileCreatedAt !== expected.learnerProfileCreatedAt ||
    canonicalJson(row.subjectProvenance) !== canonicalJson(expected.subjectProvenance) ||
    row.courseId !== expected.courseId
  )
    throw new LearningPublicationClassificationRequiredError()
}

/** Exclusivo do alvo recém-criado: vínculo e alvo fazem commit ou rollback juntos. */
export async function recordLearningPublicationSubject(
  tx: Transaction,
  target: Target,
  authority: LearningPublicationAuthority | undefined,
  at: Date,
) {
  if (!authority) return
  await tx
    .insert(bindings)
    .values({
      targetKind: target.kind,
      targetId: target.id,
      ...subjectOf(authority),
      acceptedAt: at,
    })
    .onConflictDoNothing()
  await requireLearningPublicationSubject(tx, target, authority)
}
