import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { and, eq, gt, sql } from 'drizzle-orm'
import type {
  CreationCutSkipEntry,
  CreationCutSkipReason,
} from '../../../domain/creations/creation-source-cut'
import type { CreationHistoryContext, CreationHistoryTransaction } from './creation-history-context'
import { subjectSkipOn } from './creation-history-import-skips'
import { creationSourceCutItems as items } from './creation-source-cut.schema'

const PAGE = 1000

/**
 * Virada, lote V7a: os pulados do selo. Cada item atual do corte ganha o sujeito pela chave
 * física (público `adult` é a conta, o resto é perfil) e o motivo pela régua da importação
 * (`subjectSkipOn`: cercado, apagado, escola, origem em conflito, o mesmo UUID, nativo canônico
 * ou sem a origem `creations`). O item de sujeito pulado entra no livro do selo com o motivo; a
 * chave pendente de sujeito ATIVO conta em `activeUnresolved` (o selo recusa). Nada é descartado
 * calado. Só lê; quem chama já está na transação do selo (ou da prévia).
 */
export async function readCreationCutSkipsInTransaction(
  tx: CreationHistoryTransaction,
  current: Pick<CreationHistoryContext, 'beforeSql'>,
  cutId: string,
): Promise<{ entries: CreationCutSkipEntry[]; activeUnresolved: number; items: number }> {
  const rows: {
    keyHash: string
    itemHash: string
    userId: string
    physicalAudience: 'adult' | 'kids'
    classification: 'anchored' | 'needs_resolution'
  }[] = []
  let after: string | null = null
  while (true) {
    await current.beforeSql(tx)
    const page = await tx
      .select({
        keyHash: items.keyHash,
        itemHash: items.itemHash,
        userId: items.userId,
        physicalAudience: items.physicalAudience,
        classification: items.classification,
      })
      .from(items)
      .where(
        and(
          eq(items.cutId, cutId),
          eq(items.isCurrent, true),
          after ? gt(items.keyHash, after) : sql`true`,
        ),
      )
      .orderBy(items.keyHash)
      .limit(PAGE)
    rows.push(...page)
    if (page.length < PAGE) break
    after = page.at(-1)?.keyHash ?? null
  }
  const reasons = new Map<string, CreationCutSkipReason | null>()
  const entries: CreationCutSkipEntry[] = []
  let activeUnresolved = 0
  for (const row of rows) {
    const subject: LearningSubject =
      row.physicalAudience === 'adult'
        ? { kind: 'adult_account', accountId: row.userId }
        : { kind: 'learner_profile', profileId: row.userId }
    const key = `${subject.kind}:${row.userId}`
    let reason = reasons.get(key)
    if (reason === undefined) {
      reason = await subjectSkipOn(tx, subject, () => current.beforeSql(tx))
      reasons.set(key, reason)
    }
    if (reason)
      entries.push({
        keyHash: row.keyHash,
        itemHash: row.itemHash,
        subjectKind: subject.kind,
        subjectId: row.userId,
        reason,
        classification: row.classification,
      })
    else if (row.classification === 'needs_resolution') activeUnresolved++
  }
  return { entries, activeUnresolved, items: rows.length }
}
