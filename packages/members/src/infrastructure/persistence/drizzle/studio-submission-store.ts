import { isLessonCopySnapshot, isPintaLessonDelivery } from '@sistemazero/core/learning'
import { and, eq, gt, inArray, isNull, sql } from 'drizzle-orm'
import { gallerySubmissionReceipt } from '../../../domain/learning/gallery-receipt'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type {
  StudioSubmissionDetail,
  StudioSubmissionRecord,
  StudioSubmissionState,
  StudioSubmissionWriteResult,
} from '../../../domain/ports/studio-submission-repository.port'
import type { Database } from './db'
import type { LessonFactOwner } from './learning-subject-coordinates'
import { upsertLessonFact } from './lesson-fact-key-transition'
import { galleryCopyAttempts, lessonBlocks, lessonEvidence, studioSubmissions } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

export interface SubmissionReceiptMetadata {
  message: string | null
  messageSpoken: boolean
  contentFingerprint: string | null
}

/** Caller qualifies subject/lesson/window and holds subject+block locks. */
export async function writeStudioSubmission(
  tx: Transaction,
  submission: StudioSubmissionRecord & { accountId: string },
  options: { revision?: string; galleryRequestId?: string } | undefined,
  evidence: { id: string; metadata: SubmissionReceiptMetadata | null },
  clock: () => Date,
): Promise<StudioSubmissionWriteResult> {
  // Reenvio = último vence: atualiza projeto + data + recado, preservando a linha (e o id).
  // ⚠️ As colunas da antiga auto-correção (`score/results/checked_at/passed_at`) não são
  // escritas nem lidas desde 18/10/2026: ficam com o que já existia.
  const values = {
    ...submission,
    message: submission.message ?? null,
    messageSpoken: submission.messageSpoken ?? false,
    contentFingerprint: submission.contentFingerprint ?? null,
  }

  // ⭐ Backup de 1 passo: o SET do ON CONFLICT copia o projeto/data que estavam
  // na linha para `previous_*` ANTES de sobrescrever. Referenciar a COLUNA DA
  // TABELA dentro do SET lê o valor ANTIGO da linha (≠ `excluded.*`, que é o
  // valor proposto) — é o que torna a cópia atômica, sem SELECT prévio. O
  // INSERT novo deixa `previous_*` null (nunca houve reenvio).
  const previousBackupSet = {
    previousProject: sql`${studioSubmissions.project}`,
    previousSubmittedAt: sql`${studioSubmissions.submittedAt}`,
  }
  const rows = await tx
    .select({ project: studioSubmissions.project, submittedAt: studioSubmissions.submittedAt })
    .from(studioSubmissions)
    .where(
      and(
        eq(studioSubmissions.subjectKind, submission.subjectKind),
        eq(studioSubmissions.userId, submission.userId),
        eq(studioSubmissions.blockId, submission.blockId),
      ),
    )
    .limit(1)

  if (isPintaLessonDelivery(rows[0]?.project) && !isPintaLessonDelivery(submission.project))
    throw new LearningConflictError()
  if (options?.galleryRequestId) {
    const latest = rows[0],
      current = latest?.project
    if (latest && isLessonCopySnapshot(current) && current.requestId === options.galleryRequestId)
      return { duplicateGallery: true as const, receipt: gallerySubmissionReceipt(latest) }
    const [alreadySubmitted] = await tx
      .select({ id: lessonEvidence.id })
      .from(lessonEvidence)
      .where(
        and(
          eq(lessonEvidence.subjectKind, submission.subjectKind),
          eq(lessonEvidence.userId, submission.userId),
          eq(lessonEvidence.blockId, submission.blockId),
          sql`${lessonEvidence.payload}->'project'->>'requestId' = ${options.galleryRequestId}`,
        ),
      )
      .limit(1)
    if (alreadySubmitted) throw new LearningConflictError()
  }
  // The same owner lock fences cleanup. Retain the exact registered generation
  // in this transaction, so an uncertain response cannot lose its accepted files.
  if (isLessonCopySnapshot(submission.project) && submission.project.copyGeneration) {
    const now = clock()
    const retained = await tx
      .update(galleryCopyAttempts)
      .set({ retainedAt: now })
      .where(
        and(
          eq(galleryCopyAttempts.generation, submission.project.copyGeneration),
          eq(galleryCopyAttempts.subjectKind, submission.subjectKind),
          eq(galleryCopyAttempts.userId, submission.userId),
          eq(galleryCopyAttempts.accountId, submission.accountId),
          eq(galleryCopyAttempts.blockId, submission.blockId),
          sql`${galleryCopyAttempts.snapshot} = ${JSON.stringify(submission.project)}::jsonb`,
          isNull(galleryCopyAttempts.retiredAt),
          gt(galleryCopyAttempts.expiresAt, now),
        ),
      )
      .returning({ generation: galleryCopyAttempts.generation })
    if (!retained.length) throw new LearningConflictError()
  }
  const [block] = await tx
    .select()
    .from(lessonBlocks)
    .where(eq(lessonBlocks.id, submission.blockId))
    .for('share')
  if (
    options?.revision &&
    (!block || block.archivedAt || block.contentRevision !== options.revision)
  )
    throw new LearningConflictError()
  if (block) {
    const insertedEvidence = await tx
      .insert(lessonEvidence)
      .values({
        id: evidence.id,
        userId: submission.userId,
        subjectKind: submission.subjectKind,
        accountId: submission.accountId,
        lessonId: block.lessonId,
        blockId: block.id,
        kind: 'studio',
        revision: block.contentRevision,
        createdAt: submission.submittedAt,
        payload: {
          project: submission.project,
          definition: block.content,
          ...(evidence.metadata ? { receipt: evidence.metadata } : {}),
        },
      })
      .onConflictDoNothing({ target: lessonEvidence.id })
      .returning({ id: lessonEvidence.id })
    if (!insertedEvidence.length) throw new LearningConflictError()
  }

  await upsertLessonFact(tx, (fact) =>
    fact
      .insert(studioSubmissions)
      .values(values)
      .onConflictDoUpdate({
        target: [
          studioSubmissions.subjectKind,
          studioSubmissions.userId,
          studioSubmissions.blockId,
        ],
        set: {
          ...previousBackupSet,
          project: values.project,
          submittedAt: values.submittedAt,
          message: values.message,
          messageSpoken: values.messageSpoken,
          contentFingerprint: values.contentFingerprint,
        },
      }),
  )
}

