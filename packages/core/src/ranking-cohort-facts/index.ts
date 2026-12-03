import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import {
  SubjectFinancialFactsResultSchema,
  SubjectFinancialFactsTargetSchema,
  subjectFinancialFactsKey,
  subjectFinancialFactsMatch,
} from '../subject-financial-facts'

export const RANKING_COHORT_FACTS_PATH = '/auth/internal/ranking-cohort-facts'
export const RANKING_COHORT_FACTS_MAX_TARGETS = 50
const WindowSchema = z
  .strictObject({ checkedAt: InstantSchema, validUntil: InstantSchema })
  .refine(
    ({ checkedAt, validUntil }) =>
      Date.parse(validUntil) > Date.parse(checkedAt) &&
      Date.parse(validUntil) <= Date.parse(checkedAt) + 2000,
  )
  .readonly()
export const RankingCohortFactsRequestSchema = z
  .strictObject({
    purpose: z.literal('ranking_cohort_facts_v1'),
    operationId: IdentityUuidSchema,
    targets: z
      .array(SubjectFinancialFactsTargetSchema)
      .min(1)
      .max(RANKING_COHORT_FACTS_MAX_TARGETS)
      .superRefine((targets, ctx) => {
        for (let i = 1; i < targets.length; i++) {
          const previous = targets[i - 1],
            current = targets[i]
          if (
            previous &&
            current &&
            subjectFinancialFactsKey(previous) >= subjectFinancialFactsKey(current)
          )
            ctx.addIssue({
              code: 'custom',
              message: 'Alvos devem ser únicos e ordenados por namespace e ID.',
            })
        }
      })
      .readonly(),
    window: WindowSchema,
  })
  .readonly()
export type RankingCohortFactsRequest = z.infer<typeof RankingCohortFactsRequestSchema>
const RecordsSchema = z
  .array(
    z
      .strictObject({
        target: SubjectFinancialFactsTargetSchema,
        result: SubjectFinancialFactsResultSchema,
      })
      .readonly(),
  )
  .min(1)
  .max(RANKING_COHORT_FACTS_MAX_TARGETS)
  .readonly()

/** Batch factual completo, nunca participação, autenticação ou licença dos pares. */
export const RankingCohortFactsSchema = z
  .strictObject({
    source: z.literal('auth-ranking-cohort-facts-v1'),
    request: RankingCohortFactsRequestSchema,
    records: RecordsSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
    snapshotHash: Sha256Schema,
  })
  .superRefine((frame, ctx) => {
    const start = Date.parse(frame.checkedAt),
      end = Date.parse(frame.validUntil)
    if (
      frame.checkedAt !== frame.request.window.checkedAt ||
      end <= start ||
      end > start + 2000 ||
      end > Date.parse(frame.request.window.validUntil)
    )
      ctx.addIssue({ code: 'custom', message: 'Janela factual divergente da operação original.' })
    if (
      frame.records.length !== frame.request.targets.length ||
      frame.records.some((record, index) => {
        const expected = frame.request.targets[index]
        return (
          !expected ||
          JSON.stringify(record.target) !== JSON.stringify(expected) ||
          !subjectFinancialFactsMatch(expected, record.result)
        )
      })
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Observações não correspondem à seleção completa e ordenada.',
      })
  })
  .readonly()
export type RankingCohortFacts = z.infer<typeof RankingCohortFactsSchema>

/** O hash inclui toda a seleção e a janela; não é assinatura nem aceite de participação. */
export function canonicalRankingCohortFacts(input: { request: unknown; records: unknown }) {
  return JSON.stringify({
    purpose: 'ranking_cohort_facts_snapshot_v1',
    request: RankingCohortFactsRequestSchema.parse(input.request),
    records: RecordsSchema.parse(input.records),
  })
}
