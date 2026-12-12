import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { learningPresentationAudience } from '@sistemazero/core/learning-identity'
import { and, desc, eq, isNull, or, sql } from 'drizzle-orm'
import { CourseNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { courseInLearningSpace } from '../../../domain/learning/learning-space'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import {
  type IssueLearningCertificate,
  LearningCertificateCursorSchema,
  type LearningCertificateRepository,
} from '../../../domain/ports/learning-certificate-repository.port'
import {
  certificateReadColumns,
  insertCertificateFact,
  learningCertificateRecord,
  readCertificateFact,
} from './certificate-store'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { certificatesIssued, courses } from './schema'

/** Persistência por sujeito qualificado; elegibilidade e identidade confirmada são verificadas antes da nova emissão. */
export class DrizzleLearningCertificateRepository implements LearningCertificateRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async byId(context: LearningStorageContext, certificateInput: string) {
    const certificateId = IdentityUuidSchema.parse(certificateInput)
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const owner = learningSubjectCoordinates(identity),
        [row] = await tx
          .select(certificateReadColumns)
          .from(certificatesIssued)
          .leftJoin(courses, eq(courses.id, certificatesIssued.courseId))
          .where(
            and(
              eq(certificatesIssued.id, certificateId),
              eq(certificatesIssued.userId, owner.userId),
              or(
                eq(certificatesIssued.subjectKind, identity.kind),
                isNull(certificatesIssued.subjectKind),
              ),
            ),
          )
          .limit(1)
      if (!row) return null
      if (row.subjectKind === null) throw new LearningSubjectClassificationRequiredError()
      return learningCertificateRecord(row, identity)
    })
  }

  async list(
    context: LearningStorageContext,
    input: { after?: { issuedAt: string; id: string } } = {},
  ) {
    const after = input.after ? LearningCertificateCursorSchema.parse(input.after) : null
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const owner = learningSubjectCoordinates(identity),
        rows = await tx
          .select({
            ...certificateReadColumns,
            cursorIssuedAt: sql<string>`to_char(${certificatesIssued.issuedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(certificatesIssued)
          .leftJoin(courses, eq(courses.id, certificatesIssued.courseId))
          .where(
            and(
              eq(certificatesIssued.userId, owner.userId),
              eq(certificatesIssued.subjectKind, identity.kind),
              after
                ? sql`(${certificatesIssued.issuedAt},${certificatesIssued.id}) < (${after.issuedAt}::timestamptz,${after.id}::uuid)`
                : undefined,
            ),
          )
          .orderBy(desc(certificatesIssued.issuedAt), desc(certificatesIssued.id))
          .limit(101),
        legacy = await tx
          .select({ id: certificatesIssued.id })
          .from(certificatesIssued)
          .where(
            and(
              eq(certificatesIssued.userId, owner.userId),
              isNull(certificatesIssued.subjectKind),
            ),
          )
          .limit(1),
        page = rows.slice(0, 100),
        last = page.at(-1)
      return {
        certificates: page.map((row) => learningCertificateRecord(row, identity)),
        nextCursor:
          rows.length > 100 && last ? { issuedAt: last.cursorIssuedAt, id: last.id } : null,
        legacyState: legacy.length ? ('classification_pending' as const) : ('known' as const),
      }
    })
  }

  async find(context: LearningStorageContext, courseId: string) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const owner = learningSubjectCoordinates(identity),
        row = await readCertificateFact(tx, owner.userId, courseId, identity)
      return row ? learningCertificateRecord(row, identity) : null
    })
  }

  async issue(context: LearningStorageContext, input: IssueLearningCertificate) {
    const command = structuredClone(input)
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, identity, at) => {
      const owner = learningSubjectCoordinates(identity),
        existing = await readCertificateFact(tx, owner.userId, command.courseId, identity)
      if (existing) return learningCertificateRecord(existing, identity)
      if (!command.studentName.trim() || !Number.isFinite(command.completedAt.getTime()))
        throw new ValidationError('Nome ou data de conclusão inválidos para o certificado.')
      const [course] = await tx
        .select()
        .from(courses)
        .where(eq(courses.id, command.courseId))
        .for('share')
      if (!course) throw new CourseNotFoundError()
      if (!courseInLearningSpace(course, identity.kind, learningPresentationAudience(context)))
        throw new ForbiddenError('Este curso não pertence a este espaço de aprendizagem.')
      if (command.completedAt.getTime() > at.getTime())
        throw new ValidationError('A conclusão não pode estar no futuro.')
      await insertCertificateFact(tx, {
        id: command.id,
        ...owner,
        subjectKind: identity.kind,
        courseId: course.id,
        courseRef: course.slug,
        courseTitle: course.title,
        workloadHours: course.workloadHours,
        studentName: command.studentName.trim(),
        serial: command.serial,
        completedAt: command.completedAt,
        issuedAt: at,
        revokedAt: null,
      })
      const row = await readCertificateFact(tx, owner.userId, command.courseId, identity)
      if (!row) throw new LearningConflictError()
      return learningCertificateRecord(row, identity)
    })
  }
}
