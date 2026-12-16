import { Sha256Schema } from '@sistemazero/core/contracts'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import {
  canonicalRankingCohortFacts,
  type RankingCohortFacts,
  RankingCohortFactsSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import { sha256Hex } from '@sistemazero/core/security'
import {
  SubjectFinancialFactsTargetSchema,
  subjectFinancialFactsKey,
} from '@sistemazero/core/subject-financial-facts'
import { z } from 'zod'
import { canonicalJson } from '../shared/stable-json'
import { LEAGUE_TIERS } from './league'

export class CurrentCohortUnavailableError extends DomainError {
  readonly code = 'CURRENT_COHORT_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir todos os participantes agora.')
  }
}
export const CohortScopeSchema = z.discriminatedUnion('kind', [
  z
    .strictObject({
      kind: z.literal('ranking'),
      audience: z.enum(['kids', 'adult']),
      xpSnapshot: z.discriminatedUnion('kind', [
        z.strictObject({ kind: z.literal('capture') }).readonly(),
        z
          .strictObject({
            kind: z.literal('replay'),
            value: z.string().regex(/^\d+:\d+:(?:\d+(?:,\d+)*)?$/),
          })
          .readonly(),
      ]),
    })
    .readonly(),
  z
    .strictObject({
      kind: z.literal('league'),
      audience: z.enum(['kids', 'adult']),
      weekKey: z.string().regex(/^w:\d{4}-\d{2}-\d{2}$/),
      tier: z.enum(LEAGUE_TIERS),
    })
    .readonly(),
])
export type CohortScope = z.infer<typeof CohortScopeSchema>
export const CohortCandidateSchema = z
  .strictObject({ target: SubjectFinancialFactsTargetSchema, factsHash: Sha256Schema })
  .readonly()
export const CohortCaptureSchema = z
  .strictObject({
    scope: CohortScopeSchema,
    xpSnapshot: z
      .string()
      .regex(/^\d+:\d+:(?:\d+(?:,\d+)*)?$/)
      .nullable(),
    candidates: z
      .array(CohortCandidateSchema)
      .superRefine((rows, ctx) => {
        for (let i = 1; i < rows.length; i++) {
          const a = rows[i - 1],
            b = rows[i]
          if (a && b && subjectFinancialFactsKey(a.target) >= subjectFinancialFactsKey(b.target))
            ctx.addIssue({ code: 'custom', message: 'Coorte repetida ou fora de ordem.' })
        }
      })
      .readonly(),
    // Só no ranking infantil. A identidade física é necessária para perguntar ao Auth
    // pela faixa. O hash mantém a linha na revalidação, sem torná-la participante.
    pendingBands: z
      .array(z.strictObject({ profileId: IdentityUuidSchema, factsHash: Sha256Schema }).readonly())
      .readonly()
      .optional(),
    fingerprint: Sha256Schema,
  })
  .superRefine((capture, ctx) => {
    if (
      (capture.scope.kind === 'league' && capture.xpSnapshot !== null) ||
      (capture.scope.kind === 'ranking' &&
        (capture.xpSnapshot === null ||
          (capture.scope.xpSnapshot.kind === 'replay' &&
            capture.xpSnapshot !== capture.scope.xpSnapshot.value)))
    )
      ctx.addIssue({ code: 'custom', message: 'Snapshot de XP incompatível com o escopo.' })
  })
  .readonly()
export type CohortCapture = z.infer<typeof CohortCaptureSchema>
export const cohortCaptureHash = (input: Omit<CohortCapture, 'fingerprint'>) =>
  sha256Hex(canonicalJson(input))

function freezeFacts<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freezeFacts(child)
    Object.freeze(value)
  }
  return value
}

/** Só lifecycle factual atual pode pedir participação; terminal não exige um C inventado. */
export function cohortRecordHasCurrentLifecycle(record: RankingCohortFacts['records'][number]) {
  const result = record.result
  return (
    result.state === 'observed' &&
    (result.lifecycle.kind === 'adult_account'
      ? result.lifecycle.account?.active === true
      : result.lifecycle.profile?.status === 'active' &&
        result.lifecycle.profile.admissionState === 'ready')
  )
}

