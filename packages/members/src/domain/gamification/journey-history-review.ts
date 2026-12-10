import { canonicalJson } from '@sistemazero/core/creations'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type HistoryIdentityInspection,
  type HistoryIdentityInspectionRequest,
  type LearningEventDeliveryLifecycle,
  type LearningStorageIdentity,
  LearningSubjectSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { SubjectDomainMetadataSnapshotSchema } from '@sistemazero/core/subject-domain-origin'
import { z } from 'zod'
import { captureHistoryIdentitySource } from '../conversations/history-identity-source'
import { captureLearningEventLifecycle } from '../learning/learning-event-lifecycle'

export const JourneyReviewDomainSchema = z.enum([
  'gamification',
  'curriculum',
  'persona',
  'creations',
])
export type JourneyReviewDomain = z.infer<typeof JourneyReviewDomainSchema>
export const JourneyReviewSelectionSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  subject: LearningSubjectSchema,
  domains: z
    .array(JourneyReviewDomainSchema)
    .min(1)
    .max(4)
    .refine((v) => new Set(v).size === v.length),
})
export const JourneyReviewApplySchema = JourneyReviewSelectionSchema.safeExtend({
  confirmPreservedHistory: z.literal(true),
  expectedSnapshots: z
    .array(
      z.strictObject({
        domain: JourneyReviewDomainSchema,
        snapshotHash: z.string().regex(/^[a-f0-9]{64}$/),
      }),
    )
    .min(1)
    .max(4),
})

export class JourneyHistoryReviewError extends DomainError {
  readonly code = 'JOURNEY_HISTORY_REVIEW_REQUIRED'
  constructor() {
    super('O histórico exige nova conferência antes da regularização.')
  }
}

/**
 * Virada, lote V3: as subclasses só dizem o motivo a quem roda em lote. Código, mensagem e
 * `instanceof JourneyHistoryReviewError` ficam iguais para a revisão da Jornada.
 */
export type JourneyReviewFactsProblem =
  | 'auth_missing'
  | 'auth_same_uuid'
  | 'auth_inactive'
  | 'auth_archived'
  | 'auth_conflicting'
  | 'operator_role'
export class JourneyHistoryReviewFactsError extends JourneyHistoryReviewError {
  constructor(readonly problem: JourneyReviewFactsProblem) {
    super()
  }
}
export type JourneyReviewSnapshotProblem = 'snapshot_key' | 'foreign_rows' | 'orphan_ledger'
export class JourneyHistorySnapshotRefusedError extends JourneyHistoryReviewError {
  constructor(readonly problem: JourneyReviewSnapshotProblem) {
    super()
  }
}
/** O domínio mudou entre a prévia e a aplicação (snapshot, origem nova ou conservação). */
export class JourneyHistoryReviewChangedError extends JourneyHistoryReviewError {}
/** Lote V3 (opt-in): uma fonte do inventário passou de 10 mil linhas; o sujeito fica de fora. */
export class JourneyHistoryInventoryLimitError extends DomainError {
  readonly code = 'JOURNEY_HISTORY_INVENTORY_LIMIT'
  constructor() {
    super('O histórico deste sujeito passa do limite do inventário e precisa de revisão à parte.')
  }
}
/** Lote V3 (opt-in): âncora, recibo ou origem que não confere o próprio hash (corrupção). */
export class JourneyHistoryIntegrityError extends DomainError {
  readonly code = 'JOURNEY_HISTORY_INTEGRITY'
  constructor() {
    super('Um registro de origem não confere. A rodada parou para a equipe conferir.')
  }
}
/** Lote V3: a espera curta por uma trava venceu; nada foi gravado. Repetir depois. */
export class JourneyHistoryReviewBusyError extends DomainError {
  readonly code = 'JOURNEY_HISTORY_REVIEW_BUSY'
  constructor() {
    super('As criações deste sujeito estavam sendo salvas agora. Tente de novo depois.')
  }
}

/**
 * Como a captura trata o perfil arquivado. `refuse` é a revisão da Jornada (perfil ativo, pronto e
 * com registro comprovado). `convert` é só da ancoragem do lote V3 (decisão de 06/12: perfis
 * arquivados convertidos): aceita o perfil que o Auth diz arquivado nas duas fontes, com admissão
 * pronta; o registro arquivado nunca é `legacy_private` (o Auth só dá esse registro a perfil
 * ativo), então `unproven` é esperado. Dono, nascimento e intenção de criação continuam exatos.
 */
export type JourneyReviewCapturePolicy = Readonly<{ archivedProfiles: 'refuse' | 'convert' }>
const JOURNEY_POLICY: JourneyReviewCapturePolicy = { archivedProfiles: 'refuse' }

