import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, getTableColumns } from 'drizzle-orm'
import type { CertificateRecord } from '../../../domain/certificate/certificate'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { LearningCertificate } from '../../../domain/ports/learning-certificate-repository.port'
import type { Database } from './db'
import { certificatesIssued, courses } from './schema'

export type CertificateStorageRow = typeof certificatesIssued.$inferSelect & {
  courseWorkloadHours: number | null
}

/**
 * Leitura com a carga horária do curso ao lado: o certificado anterior à carga horária
 * (`workload_hours` nulo) mostra a carga ATUAL do curso (decisão da dona, 30/11/2026).
 */
export const certificateReadColumns = {
  ...getTableColumns(certificatesIssued),
  courseWorkloadHours: courses.workloadHours,
}

export function certificateRecord(row: CertificateStorageRow): CertificateRecord {
  return {
    id: row.id,
    userId: row.userId,
    accountId: row.accountId,
    courseId: row.courseId,
    courseRef: row.courseRef,
    serial: row.serial,
    studentName: row.studentName,
    courseTitle: row.courseTitle,
    completedAt: row.completedAt,
    issuedAt: row.issuedAt,
    revokedAt: row.revokedAt ?? null,
    workloadHours: row.workloadHours ?? row.courseWorkloadHours ?? null,
  }
}

export function learningCertificateRecord(
  row: CertificateStorageRow,
  identity: LearningStorageIdentity,
): LearningCertificate {
  if (row.subjectKind === null) throw new LearningSubjectClassificationRequiredError()
  const subjectId = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    creator =
      identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId
  if (row.subjectKind !== identity.kind || row.userId !== subjectId || row.accountId !== creator)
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

export async function readCertificateFact(
  store: Pick<Database, 'select'>,
  userId: string,
  courseId: string,
) {
  const [row] = await store
    .select(certificateReadColumns)
    .from(certificatesIssued)
    .leftJoin(courses, eq(courses.id, certificatesIssued.courseId))
    .where(and(eq(certificatesIssued.userId, userId), eq(certificatesIssued.courseId, courseId)))
    .limit(1)
  return row ?? null
}

/** Unique serial/ID conflicts propagate for the application's qualified retry policy. */
export async function insertCertificateFact(
  store: Pick<Database, 'insert'>,
  record: CertificateRecord & { subjectKind?: LearningStorageIdentity['kind'] | null },
): Promise<void> {
  await store
    .insert(certificatesIssued)
    .values(record)
    .onConflictDoNothing({ target: [certificatesIssued.userId, certificatesIssued.courseId] })
}
