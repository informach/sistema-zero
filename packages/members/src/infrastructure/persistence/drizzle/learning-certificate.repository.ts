import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { CourseNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type {
  IssueLearningCertificate,
  LearningCertificate,
  LearningCertificateRepository,
} from '../../../domain/ports/learning-certificate-repository.port'
import {
  type CertificateStorageRow,
  certificateRecord,
  insertCertificateFact,
  readCertificateFact,
} from './certificate-store'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { courses } from './schema'

function projectCertificate(
  row: CertificateStorageRow,
  kind: LearningStorageContext['kind'],
  owner: ReturnType<typeof learningSubjectCoordinates>,
): LearningCertificate {
  if (row.subjectKind === null) throw new LearningSubjectClassificationRequiredError()
  if (row.subjectKind !== kind || row.userId !== owner.userId || row.accountId !== owner.accountId)
    throw new LearningConflictError()
  const record = certificateRecord(row)
  return {
    id: record.id,
    courseId: record.courseId,
    courseRef: record.courseRef,
    serial: record.serial,
    studentName: record.studentName,
    courseTitle: record.courseTitle,
    completedAt: record.completedAt,
    issuedAt: record.issuedAt,
    revokedAt: record.revokedAt,
    workloadHours: record.workloadHours,
  }
}

/** Prepared ownership persistence; issuance eligibility and identity confirmation remain in application. */
export class DrizzleLearningCertificateRepository implements LearningCertificateRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async find(context: LearningStorageContext, courseId: string) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const owner = learningSubjectCoordinates(identity),
        row = await readCertificateFact(tx, owner.userId, courseId)
      return row ? projectCertificate(row, identity.kind, owner) : null
    })
  }

  async issue(context: LearningStorageContext, input: IssueLearningCertificate) {
    const command = structuredClone(input)
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, identity, at) => {
      const owner = learningSubjectCoordinates(identity),
        existing = await readCertificateFact(tx, owner.userId, command.courseId)
      if (existing) return projectCertificate(existing, identity.kind, owner)
      if (!command.studentName.trim() || !Number.isFinite(command.completedAt.getTime()))
        throw new ValidationError('Nome ou data de conclusão inválidos para o certificado.')
      const [course] = await tx
        .select()
        .from(courses)
        .where(eq(courses.id, command.courseId))
        .for('share')
      if (!course) throw new CourseNotFoundError()
      if (
        (identity.kind === 'learner_profile') !==
        (course.audience === 'kids' && course.learner === 'child')
      )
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
      const row = await readCertificateFact(tx, owner.userId, command.courseId)
      if (!row) throw new LearningConflictError()
      return projectCertificate(row, identity.kind, owner)
    })
  }
}