function evaluateJourneyReviewFacts(
  record: HistoryIdentityInspection['records'][number] | undefined,
  facts: LearningEventDeliveryLifecycle['records'][number] | undefined,
  role: string,
  subject: z.infer<typeof JourneyReviewSelectionSchema>['subject'],
  policy: JourneyReviewCapturePolicy,
): { identity: LearningStorageIdentity; birth: string } | { problem: JourneyReviewFactsProblem } {
  if (!record || !facts) return { problem: 'auth_missing' }
  if (role !== 'admin' && role !== 'superadmin') return { problem: 'operator_role' }
  if (Boolean(record.account) === Boolean(record.profile))
    return { problem: record.account ? 'auth_same_uuid' : 'auth_missing' }
  if (subject.kind === 'adult_account') {
    const account = record.account
    if (!account) return { problem: 'auth_conflicting' }
    if (account.status !== 'active' || account.removalMarked) return { problem: 'auth_inactive' }
    if (facts.kind !== 'adult_account' || !facts.account) return { problem: 'auth_missing' }
    if (facts.account.active !== true) return { problem: 'auth_inactive' }
    if (facts.account.createdAt !== account.createdAt) return { problem: 'auth_conflicting' }
    return {
      identity: { kind: 'adult_account', accountId: subject.accountId },
      birth: account.createdAt,
    }
  }
  const profile = record.profile
  if (!profile) return { problem: 'auth_conflicting' }
  if (facts.kind !== 'learner_profile' || !facts.profile) return { problem: 'auth_missing' }
  if (
    facts.profile.createdAt !== profile.createdAt ||
    facts.profile.creatorAccountSnapshotId !== profile.recordCreatorAccountId ||
    (record.creation &&
      (record.creation.creatorAccountId !== profile.recordCreatorAccountId ||
        record.creation.createdAt !== profile.createdAt))
  )
    return { problem: 'auth_conflicting' }
  if (profile.status === 'archived') {
    if (policy.archivedProfiles !== 'convert') return { problem: 'auth_archived' }
    if (facts.profile.status !== 'archived') return { problem: 'auth_conflicting' }
    if (facts.profile.admissionState !== 'ready') return { problem: 'auth_inactive' }
  } else {
    if (facts.profile.status !== 'active') return { problem: 'auth_conflicting' }
    if (facts.profile.admissionState !== 'ready' || facts.profile.registrationKind === 'unproven')
      return { problem: 'auth_inactive' }
  }
  return {
    identity: {
      kind: 'learner_profile',
      profileId: subject.profileId,
      creatorAccountSnapshotId: profile.recordCreatorAccountId,
    },
    birth: profile.createdAt,
  }
}

