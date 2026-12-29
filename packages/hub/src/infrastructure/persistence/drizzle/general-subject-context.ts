import { canonicalJson } from '@sistemazero/core/creations'
import { DomainError } from '@sistemazero/core/errors'
import { hubSubjectStorageIdentity } from '@sistemazero/core/hub-moderation-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray, type SQL, sql } from 'drizzle-orm'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import {
  assertHubSubjectUser,
  HubGeneralStorageUnavailableError,
  type HubGeneralTarget,
  HubSubjectClassificationRequiredError,
  type HubSubjectSnapshot,
  HubSubjectSnapshotSchema,
  hubSubjectSnapshot,
  sameHubSubject,
} from '../../../domain/identity/hub-general-context'
import type { Database } from './db'
import { assertLearningSubjectOpen, lockLearningSubject } from './learning-subject-lock'
import { generalContentSubjects, learningPublicationSubjects } from './schema'
export type GeneralHubTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type GeneralHubWork = Readonly<{
  tx: GeneralHubTransaction
  subject: HubSubjectSnapshot
  assertCurrent(): number
  budget(): Promise<void>
}>

export async function withGeneralHubOperation<T>(
  db: Database,
  context: HubActorIdentityContext | undefined,
  userId: string | undefined,
  work: (scope: GeneralHubWork) => Promise<T>,
  additionalSubjects:
    | readonly HubSubjectSnapshot[]
    | ((tx: GeneralHubTransaction) => Promise<readonly HubSubjectSnapshot[]>) = [],
  additionalWindow?: Readonly<{ validUntil: string; assertCurrent(): number }>,
): Promise<T> {
  const captured = assertHubSubjectUser(context, userId),
    subject = captured.subject,
    current = captured.context
  const frameHash = current.frameHash
  const assertCurrent = () => {
    const at = current.assertCurrent()
    additionalWindow?.assertCurrent()
    if (
      frameHash !== sha256Hex(canonicalJson(current.frames)) ||
      !sameHubSubject(subject, hubSubjectSnapshot(current))
    )
      throw new HubSubjectClassificationRequiredError()
    return at
  }
  assertCurrent()
  try {
    const result = await db.transaction(async (tx) => {
      const budget = async () => {
        const remaining = Math.max(
          1,
          Math.floor(
            Math.min(
              Date.parse(current.validUntil),
              additionalWindow ? Date.parse(additionalWindow.validUntil) : Infinity,
            ) - assertCurrent(),
          ),
        )
        await tx.execute(
          sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
        )
        assertCurrent()
      }
      await budget()
      const additional =
        typeof additionalSubjects === 'function' ? await additionalSubjects(tx) : additionalSubjects
      assertCurrent()
      const subjects = [
        subject,
        ...additional.map((value) => HubSubjectSnapshotSchema.parse(value)),
      ]
      const unique = new Map<string, HubSubjectSnapshot>()
      for (const value of subjects) {
        const key = `${value.subjectKind}:${value.subjectId}`,
          previous = unique.get(key)
        if (previous && !sameHubSubject(previous, value))
          throw new HubSubjectClassificationRequiredError()
        unique.set(key, value)
      }
      const ordered = [...unique.values()].sort((a, b) =>
        `${a.subjectKind}:${a.subjectId}`.localeCompare(`${b.subjectKind}:${b.subjectId}`),
      )
      for (const entry of ordered) {
        await budget()
        const identity = hubSubjectStorageIdentity(entry)
        await lockLearningSubject(tx, identity)
        await budget()
        await assertLearningSubjectOpen(tx, identity)
      }
      assertCurrent()
      const result = await work({ tx, subject, assertCurrent, budget })
      assertCurrent()
      return result
    })
    assertCurrent()
    return result
  } catch (error) {
    if (error instanceof DomainError) throw error
    throw new HubGeneralStorageUnavailableError()
  }
}