/** Janela original do viewer, compartilhada entre captura SQL e todos os lotes Auth. */
export class CurrentCohortWindow {
  #deadline: number
  #last: number
  #closed = false
  #signal?: AbortSignal
  private constructor(
    readonly viewer: CurrentLearningActorContext,
    private readonly clock: () => Date,
    readonly operationId: string,
  ) {
    this.#last = viewer.assertCurrent()
    this.#deadline = Math.min(Date.parse(viewer.validUntil), Date.parse(viewer.checkedAt) + 2000)
    IdentityUuidSchema.parse(operationId)
    this.assertCurrent()
  }
  static begin(viewer: CurrentLearningActorContext, clock: () => Date, operationId: string) {
    return new CurrentCohortWindow(viewer, clock, operationId)
  }
  assertCurrent(): number {
    try {
      this.viewer.assertCurrent()
      const at = this.clock().getTime()
      this.#deadline = Math.min(this.#deadline, Date.parse(this.viewer.validUntil))
      if (
        this.#closed ||
        this.#signal?.aborted ||
        !Number.isFinite(at) ||
        !Number.isFinite(this.#deadline) ||
        at < this.#last ||
        at >= this.#deadline
      )
        throw new CurrentCohortUnavailableError()
      this.#last = at
      return at
    } catch {
      return this.fail()
    }
  }
  fail(): never {
    this.#closed = true
    throw new CurrentCohortUnavailableError()
  }
  restrictSignal(signal: AbortSignal) {
    this.#signal = this.#signal ? AbortSignal.any([this.#signal, signal]) : signal
    this.assertCurrent()
  }
  narrow(validUntil: string) {
    const end = Date.parse(validUntil)
    if (!Number.isFinite(end)) return this.fail()
    this.#deadline = Math.min(this.#deadline, end)
    this.assertCurrent()
  }
  get remainingMs() {
    const at = this.assertCurrent()
    return Math.max(1, Math.floor(this.#deadline - at))
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }
  get checkedAt() {
    return this.viewer.checkedAt
  }
}

/** Evidência privada efêmera. Sem constructor público, licença ou autoridade de um par. */
export class CurrentCohortEvidence {
  #window: CurrentCohortWindow
  private constructor(
    window: CurrentCohortWindow,
    readonly capture: CohortCapture,
    readonly records: readonly RankingCohortFacts['records'][number][],
  ) {
    this.#window = window
  }
  static accept(
    window: CurrentCohortWindow,
    input: CohortCapture,
    frames: readonly RankingCohortFacts[],
  ) {
    window.assertCurrent()
    const capture = CohortCaptureSchema.parse(input),
      { fingerprint, ...body } = capture
    if (
      capture.scope.audience !==
      (window.viewer.identity.kind === 'adult_account' ? 'adult' : 'kids')
    )
      return window.fail()
    const viewer = window.viewer.identity
    if (
      capture.pendingBands?.length &&
      (capture.scope.kind !== 'ranking' ||
        capture.scope.audience !== 'kids' ||
        viewer.kind !== 'learner_profile' ||
        capture.pendingBands.some(({ profileId }) => profileId === viewer.profileId))
    )
      return window.fail()
    if (fingerprint !== cohortCaptureHash(body)) return window.fail()
    const records: RankingCohortFacts['records'][number][] = []
    for (const raw of frames) {
      const frame = RankingCohortFactsSchema.parse(raw)
      if (
        frame.request.operationId !== window.operationId ||
        frame.checkedAt !== window.checkedAt ||
        frame.snapshotHash !== sha256Hex(canonicalRankingCohortFacts(frame))
      )
        return window.fail()
      window.narrow(frame.validUntil)
      records.push(...frame.records)
    }
    if (
      records.length !== capture.candidates.length ||
      records.some(
        (record, i) =>
          canonicalJson(record.target) !== canonicalJson(capture.candidates[i]?.target),
      )
    )
      return window.fail()
    for (const record of records) {
      if (
        cohortRecordHasCurrentLifecycle(record) &&
        record.result.state === 'observed' &&
        record.result.financialOrigin.state === 'unqualified'
      )
        return window.fail()
    }
    const viewerTarget = SubjectFinancialFactsTargetSchema.parse({
        identity: window.viewer.identity,
        generationCreatedAt: window.viewer.generationCreatedAt,
      }),
      viewerKey = subjectFinancialFactsKey(viewerTarget),
      ownRecord = records.find((record) => subjectFinancialFactsKey(record.target) === viewerKey)
    if (ownRecord) {
      if (
        canonicalJson(ownRecord.target) !== canonicalJson(viewerTarget) ||
        !cohortRecordHasCurrentLifecycle(ownRecord) ||
        ownRecord.result.state !== 'observed' ||
        ownRecord.result.financialOrigin.state !== 'known'
      )
        return window.fail()
      const origin = ownRecord.result.financialOrigin
      if (
        origin.accountId !== window.viewer.financialOrigin.accountId ||
        (origin.kind === 'family_legacy' || origin.kind === 'profile_allocation'
          ? origin.familyId
          : null) !== window.viewer.financialOrigin.familyId
      )
        return window.fail()
    }
    window.assertCurrent()
    return new CurrentCohortEvidence(window, capture, freezeFacts(records))
  }
  get window() {
    this.#window.assertCurrent()
    return this.#window
  }
  assertCurrent() {
    return this.#window.assertCurrent()
  }
}
