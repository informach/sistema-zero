import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { SystemTeamConversationTargetReader } from '../../../domain/ports/system-team-conversation-target-reader.port'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { readInstitutionalSubjectOn } from './institutional-subject-origin'
import {
  canonicalLearnerProfiles,
  courses,
  learningConversations,
  learningLessonSubjects,
  lessons,
  studioSubmissions,
} from './schema'
import { isSchoolOwnedHelpConversation } from './school-owned-help-conversation'
import { withSystemTeamConversationPurpose } from './system-team-conversation-context'

type Conversation = typeof learningConversations.$inferSelect
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Current own staff/source context is mandatory. The binding qualifies storage, not the requested UUID. */
export async function readQualifiedConversationSubmissionTarget(
  tx: Transaction,
  userId: string,
  blockId: string,
) {
  // Jornada única (0244): o vínculo é o do mesmo tipo de sujeito da entrega. Duas entregas do
  // mesmo UUID no bloco (conta e perfil) não se resolvem só pelo UUID: recusa, sem escolher.
  const rows = await tx
    .select({
      submission: studioSubmissions,
      binding: learningLessonSubjects,
      lesson: lessons,
      course: courses,
    })
    .from(studioSubmissions)
    .leftJoin(
      learningLessonSubjects,
      and(
        eq(learningLessonSubjects.subjectKind, studioSubmissions.subjectKind),
        eq(learningLessonSubjects.subjectId, studioSubmissions.userId),
        eq(learningLessonSubjects.lessonId, studioSubmissions.lessonId),
      ),
    )
    .innerJoin(lessons, eq(lessons.id, studioSubmissions.lessonId))
    .innerJoin(courses, eq(courses.id, studioSubmissions.courseId))
    .where(and(eq(studioSubmissions.userId, userId), eq(studioSubmissions.blockId, blockId)))
    .limit(2)
  if (rows.length > 1) throw new LearningConflictError()
  const [row] = rows
  if (!row) throw new ContentNotFoundError('Entrega não encontrada.')
  const { binding, submission, lesson, course } = row
  // Revisão do C2b: a entrega sem a conta (linha antiga, de antes da coluna) com um vínculo de conta
  // concreta pede a classificação, que preenche a conta pelo vínculo. A continuidade (7e8323c82f)
  // tirou essa guarda para aceitar o NULL da origem institucional, mas esse NULL tem o vínculo
  // também NULL e segue para a conferência institucional abaixo.
  if (!binding || (submission.accountId === null && binding.creatorAccountSnapshotId !== null))
    throw new LearningSubjectClassificationRequiredError()
  if (
    binding.creatorAccountSnapshotId !== submission.accountId ||
    lesson.courseId !== submission.courseId ||
    (binding.subjectKind === 'adult_account' &&
      binding.creatorAccountSnapshotId !== binding.subjectId)
  )
    throw new LearningConflictError()
  const subject = await qualifiedSubject(
    tx,
    binding.subjectKind,
    binding.subjectId,
    binding.creatorAccountSnapshotId,
  )
  return {
    target: {
      subject,
      scope: {
        audience: subject.kind === 'learner_profile' ? ('kids' as const) : course.audience,
        scopeKey: 'profile',
      },
    },
    identity:
      subject.kind === 'learner_profile'
        ? binding.creatorAccountSnapshotId === null
          ? (await readInstitutionalSubjectOn(tx, binding.subjectId)).identity
          : { ...subject, creatorAccountSnapshotId: binding.creatorAccountSnapshotId }
        : subject,
    metadata: { courseId: course.id, lessonId: lesson.id, title: lesson.title },
  }
}