function subjectHash(subject: HubSubjectSnapshot) {
  return sha256Hex(canonicalJson(subject))
}
export async function readGeneralContentSubject(
  tx: GeneralHubTransaction,
  target: HubGeneralTarget,
): Promise<HubSubjectSnapshot | null> {
  const [row] = await tx
    .select()
    .from(generalContentSubjects)
    .where(
      and(
        eq(generalContentSubjects.targetKind, target.kind),
        eq(generalContentSubjects.targetId, target.id),
      ),
    )
  const general = row
    ? HubSubjectSnapshotSchema.parse({
        subjectKind: row.subjectKind,
        subjectId: row.subjectId,
        creatorAccountSnapshotId: row.creatorAccountSnapshotId,
        ...(row.creatorAccountSnapshotId === null ? { provenance: row.subjectProvenance } : {}),
        subjectCreatedAt: row.subjectCreatedAt,
      })
    : null
  if (row && general && row.subjectHash !== subjectHash(general))
    throw new HubSubjectClassificationRequiredError()
  if (target.kind !== 'thread') return general
  const [published] = await tx
    .select()
    .from(learningPublicationSubjects)
    .where(
      and(
        eq(learningPublicationSubjects.targetKind, 'thread'),
        eq(learningPublicationSubjects.targetId, target.id),
      ),
    )
  const publication = published
    ? HubSubjectSnapshotSchema.parse({
        subjectKind: published.subjectKind,
        subjectId: published.subjectId,
        creatorAccountSnapshotId: published.creatorAccountSnapshotId,
        ...(published.creatorAccountSnapshotId === null
          ? { provenance: published.subjectProvenance }
          : {}),
        subjectCreatedAt: published.learnerProfileCreatedAt,
      })
    : null
  if (general && publication && !sameHubSubject(general, publication))
    throw new HubSubjectClassificationRequiredError()
  return general ?? publication
}
export async function requireGeneralContentSubject(
  tx: GeneralHubTransaction,
  target: HubGeneralTarget,
  expected?: HubSubjectSnapshot,
) {
  const subject = await readGeneralContentSubject(tx, target)
  if (!subject || (expected && !sameHubSubject(subject, expected)))
    throw new HubSubjectClassificationRequiredError()
  return subject
}
export async function recordGeneralContentSubject(
  scope: GeneralHubWork,
  target: HubGeneralTarget,
  at: Date,
) {
  scope.assertCurrent()
  await scope.tx.insert(generalContentSubjects).values({
    ...scope.subject,
    subjectProvenance:
      scope.subject.creatorAccountSnapshotId === null ? scope.subject.provenance : null,
    targetKind: target.kind,
    targetId: target.id,
    subjectHash: subjectHash(scope.subject),
    acceptedAt: at,
  })
  scope.assertCurrent()
}

/**
 * Achados 1 e 2 do Hub: o vínculo do tópico do Estúdio livre ou da oficina com quem publicou, na
 * MESMA transação que cria o tópico (a sessão foi qualificada no serviço). Repetir não duplica.
 */
export async function recordPublicationGeneralSubject(
  tx: Pick<GeneralHubTransaction, 'insert'>,
  subject: HubSubjectSnapshot,
  threadId: string,
  at: Date,
) {
  await tx
    .insert(generalContentSubjects)
    .values({
      ...subject,
      targetKind: 'thread',
      targetId: threadId,
      subjectHash: subjectHash(subject),
      acceptedAt: at,
    })
    .onConflictDoNothing()
}

/** Predicado de propriedade antes de LIMIT; nunca compara somente a chave física. */
export function generalSubjectPredicate(
  kind: HubGeneralTarget['kind'],
  id: SQL,
  subject: HubSubjectSnapshot,
): SQL {
  const provenance =
    subject.creatorAccountSnapshotId === null ? JSON.stringify(subject.provenance) : null
  const general = sql`exists(select 1 from hub.general_content_subjects gs where gs.target_kind=${kind} and gs.target_id=${id} and gs.subject_kind=${subject.subjectKind} and gs.subject_id=${subject.subjectId}::uuid and gs.creator_account_snapshot_id is not distinct from ${subject.creatorAccountSnapshotId}::uuid and gs.subject_provenance is not distinct from ${provenance}::jsonb and gs.subject_created_at is not distinct from ${subject.subjectCreatedAt})`
  if (kind !== 'thread') return general
  const publication = sql`exists(select 1 from hub.learning_publication_subjects ps where ps.target_kind='thread' and ps.target_id=${id} and ps.subject_kind=${subject.subjectKind} and ps.subject_id=${subject.subjectId}::uuid and ps.creator_account_snapshot_id is not distinct from ${subject.creatorAccountSnapshotId}::uuid and ps.subject_provenance is not distinct from ${provenance}::jsonb and ps.learner_profile_created_at is not distinct from ${subject.subjectCreatedAt})`
  // Se dois bindings existem, ambos têm de apontar para o sujeito esperado.
  return sql`((${general}) or (${publication})) and not exists(select 1 from hub.general_content_subjects gs where gs.target_kind='thread' and gs.target_id=${id} and not(gs.subject_kind=${subject.subjectKind} and gs.subject_id=${subject.subjectId}::uuid and gs.creator_account_snapshot_id is not distinct from ${subject.creatorAccountSnapshotId}::uuid and gs.subject_provenance is not distinct from ${provenance}::jsonb and gs.subject_created_at is not distinct from ${subject.subjectCreatedAt})) and not exists(select 1 from hub.learning_publication_subjects ps where ps.target_kind='thread' and ps.target_id=${id} and not(ps.subject_kind=${subject.subjectKind} and ps.subject_id=${subject.subjectId}::uuid and ps.creator_account_snapshot_id is not distinct from ${subject.creatorAccountSnapshotId}::uuid and ps.subject_provenance is not distinct from ${provenance}::jsonb and ps.learner_profile_created_at is not distinct from ${subject.subjectCreatedAt}))`
}
export async function projectGeneralSubjects<
  T extends { id: string; authorId: string; authorAccountId: string | null },
