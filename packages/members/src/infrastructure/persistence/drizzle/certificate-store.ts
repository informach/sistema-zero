import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, getTableColumns, isNotNull, isNull, or } from 'drizzle-orm'
import type { CertificateRecord } from '../../../domain/certificate/certificate'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { LearningCertificate } from '../../../domain/ports/learning-certificate-repository.port'
import type { Database } from './db'
import { institutionalProfileOriginOn } from './institutional-subject-origin'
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
  identity?: LearningStorageIdentity,
) {
  const rows = await store
    .select(certificateReadColumns)
    .from(certificatesIssued)
    .leftJoin(courses, eq(courses.id, certificatesIssued.courseId))
    .where(
      and(
        eq(certificatesIssued.userId, userId),
        eq(certificatesIssued.courseId, courseId),
        identity
          ? or(
              eq(certificatesIssued.subjectKind, identity.kind),
              isNull(certificatesIssued.subjectKind),
            )
          : undefined,
      ),
    )
    .limit(2)
  if (identity) {
    const known = rows.find((row) => row.subjectKind === identity.kind)
    if (known) return known
    if (rows.length) throw new LearningSubjectClassificationRequiredError()
    return null
  }
  if (rows.length > 1) throw new LearningSubjectClassificationRequiredError()
  return rows[0] ?? null
}

/** Conflitos de série/ID permanecem visíveis para a política de repetição qualificada da aplicação. */
export async function insertCertificateFact(
  store: Pick<Database, 'insert' | 'select'>,
  record: CertificateRecord & { subjectKind?: LearningStorageIdentity['kind'] | null },
): Promise<void> {
  const query = store.insert(certificatesIssued).values({
    ...record,
    ...(await institutionalProfileOriginOn(store, record.userId, record.accountId)),
  })
  if (record.subjectKind) {
    await query.onConflictDoNothing({
      target: [
        certificatesIssued.subjectKind,
        certificatesIssued.userId,
        certificatesIssued.courseId,
      ],
      where: isNotNull(certificatesIssued.subjectKind),
    })
  } else {
    await query.onConflictDoNothing({
      target: [certificatesIssued.userId, certificatesIssued.courseId],
      where: isNull(certificatesIssued.subjectKind),
    })
  }
}
