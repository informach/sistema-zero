import { desc, eq } from 'drizzle-orm'
import type { CertificateRecord } from '../../../domain/certificate/certificate'
import type { CertificateRepository } from '../../../domain/ports/certificate-repository.port'
import {
  certificateReadColumns,
  certificateRecord,
  insertCertificateFact,
  readCertificateFact,
} from './certificate-store'
import type { Database } from './db'
import { certificatesIssued, courses } from './schema'

export class DrizzleCertificateRepository implements CertificateRepository {
  constructor(private readonly db: Database) {}

  async findByUserAndCourse(userId: string, courseId: string): Promise<CertificateRecord | null> {
    const row = await readCertificateFact(this.db, userId, courseId)
    return row ? certificateRecord(row) : null
  }

  async insertIfAbsent(record: CertificateRecord): Promise<CertificateRecord> {
    // Idempotente: o UNIQUE (user_id, course_id) garante 1 cert por aluno+curso. Sob
    // corrida o insert perde o conflito (no-op) e a releitura devolve o VIGENTE.
    // ⚠️ O `onConflictDoNothing` cobre SÓ (user_id, course_id). Uma colisão do UNIQUE
    // `serial` (improvável: 16 bytes aleatórios) NÃO é absorvida aqui — ela propaga 23505
    // de propósito, p/ o retry de `IssueCertificateService.insertCertificate` tentar com
    // um serial novo. Não troque o target nem swallow o 23505 do serial.
    await insertCertificateFact(this.db, record)
    const existing = await this.findByUserAndCourse(record.userId, record.courseId)
    // Inserido agora OU já existia — sempre há linha após o insert.
    return existing ?? record
  }

  async findById(id: string): Promise<CertificateRecord | null> {
    const rows = await this.db
      .select(certificateReadColumns)
      .from(certificatesIssued)
      .leftJoin(courses, eq(courses.id, certificatesIssued.courseId))
      .where(eq(certificatesIssued.id, id))
      .limit(1)
    return rows[0] ? certificateRecord(rows[0]) : null
  }

  async listByUser(userId: string): Promise<CertificateRecord[]> {
    const rows = await this.db
      .select(certificateReadColumns)
      .from(certificatesIssued)
      .leftJoin(courses, eq(courses.id, certificatesIssued.courseId))
      .where(eq(certificatesIssued.userId, userId))
      .orderBy(desc(certificatesIssued.issuedAt))
    return rows.map(certificateRecord)
  }

  async revoke(id: string, revokedAt: Date): Promise<void> {
    await this.db.update(certificatesIssued).set({ revokedAt }).where(eq(certificatesIssued.id, id))
  }
}
