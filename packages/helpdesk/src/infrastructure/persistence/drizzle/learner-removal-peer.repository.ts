import {
  type LearnerRemovalPeerReceipt,
  type LearnerRemovalPeerRequest,
  LearnerRemovalPeerRequestSchema,
  learnerRemovalPeerReceiptHash,
} from '@sistemazero/core/account-removal/learner'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, type SQL, sql } from 'drizzle-orm'
import {
  LearnerRemovalPeerConflictError,
  LearnerRemovalPurposeUnavailableError,
} from '../../../domain/learner-removal-errors'
import type { Database } from './db'
import { learnerRemovalPeerReceipts, protectedHubReports, tickets } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** A versão da regra do que este par apaga. Mudou a lista, muda a versão. */
export const HELPDESK_LEARNER_POLICY = 'helpdesk-learner-v2'

async function count(tx: Tx, query: SQL) {
  const [row] = await tx.execute<{ count: number }>(
    sql`with changed as(${query}) select count(*)::int as count from changed`,
  )
  return row?.count ?? 0
}

/**
 * Par helpdesk da exclusão definitiva do perfil da criança. Os relatos da criança ao atendimento
 * somem (o chamado leva as mensagens, as notas, os comandos e o resto em cascata). Ficam, sem
 * apagar, as denúncias: o relato de segurança e a denúncia de conteúdo do Mural (P1-14, decisão
 * de 06/12/2026), contados em `held`. Também fica o chamado de um adulto sobre a criança: é do
 * adulto.
 */
export class DrizzleLearnerRemovalPeerRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async purge(
    input: LearnerRemovalPeerRequest,
    window: { validUntil: number; assertCurrent: () => number },
  ): Promise<LearnerRemovalPeerReceipt> {
    const command = LearnerRemovalPeerRequestSchema.parse(input)
    if (command.namespace !== 'helpdesk') throw new LearnerRemovalPeerConflictError()
    const P = command.target.profileId,
      requestHash = sha256Hex(
        JSON.stringify({ purpose: 'learner_removal_peer_request_v1', command }),
      )
    return this.db.transaction(async (tx) => {
      const budget = async () => {
        const remaining = window.validUntil - window.assertCurrent()
        if (remaining <= 0) throw new LearnerRemovalPurposeUnavailableError()
        await tx.execute(
          sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
        )
      }
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`learner-removal-peer:${command.operationId}`},0))`,
      )
      await budget()
      const [replay] = await tx
        .select()
        .from(learnerRemovalPeerReceipts)
        .where(eq(learnerRemovalPeerReceipts.operationId, command.operationId))
      if (replay) {
        if (replay.requestHash !== requestHash || replay.profileId !== P)
          throw new LearnerRemovalPeerConflictError()
        return replay.receipt
      }
      const fromChild = sql`requester_kind='learner_profile' and requester_profile_id=${P}::uuid`
      const evidence = sql`(purpose='safety' or id in (select ticket_id from ${protectedHubReports}))`
      const held: Record<string, number> = {}
      await budget()
      held.safety_reports = await count(
        tx,
        sql`select 1 from ${tickets} where (${fromChild} and ${evidence}) or id in (
          select ticket_id from ${protectedHubReports}
          where evidence->'reporter'->>'subjectKind'='learner_profile'
            and (evidence->'reporter'->>'subjectId')::uuid=${P}::uuid
        )`,
      )
      await budget()
      held.adult_tickets_about_profile = await count(
        tx,
        sql`select 1 from ${tickets} where subject_kind='profile' and subject_id=${P}::uuid and requester_kind='adult_account'`,
      )
      await budget()
      const deleted = {
        tickets: await count(
          tx,
          sql`delete from ${tickets} where ${fromChild} and not ${evidence} returning 1`,
        ),
      }
      const now = this.clock()
      const positive = (counts: Record<string, number>) =>
        Object.fromEntries(Object.entries(counts).filter(([, value]) => value > 0))
      const base = {
        namespace: 'helpdesk' as const,
        operationId: command.operationId,
        target: command.target,
        state: 'peer_purged' as const,
        purposeHash: command.expectedPurposeHash,
        policy: HELPDESK_LEARNER_POLICY,
        completedAt: now.toISOString(),
        deleted: positive(deleted),
        queued: {},
        retained: {},
        held: positive(held),
      }
      const receipt: LearnerRemovalPeerReceipt = {
        ...base,
        receiptHash: learnerRemovalPeerReceiptHash(base),
      }
      await budget()
      await tx.insert(learnerRemovalPeerReceipts).values({
        operationId: command.operationId,
        profileId: P,
        requestHash,
        receipt,
        completedAt: now,
      })
      window.assertCurrent()
      return receipt
    })
  }
}
