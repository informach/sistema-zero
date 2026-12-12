import { canonicalJson } from '@sistemazero/core/creations'
import { type LearningSubject, learningDeliverySubject } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { ProtectedHubStoredEvidenceSchema } from '@sistemazero/helpdesk-contracts/protected-reports'
import { and, eq, sql } from 'drizzle-orm'
import { ConcurrencyConflictError } from '../../../domain/helpdesk-errors'
import type { ProtectedHubReportRepository } from '../../../domain/ports/protected-hub-report.port'
import { ProtectedHubReportUnavailableError } from '../../../domain/protected-report-errors'
import {
  protectedReporterMatchesSubject,
  protectedRequesterMatchesActor,
} from '../../../domain/ticket/protected-report-subject'
import type { Database } from './db'
import { protectedHubReports, ticketMessages, tickets } from './schema'

type Reader = Pick<Database, 'select'>
export class DrizzleProtectedHubReportRepository implements ProtectedHubReportRepository {
  constructor(private readonly db: Database) {}
  private async safe<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work()
    } catch (error) {
      if (
        error instanceof ConcurrencyConflictError ||
        error instanceof ProtectedHubReportUnavailableError
      )
        throw error
      throw new ProtectedHubReportUnavailableError()
    }
  }
  private async previous(
    tx: Reader,
    r: Parameters<ProtectedHubReportRepository['replay']>[0],
    c: Parameters<ProtectedHubReportRepository['replay']>[1],
    hash: string,
    reporter: LearningSubject,
  ) {
    const [row] = await tx
      .select()
      .from(protectedHubReports)
      .where(
        and(
          eq(protectedHubReports.requesterKind, r.kind),
          eq(protectedHubReports.requesterId, r.id),
          eq(protectedHubReports.operationId, c.operationId),
        ),
      )
      .limit(1)
    if (!row) return false
    if (row.commandHash !== hash)
      throw new ConcurrencyConflictError('A chave já corresponde a outro relato protegido.')
    const evidence = ProtectedHubStoredEvidenceSchema.parse(row.evidence)
    if (
      sha256Hex(canonicalJson(evidence)) !== row.evidenceSha256 ||
      !protectedReporterMatchesSubject(evidence.reporter, reporter)
    )
      throw new ProtectedHubReportUnavailableError()
    return true
  }
  replay(...args: Parameters<ProtectedHubReportRepository['replay']>) {
    return this.safe(() => this.previous(this.db, ...args))
  }
  create(input: Parameters<ProtectedHubReportRepository['create']>[0]) {
    return this.safe(async () => {
      const actor = input.window.source.request.actor
      if (
        !protectedRequesterMatchesActor(input.requester, actor) ||
        canonicalJson(learningDeliverySubject(actor)) !== canonicalJson(input.reporter) ||
        canonicalJson(input.evidence.reporter) !== canonicalJson(input.window.source.reporter) ||
        canonicalJson(input.evidence.evidence) !== canonicalJson(input.window.source.evidence)
      )
        throw new ProtectedHubReportUnavailableError()
      await this.db.transaction(async (tx) => {
        const budget = async () => {
          const remaining = Math.max(1, input.window.validUntil - input.window.assertCurrent())
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          input.window.assertCurrent()
        }
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`protected-hub-report:${input.requester.kind}:${input.requester.id}:${input.command.operationId}`},0))`,
        )
        // O vencedor já aceito é imutável, inclusive se a segunda fonte venceu enquanto aguardava.
        if (
          await this.previous(tx, input.requester, input.command, input.commandHash, input.reporter)
        )
          return
        await budget()
        await tx.insert(tickets).values(input.ticket)
        await budget()
        await tx.insert(ticketMessages).values(input.message)
        await budget()
        const author = input.evidence.evidence.author
        await tx.insert(protectedHubReports).values({
          requesterKind: input.requester.kind,
          requesterId: input.requester.id,
          operationId: input.command.operationId,
          commandHash: input.commandHash,
          ticketId: input.ticket.id,
          evidence: input.evidence,
          evidenceSha256: sha256Hex(canonicalJson(input.evidence)),
          automaticConflicts: author.subjectKind === 'adult_account' ? [author.subjectId] : [],
          createdAt: input.ticket.createdAt,
        })
        input.window.assertCurrent()
      })
    })
  }
}