/** No payload or historical owner IDs are needed by the section gate. */
export async function readSubmissionStates(
  store: Pick<Database, 'select'>,
  /** Sem `subjectKind`, lê as do UUID inteiro (caminhos antigos e leituras da equipe). */
  owner: { userId: string; subjectKind?: LessonFactOwner['subjectKind'] },
  scope: { kind: 'lesson'; lessonId: string } | { kind: 'blocks'; blockIds: string[] },
): Promise<Map<string, StudioSubmissionState>> {
  if (scope.kind === 'blocks' && scope.blockIds.length === 0) return new Map()
  const rows = await store
    .select({
      blockId: studioSubmissions.blockId,
      submittedAt: studioSubmissions.submittedAt,
      reviewedAt: studioSubmissions.reviewedAt,
      contentFingerprint: studioSubmissions.contentFingerprint,
    })
    .from(studioSubmissions)
    .where(
      and(
        owner.subjectKind ? eq(studioSubmissions.subjectKind, owner.subjectKind) : undefined,
        eq(studioSubmissions.userId, owner.userId),
        scope.kind === 'lesson'
          ? eq(studioSubmissions.lessonId, scope.lessonId)
          : inArray(studioSubmissions.blockId, scope.blockIds),
      ),
    )
  const map = new Map<string, StudioSubmissionState>()
  for (const r of rows) {
    map.set(r.blockId, {
      submittedAt: r.submittedAt,
      reviewedAt: r.reviewedAt ?? null,
      contentFingerprint: r.contentFingerprint ?? null,
    })
  }
  return map
}

/** Canonical execution supplies lesson scope; legacy reporting keeps its original query. */
export async function readSubmissionDetail(
  store: Pick<Database, 'select'>,
  /** Sem `subjectKind`, lê as do UUID inteiro (caminhos antigos e leituras da equipe). */
  owner: { userId: string; subjectKind?: LessonFactOwner['subjectKind'] },
  blockId: string,
  scope: { kind: 'lesson'; lessonId: string } | { kind: 'legacy' },
): Promise<StudioSubmissionDetail | null> {
  const rows = await store
    .select({
      project: studioSubmissions.project,
      submittedAt: studioSubmissions.submittedAt,
      message: studioSubmissions.message,
      messageSpoken: studioSubmissions.messageSpoken,
      reviewedAt: studioSubmissions.reviewedAt,
      // ⚠️ SÓ o timestamp da versão anterior — o jsonb `previous_project` fica de
      // fora de propósito: este detalhe alimenta também o seed do aluno e o
      // carryover (projetos de até 1,5M chars; dois jsonb dobrariam o payload).
      previousSubmittedAt: studioSubmissions.previousSubmittedAt,
    })
    .from(studioSubmissions)
    .where(
      and(
        owner.subjectKind ? eq(studioSubmissions.subjectKind, owner.subjectKind) : undefined,
        eq(studioSubmissions.userId, owner.userId),
        eq(studioSubmissions.blockId, blockId),
        scope.kind === 'lesson' ? eq(studioSubmissions.lessonId, scope.lessonId) : undefined,
      ),
    )
    .limit(1)
  const row = rows[0]
  if (!row) return null
  return {
    project: row.project,
    submittedAt: row.submittedAt,
    message: row.message ?? null,
    messageSpoken: row.messageSpoken,
    reviewedAt: row.reviewedAt ?? null,
    previousSubmittedAt: row.previousSubmittedAt ?? null,
  }
}