>(
  store: Pick<GeneralHubTransaction, 'select'>,
  kind: HubGeneralTarget['kind'],
  rows: T[],
  beforeSql: () => Promise<void> = async () => {},
): Promise<(T & { authorSubject: HubSubjectSnapshot | null })[]> {
  if (!rows.length) return []
  const ids = rows.map((row) => row.id)
  await beforeSql()
  const general = await store
    .select()
    .from(generalContentSubjects)
    .where(
      and(
        eq(generalContentSubjects.targetKind, kind),
        inArray(generalContentSubjects.targetId, ids),
      ),
    )
  if (kind === 'thread') await beforeSql()
  const publications =
    kind === 'thread'
      ? await store
          .select()
          .from(learningPublicationSubjects)
          .where(
            and(
              eq(learningPublicationSubjects.targetKind, 'thread'),
              inArray(learningPublicationSubjects.targetId, ids),
            ),
          )
      : []
  const bindings = new Map<string, HubSubjectSnapshot>()
  for (const row of general) {
    const subject = HubSubjectSnapshotSchema.parse({
      subjectKind: row.subjectKind,
      subjectId: row.subjectId,
      creatorAccountSnapshotId: row.creatorAccountSnapshotId,
      ...(row.creatorAccountSnapshotId === null ? { provenance: row.subjectProvenance } : {}),
      subjectCreatedAt: row.subjectCreatedAt,
    })
    if (row.subjectHash !== subjectHash(subject)) throw new HubSubjectClassificationRequiredError()
    bindings.set(row.targetId, subject)
  }
  for (const row of publications) {
    const subject = HubSubjectSnapshotSchema.parse({
        subjectKind: row.subjectKind,
        subjectId: row.subjectId,
        creatorAccountSnapshotId: row.creatorAccountSnapshotId,
        ...(row.creatorAccountSnapshotId === null ? { provenance: row.subjectProvenance } : {}),
        subjectCreatedAt: row.learnerProfileCreatedAt,
      }),
      previous = bindings.get(row.targetId)
    if (previous && !sameHubSubject(previous, subject))
      throw new HubSubjectClassificationRequiredError()
    bindings.set(row.targetId, subject)
  }
  return rows.map((row) => {
    const authorSubject = bindings.get(row.id) ?? null
    if (
      authorSubject &&
      (row.authorId !== authorSubject.subjectId ||
        row.authorAccountId !== authorSubject.creatorAccountSnapshotId)
    )
      throw new HubSubjectClassificationRequiredError()
    return { ...row, authorSubject }
  })
}

/** Edição preserva a permissão histórica da equipe, mas o alvo continua factual e cercado. */
export function withGeneralContentEdit<T>(
  db: Database,
  context: HubActorIdentityContext | undefined,
  target: HubGeneralTarget,
  work: (scope: GeneralHubWork, binding: HubSubjectSnapshot) => Promise<T>,
): Promise<T> {
  const current = assertHubSubjectUser(context).context
  return withGeneralHubOperation(
    db,
    current,
    undefined,
    async (scope) => {
      const binding = await requireGeneralContentSubject(scope.tx, target)
      if (
        !sameHubSubject(scope.subject, binding) &&
        !(
          current.kind === 'adult_account' &&
          ['admin', 'superadmin', 'staff'].includes(current.currentRole)
        )
      )
        throw new HubSubjectClassificationRequiredError()
      return work(scope, binding)
    },
    async (tx) => [await requireGeneralContentSubject(tx, target)],
  )
}
