import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { canonicalHistoryIdentityRecords } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, or } from 'drizzle-orm'
import {
  CreationHistoryConflictError,
  type CreationHistoryPreview,
  creationHistoryKeyText,
} from '../../../domain/creations/creation-history'
import type {
  CreationHistoryAuthorityInput,
  CreationHistoryPreviewReader,
} from '../../../domain/ports/creation-history-repository.port'
import { withCreationHistoryAuthority } from './creation-history-context'
import {
  readCreationHistoryDecisionRecords,
  readCreationHistoryPlanRecord,
} from './creation-history-records'
import { readCreationHistoryKeys } from './creation-history-source'
import { readCreationSourceState } from './creation-source-control'
import type { Database } from './db'
import { creationHistoryHeads } from './schema'

/** Prévia RR sem materialização. Não retorna payload/R2 e não recomenda sujeito por vitrine. */
export class DrizzleCreationHistoryPreviewReader implements CreationHistoryPreviewReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(authority: CreationHistoryAuthorityInput, input: string) {
    const id = IdentityUuidSchema.parse(input)
    return withCreationHistoryAuthority(
      this.db,
      authority,
      this.clock,
      false,
      async (tx, current) => {
        const plan = await readCreationHistoryPlanRecord(tx, current, id),
          ids = [...new Set(plan.view.items.map((item) => item.key.userId))]
        // Uma coorte vazia não pede identidade fictícia: o próprio operador foi inspecionado.
        const expected = ids.length ? ids : [current.audit.actorId]
        if (
          expected.length !== current.inspection.request.ids.length ||
          expected.some((value, index) => value !== current.inspection.request.ids[index])
        )
          throw new CreationHistoryConflictError()
        const source = await readCreationSourceState(tx, current, 'snapshot')
        await current.beforeSql(tx)
        const actual = await readCreationHistoryKeys(
          tx,
          plan.view.items.map((item) => item.key),
        )
        const actualMap = new Map(actual.map((row) => [creationHistoryKeyText(row.key), row]))
        await current.beforeSql(tx)
        const heads = plan.view.items.length
          ? await tx
              .select()
              .from(creationHistoryHeads)
              .where(
                or(
                  ...plan.view.items.map(({ key }) =>
                    and(
                      eq(creationHistoryHeads.userId, key.userId),
                      eq(creationHistoryHeads.physicalAudience, key.physicalAudience),
                      eq(creationHistoryHeads.tool, key.tool),
                      eq(creationHistoryHeads.scope, key.scope),
                      eq(creationHistoryHeads.scopeRef, key.scopeRef),
                    ),
                  ),
                ),
              )
          : []
        const headMap = new Map(
          heads.map((row) => [
            creationHistoryKeyText({
              userId: row.userId,
              physicalAudience: row.physicalAudience,
              scope: row.scope,
              tool: row.tool,
              scopeRef: row.scopeRef,
            }),
            row,
          ]),
        )
        const decisions = await readCreationHistoryDecisionRecords(tx, current, [
            ...new Set(heads.map((head) => head.decisionId)),
          ]),
          decisionMap = new Map(decisions.map((record) => [record.view.id, record]))
        const items: CreationHistoryPreview['items'][number][] = []
        for (const captured of plan.view.items) {
          const facts = current.inspection.records.find((row) => row.id === captured.key.userId)
          if (!facts) throw new CreationHistoryConflictError()
          const head = headMap.get(creationHistoryKeyText(captured.key)),
            decision = head ? decisionMap.get(head.decisionId) : null
          if (
            head &&
            (!decision ||
              creationHistoryKeyText(decision.view.key) !== creationHistoryKeyText(captured.key))
          )
            throw new CreationHistoryConflictError()
          const now = actualMap.get(creationHistoryKeyText(captured.key))
          items.push({
            captured,
            currentState: !now
              ? 'missing'
              : now.sourceHash === captured.sourceHash
                ? 'unchanged'
                : 'changed',
            identityFacts: facts,
            identityHash: sha256Hex(canonicalHistoryIdentityRecords([facts])),
            head: decision?.view ?? null,
          })
        }
        current.assertCurrent()
        return { planId: id, source, items }
      },
    )
  }
}
