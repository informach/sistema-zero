import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, getTableColumns } from 'drizzle-orm'
import type { CertificateRecord } from '../../../domain/certificate/certificate'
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