async function qualifiedSubject(
  tx: Transaction,
  kind: Conversation['subjectKind'],
  id: string,
  creator: string | null,
) {
  const unavailable = () => new ContentNotFoundError('Conversa não encontrada.')
  if (kind === 'adult_account') {
    if (creator !== id || (await isAdultNamespaceClosed(tx, id))) throw unavailable()
    return { kind: 'adult_account' as const, accountId: id }
  }
  const [profile] = await tx
    .select()
    .from(canonicalLearnerProfiles)
    .where(eq(canonicalLearnerProfiles.profileId, id))
  if (!profile || profile.deletedAt || profile.creatorAccountSnapshotId !== creator)
    throw new LearningConflictError()
  if (creator === null) await readInstitutionalSubjectOn(tx, id)
  return { kind: 'learner_profile' as const, profileId: id }
}
const contextQuery = z.strictObject({
  subject: LearningSubjectSchema,
  contextType: z.enum(['studio_submission', 'mural_publication']),
  contextRef: z.string().min(1).max(500),
})

/** Resolves only factual canonical headers; it never materializes a subject from a requested UUID. */
export class DrizzleSystemTeamConversationTargetReader
  implements SystemTeamConversationTargetReader
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private run<T>(
    authority: ResolvedStaffConversationAuthorization,
    work: (tx: Transaction, staffId: string) => Promise<T>,
  ) {
    return withSystemTeamConversationPurpose(
      this.db,
      authority,
      authority.request.action,
      this.clock,
      work,
    )
  }
  bySubmission(
    authority: ResolvedStaffConversationAuthorization,
    input: { userId: string; blockId: string },
  ) {
    const userId = IdentityUuidSchema.parse(input.userId),
      blockId = IdentityUuidSchema.parse(input.blockId)
    return this.run(authority, async (tx) => {
      const { target, metadata } = await readQualifiedConversationSubmissionTarget(
        tx,
        userId,
        blockId,
      )
      return { target, metadata }
    })
  }
  private async target(
    tx: Parameters<Parameters<Database['transaction']>[0]>[0],
    row: Conversation,
  ) {
    const unavailable = () => new ContentNotFoundError('Conversa não encontrada.')
    if (row.scopeKey !== 'profile') throw unavailable()
    // A ajuda da oficina da escola é da escola (F2 da P1-14): a equipe do Sistema Zero não a abre.
    if (await isSchoolOwnedHelpConversation(tx, row.id)) throw unavailable()
    return {
      subject: await qualifiedSubject(
        tx,
        row.subjectKind,
        row.subjectId,
        row.creatorAccountSnapshotId,
      ),
      scope: { audience: row.audience, scopeKey: row.scopeKey },
    }
  }
  byId(authority: ResolvedStaffConversationAuthorization, input: string) {
    const id = IdentityUuidSchema.parse(input)
    return this.run(authority, async (tx) => {
      const [row] = await tx
        .select()
        .from(learningConversations)
        .where(and(eq(learningConversations.id, id), eq(learningConversations.scopeKey, 'profile')))
      if (!row) throw new ContentNotFoundError('Conversa não encontrada.')
      return this.target(tx, row)
    })
  }
  byContext(
    authority: ResolvedStaffConversationAuthorization,
    input: Parameters<SystemTeamConversationTargetReader['byContext']>[1],
  ) {
    const query = contextQuery.parse(input),
      subject = query.subject
    return this.run(authority, async (tx) => {
      const rows = await tx
        .select()
        .from(learningConversations)
        .where(
          and(
            eq(learningConversations.subjectKind, subject.kind),
            eq(
              learningConversations.subjectId,
              subject.kind === 'learner_profile' ? subject.profileId : subject.accountId,
            ),
            eq(learningConversations.scopeKey, 'profile'),
            eq(learningConversations.contextType, query.contextType),
            eq(learningConversations.contextRef, query.contextRef),
          ),
        )
        .limit(2)
      // Ambiguous historical data never selects an arbitrary audience/header.
      if (rows.length > 1) throw new ContentNotFoundError('Conversa não encontrada.')
      const row = rows[0]
      return row ? { id: row.id, target: await this.target(tx, row) } : null
    })
  }
}