/** Somente fatos Auth originais e operador administrativo atual; nunca inferência por audiência. */
export class JourneyHistoryReviewContext {
  private constructor(
    readonly inspection: HistoryIdentityInspection,
    readonly targetAuth: LearningEventDeliveryLifecycle,
    readonly identity: LearningStorageIdentity,
    readonly authCreatedAtUTC6: string,
    readonly operatorRole: 'superadmin' | 'admin',
    readonly sourceFrameSha256: string,
    readonly deadline: number,
    readonly assertCurrent: () => number,
  ) {}
  static capture(input: {
    inspection: HistoryIdentityInspection
    request: HistoryIdentityInspectionRequest
    lifecycle: LearningEventDeliveryLifecycle
    selection: z.infer<typeof JourneyReviewSelectionSchema>
    clock: () => Date
  }) {
    const selection = JourneyReviewSelectionSchema.parse(input.selection)
    const id =
      selection.subject.kind === 'adult_account'
        ? selection.subject.accountId
        : selection.subject.profileId
    if (input.request.ids.length !== 1 || input.request.ids[0] !== id)
      throw new JourneyHistoryReviewError()
    return JourneyHistoryReviewContext.captureAt(input, selection, 0, JOURNEY_POLICY)
  }
  /**
   * Virada, lote V3: o mesmo contexto a partir de UMA inspeção do Auth para vários sujeitos (até
   * 200 ids, a mesma janela de 2 s) e do ciclo de vida de UM sujeito (o recibo exige um registro
   * só, com a operação da revisão). Nenhum fato vem da audiência.
   */
  static captureFromChunk(input: {
    inspection: HistoryIdentityInspection
    request: HistoryIdentityInspectionRequest
    lifecycle: LearningEventDeliveryLifecycle
    selection: z.infer<typeof JourneyReviewSelectionSchema>
    clock: () => Date
    policy: JourneyReviewCapturePolicy
  }) {
    const selection = JourneyReviewSelectionSchema.parse(input.selection)
    const id =
      selection.subject.kind === 'adult_account'
        ? selection.subject.accountId
        : selection.subject.profileId
    const index = input.request.ids.indexOf(id)
    if (index < 0) throw new JourneyHistoryReviewFactsError('auth_missing')
    return JourneyHistoryReviewContext.captureAt(input, selection, index, input.policy)
  }
  private static captureAt(
    input: {
      inspection: HistoryIdentityInspection
      request: HistoryIdentityInspectionRequest
      lifecycle: LearningEventDeliveryLifecycle
      clock: () => Date
    },
    selection: z.infer<typeof JourneyReviewSelectionSchema>,
    index: number,
    policy: JourneyReviewCapturePolicy,
  ) {
    const source = captureHistoryIdentitySource(input.inspection, input.request, input.clock)
    const target = captureLearningEventLifecycle(
      input.lifecycle,
      {
        purpose: 'learning_event_delivery_lifecycle',
        operationId: selection.operationId,
        subjects: [selection.subject],
      },
      input.clock,
    )
    const role = source.inspection.operator.role
    const evaluated = evaluateJourneyReviewFacts(
      source.inspection.records[index],
      target.facts.records[0],
      role,
      selection.subject,
      policy,
    )
    if ('problem' in evaluated) throw new JourneyHistoryReviewFactsError(evaluated.problem)
    if (role !== 'admin' && role !== 'superadmin') throw new JourneyHistoryReviewError()
    const assertCurrent = () => Math.max(source.assertCurrent(), target.assertCurrent())
    assertCurrent()
    return new JourneyHistoryReviewContext(
      source.inspection,
      target.facts,
      evaluated.identity,
      evaluated.birth,
      role,
      sha256Hex(canonicalJson({ inspection: source.inspection, target: target.facts })),
      Math.min(
        Date.parse(source.inspection.operator.validUntil),
        Date.parse(target.facts.validUntil),
      ),
      assertCurrent,
    )
  }
  key(domain: JourneyReviewDomain) {
    this.assertCurrent()
    return { identity: this.identity, authCreatedAtUTC6: this.authCreatedAtUTC6, domain }
  }
  operatorWindow() {
    this.assertCurrent()
    return { ...this.inspection.operator, validUntil: new Date(this.deadline).toISOString() }
  }
  get subjectId() {
    return this.identity.kind === 'adult_account'
      ? this.identity.accountId
      : this.identity.profileId
  }
  get creatorAccountId() {
    const value =
      this.identity.kind === 'adult_account'
        ? this.identity.accountId
        : this.identity.creatorAccountSnapshotId
    if (!value) throw new JourneyHistoryReviewError()
    return value
  }
  /**
   * `gamificationValue` (obrigatório no domínio `gamification`, lido pelo repositório na mesma
   * transação, e na aplicação sob o LOCK das tabelas do domínio): o sujeito tem XP com valor, moeda
   * ou missão resgatada. O perfil de gamificação nasce na mesma transação do primeiro XP com valor
   * ou da primeira moeda; o marco de XP zero (avaliar ou concluir curso), a medalha e a liga da
   * semana são gravados sem ele. Só valor sem o perfil é `orphan_ledger` (um saldo sem dono).
   */
  checkSnapshot(input: unknown, gamificationValue?: boolean) {
    const snapshot = SubjectDomainMetadataSnapshotSchema.parse(input)
    const domain = JourneyReviewDomainSchema.parse(snapshot.key.domain)
    if (domain === 'gamification' && gamificationValue === undefined)
      throw new JourneyHistoryReviewError()
    if (canonicalJson(snapshot.key) !== canonicalJson(this.key(domain)))
      throw new JourneyHistorySnapshotRefusedError('snapshot_key')
    if (
      snapshot.tables.some((table) =>
        table.origins.some(
          (origin) =>
            (origin.subjectId !== null && origin.subjectId !== this.subjectId) ||
            (origin.namespace !== 'unclassified' && origin.namespace !== this.identity.kind) ||
            (origin.creatorAccountSnapshotId !== null &&
              origin.creatorAccountSnapshotId !== this.creatorAccountId) ||
            (origin.authCreatedAtUTC6 !== null &&
              origin.authCreatedAtUTC6 !== this.authCreatedAtUTC6),
        ),
      )
    )
      throw new JourneyHistorySnapshotRefusedError('foreign_rows')
    const requiredOrigin = new Set([
      'members.gamification_profiles',
      'members.creator_journey_course_grants',
      'members.mastery_submissions',
      'members.mastery_awards',
      'members.kids_journey_earned',
      'members.avatar_configs',
      'members.room_state',
      'members.morada_houses',
    ])
    if (
      snapshot.tables.some(
        (table) =>
          requiredOrigin.has(table.table) &&
          table.origins.some((origin) => origin.creatorAccountSnapshotId !== this.creatorAccountId),
      )
    )
      throw new JourneyHistorySnapshotRefusedError('foreign_rows')
    if (
      domain === 'gamification' &&
      snapshot.tables.find((table) => table.table === 'members.gamification_profiles')?.rowCount ===
        0 &&
      gamificationValue === true
    )
      throw new JourneyHistorySnapshotRefusedError('orphan_ledger')
    this.assertCurrent()
    return { ...snapshot, key: { ...snapshot.key, domain } }
  }
}
