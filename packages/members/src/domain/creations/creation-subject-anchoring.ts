import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { type LearningSubject, LearningSubjectSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import {
  type JourneyReviewDomain,
  JourneyReviewDomainSchema,
} from '../gamification/journey-history-review'
import { deterministicSourceId } from '../gamification/source-id'

/**
 * Virada, lote V3: ancoragem qualificada dos sujeitos V1 das criações. Cada sujeito ganha, numa
 * transação, a âncora (se faltar), o recibo da revisão e a origem `historical_review` de
 * `creations` e de cada domínio da Jornada (gamification, curriculum, persona) que ainda não tem
 * origem. Assim a regra entre domínios do qualify (uma revisão exige a origem de cada domínio lido)
 * não muda nada do que o sujeito vê hoje. Nada é importado, copiado, congelado ou ativado.
 *
 * Depois da virada (09/12/2026): a seleção também traz quem tem histórico sem âncora (as fontes de
 * `hasUnanchoredSubjectHistoryOn`) e nenhuma linha V1, e a ancoragem roda em `canonical` só para o
 * sujeito sem nenhuma linha V1 (não há o que importar, então a âncora não deixa trabalho V1 de fora).
 */
export const CREATION_ANCHORING_VERSION = 'creation-subject-anchoring-v1'
/** O teto de ids de uma inspeção do Auth (`HistoryIdentityInspectionRequestSchema`). */
export const CREATION_ANCHORING_BATCH_SIZE = 200
/** Ordem fixa: `creations` sempre; os outros só quando falta a origem. */
export const CREATION_ANCHORING_JOURNEY_DOMAINS = ['gamification', 'curriculum', 'persona'] as const
/** Sorteado uma vez para este lote. Mudar trocaria as operações de uma rodada em andamento. */
const OPERATION_NAMESPACE = '5f0c8e2a-9b31-4d7e-a6c4-1e8f3b7d2a90'

export function creationAnchoringSubjectId(subject: LearningSubject) {
  return subject.kind === 'adult_account' ? subject.accountId : subject.profileId
}

/** Determinística por (rodada, sujeito): repetir a rodada repete a operação (replay). */
export function creationAnchoringOperationId(nonce: string, subject: LearningSubject): string {
  const run = IdentityUuidSchema.parse(nonce),
    parsed = LearningSubjectSchema.parse(subject)
  return deterministicSourceId(
    OPERATION_NAMESPACE,
    `${run}:${parsed.kind}:${creationAnchoringSubjectId(parsed)}`,
  )
}

export function creationAnchoringDomains(journeyOrigins: readonly string[]): JourneyReviewDomain[] {
  return [
    'creations',
    ...CREATION_ANCHORING_JOURNEY_DOMAINS.filter((domain) => !journeyOrigins.includes(domain)),
  ]
}

export function batchCreationAnchoringSubjects<T>(
  items: readonly T[],
  size = CREATION_ANCHORING_BATCH_SIZE,
): T[][] {
  if (!Number.isInteger(size) || size < 1 || size > CREATION_ANCHORING_BATCH_SIZE)
    throw new RangeError('Lote inválido.')
  const batches: T[][] = []
  for (let start = 0; start < items.length; start += size)
    batches.push(items.slice(start, start + size))
  return batches
}

/** Pulados na seleção (só banco). Contam por motivo; a lista com ids vai só para o arquivo. */
export const CREATION_ANCHORING_SKIPS = {
  fenced: 'perfil ou conta cercados (exclusão em andamento ou feita)',
  erased: 'apagamento das criações registrado',
  school_origin: 'origem escola (a âncora vem pelo caminho da escola)',
  conflicting_origin:
    'conflito de origem no banco (outra conta nas linhas, na âncora ou na Jornada)',
  same_uuid: 'mesmo UUID de conta adulta e de perfil (resolver à parte)',
  canonical_v1_history:
    'a fonte já virou e o sujeito tem linhas V1 (sem importação, a âncora deixaria o V1 de fora)',
} as const
export type CreationAnchoringSkip = keyof typeof CREATION_ANCHORING_SKIPS

/** Não ancorados, com o motivo. Só relatório: nenhum recibo `requires_resolution` é gravado. */
export const CREATION_ANCHORING_REVIEW_REASONS = {
  auth_missing: 'o Auth não tem os fatos do sujeito',
  auth_same_uuid: 'o Auth tem conta e perfil com o mesmo UUID',
  auth_inactive: 'conta inativa ou em remoção, perfil sem admissão pronta ou registro sem prova',
  auth_archived: 'arquivado: política própria pendente',
  auth_conflicting: 'fatos do Auth em conflito entre as fontes ou de outro dono',
  auth_inspection_failed: 'a inspeção do Auth falhou só com este id',
  auth_unavailable: 'o Auth não respondeu duas vezes seguidas',
  operator_role: 'o operador não tem papel administrativo',
  snapshot_key: 'o inventário não corresponde à chave do sujeito',
  foreign_rows: 'linhas de outro dono, de outra geração ou sem dono',
  orphan_ledger: 'XP com valor, moeda ou missão resgatada sem o perfil de gamificação',
  anchor_mismatch: 'âncora existente com outro dono ou outro nascimento',
  profile_conflict: 'linha canônica ou Jornada do perfil com outro dono, ou perfil removido',
  adult_closed: 'conta adulta encerrada',
  inventory_limit: 'mais de 10 mil linhas numa fonte do inventário',
  integrity_failure: 'âncora, recibo ou origem que não confere o próprio hash (a rodada parou)',
  review_refused: 'a revisão recusou (repetição divergente ou âncora)',
  canonical_v1_history:
    'a fonte já virou e o sujeito tem linhas V1 (conferido sob as travas da ancoragem)',
} as const
export type CreationAnchoringReviewReason = keyof typeof CREATION_ANCHORING_REVIEW_REASONS
const ReviewReasonSchema = z.enum(
  Object.keys(CREATION_ANCHORING_REVIEW_REASONS) as [
    CreationAnchoringReviewReason,
    ...CreationAnchoringReviewReason[],
  ],
)
const SkipSchema = z.enum(
  Object.keys(CREATION_ANCHORING_SKIPS) as [CreationAnchoringSkip, ...CreationAnchoringSkip[]],
)

// ---------------------------------------------------------------------------------------------
// A regra do modo da fonte: `legacy`, `frozen` antes da captura e `canonical` sujeito a sujeito.
// ---------------------------------------------------------------------------------------------
export const CREATION_ANCHORING_MODE_MESSAGES = {
  source_missing:
    'Não há a linha de controle da fonte das criações. Nada foi feito. Confira as migrations.',
  cut_started:
    'A fonte está pausada e um corte já começou a captura. A ancoragem só roda antes da captura. Nada foi feito.',
} as const
export type CreationAnchoringModeRefusal = keyof typeof CREATION_ANCHORING_MODE_MESSAGES

/**
 * `legacy` sempre; `frozen` só sem corte em captura (ou além); sem linha, nunca. `canonical` passa
 * aqui e vale sujeito a sujeito (`creationAnchoringSubjectRefusal`, sob as travas da ancoragem):
 * depois da ativação não há corte capaz de admitir, e o corte ativado é de outro freeze.
 */
export function creationAnchoringModeRefusal(
  mode: string | null,
  startedCuts: number,
): CreationAnchoringModeRefusal | null {
  if (mode === 'legacy' || mode === 'canonical') return null
  if (mode === 'frozen') return startedCuts > 0 ? 'cut_started' : null
  return 'source_missing'
}

export class CreationAnchoringSourceClosedError extends DomainError {
  readonly code = 'CREATION_ANCHORING_SOURCE_CLOSED'
  constructor(readonly refusal: CreationAnchoringModeRefusal) {
    super(CREATION_ANCHORING_MODE_MESSAGES[refusal])
  }
}

/**
 * A recusa por sujeito depois da ativação: em `canonical`, só ancora quem não tem nenhuma linha V1
 * das criações (as seis tabelas V1, no público do sujeito). Com V1, a importação já passou e a
 * âncora nova deixaria esse V1 de fora do canônico para sempre.
 */
export const CREATION_ANCHORING_SUBJECT_MESSAGES = {
  canonical_v1_history:
    'A fonte das criações já virou (canonical) e este sujeito tem linhas V1. A ancoragem depois da virada é só para quem não tem nenhuma linha V1. Nada foi feito para ele.',
} as const
export type CreationAnchoringSubjectRefusal = keyof typeof CREATION_ANCHORING_SUBJECT_MESSAGES

export function creationAnchoringSubjectRefusal(
  mode: string | null,
  hasV1Rows: boolean,
): CreationAnchoringSubjectRefusal | null {
  return mode === 'canonical' && hasV1Rows ? 'canonical_v1_history' : null
}

/** Só este sujeito fica de fora (`needs_review` com o motivo); a rodada segue. */
export class CreationAnchoringSubjectRefusedError extends DomainError {
  readonly code = 'CREATION_ANCHORING_SUBJECT_REFUSED'
  constructor(readonly refusal: CreationAnchoringSubjectRefusal) {
    super(CREATION_ANCHORING_SUBJECT_MESSAGES[refusal])
  }
}

/** A espera por trava tem de ficar abaixo do `deadlock_timeout`: quem desiste é a ancoragem. */
export class CreationAnchoringSettingsError extends DomainError {
  readonly code = 'CREATION_ANCHORING_SETTINGS'
}

export class CreationAnchoringAuthUnavailableError extends DomainError {
  readonly code = 'CREATION_ANCHORING_AUTH_UNAVAILABLE'
  constructor() {
    super('O Auth recusou várias inspeções seguidas. A rodada parou; repita depois.')
  }
}

// ---------------------------------------------------------------------------------------------
// Seleção, prévia e resultado (arquivos do operador; os ids ficam só nos arquivos).
// ---------------------------------------------------------------------------------------------
const Sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const Split = z.strictObject({
  learnerProfile: z.number().int().nonnegative(),
  adultAccount: z.number().int().nonnegative(),
})
export type CreationAnchoringSplit = z.infer<typeof Split>

export const CreationAnchoringCandidateSchema = z.strictObject({
  subject: LearningSubjectSchema,
  domains: z.array(JourneyReviewDomainSchema).min(1).max(4),
  anchor: z
    .strictObject({
      creatorAccountSnapshotId: IdentityUuidSchema.nullable(),
      authCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
    })
    .nullable(),
  canonicalProfile: z.enum(['family', 'absent']).nullable(),
})
export type CreationAnchoringCandidate = z.infer<typeof CreationAnchoringCandidateSchema>

export const CreationAnchoringSelectionSchema = z.strictObject({
  database: z.string().min(1),
  databaseFingerprint: Sha256,
  takenAt: z.iso.datetime({ precision: 6 }),
  sourceMode: z.enum(['legacy', 'frozen', 'canonical']).nullable(),
  /** Os donos V1 (as seis tabelas V1 das criações). */
  owners: Split,
  /**
   * Os sujeitos com histórico sem âncora (as fontes de `hasUnanchoredSubjectHistoryOn`) e sem
   * nenhuma linha V1: o primeiro acesso recusa e o corte não os vê. Contados antes dos pulos.
   */
  historyOnly: Split,
  alreadyAnchored: Split,
  candidates: z.array(CreationAnchoringCandidateSchema),
  skipped: z.array(z.strictObject({ subject: LearningSubjectSchema, reason: SkipSchema })),
})
export type CreationAnchoringSelection = z.infer<typeof CreationAnchoringSelectionSchema>

export const CreationAnchoringPlannedSchema = z.strictObject({
  subject: LearningSubjectSchema,
  operationId: IdentityUuidSchema,
  domains: z.array(JourneyReviewDomainSchema).min(1).max(4),
  expectedSnapshots: z
    .array(z.strictObject({ domain: JourneyReviewDomainSchema, snapshotHash: Sha256 }))
    .min(1)
    .max(4),
})
export type CreationAnchoringPlanned = z.infer<typeof CreationAnchoringPlannedSchema>

const ReviewEntry = z.strictObject({ subject: LearningSubjectSchema, reason: ReviewReasonSchema })
export const CreationAnchoringStatsSchema = z.strictObject({
  subjects: z.number().int().nonnegative(),
  inspections: z.number().int().nonnegative(),
  inspectionSplits: z.number().int().nonnegative(),
  lifecycleReads: z.number().int().nonnegative(),
  elapsedMs: z.number().nonnegative(),
  subjectsPerMinute: z.number().nonnegative(),
})
export type CreationAnchoringStats = z.infer<typeof CreationAnchoringStatsSchema>

export const CreationAnchoringPreviewSchema = z.strictObject({
  version: z.literal(CREATION_ANCHORING_VERSION),
  kind: z.literal('previa'),
  operation: IdentityUuidSchema,
  /** Onde a prévia foi feita: o ambiente conferido e a impressão do banco (cluster e banco). */
  environment: z.enum(['staging', 'local']),
  database: z.string().min(1),
  databaseFingerprint: Sha256,
  takenAt: z.iso.datetime({ precision: 6 }),
  sourceMode: z.enum(['legacy', 'frozen', 'canonical']),
  policy: z.strictObject({ archivedProfiles: z.literal('convert') }),
  owners: Split,
  historyOnly: Split,
  alreadyAnchored: Split,
  skipped: z.array(z.strictObject({ subject: LearningSubjectSchema, reason: SkipSchema })),
  needsReview: z.array(ReviewEntry),
  batches: z.array(
    z.array(CreationAnchoringPlannedSchema).min(1).max(CREATION_ANCHORING_BATCH_SIZE),
  ),
  stats: CreationAnchoringStatsSchema,
})
export type CreationAnchoringPreview = z.infer<typeof CreationAnchoringPreviewSchema>

export const CREATION_ANCHORING_OUTCOMES = {
  applied: 'aplicados',
  replayed: 'repetidos (já aplicados nesta rodada)',
  changed: 'mudaram desde a prévia',
  busy: 'ocupados (a trava não veio a tempo)',
  window_expired: 'fora da janela do Auth duas vezes',
  needs_review: 'precisam de revisão',
} as const
export type CreationAnchoringOutcomeState = keyof typeof CREATION_ANCHORING_OUTCOMES
export const CreationAnchoringOutcomeSchema = z.strictObject({
  subject: LearningSubjectSchema,
  operationId: IdentityUuidSchema,
  domains: z.array(JourneyReviewDomainSchema).min(1).max(4),
  state: z.enum(
    Object.keys(CREATION_ANCHORING_OUTCOMES) as [
      CreationAnchoringOutcomeState,
      ...CreationAnchoringOutcomeState[],
    ],
  ),
  reason: ReviewReasonSchema.nullable(),
  transactionMs: z.number().nonnegative().nullable(),
  shareHeldMs: z.number().nonnegative().nullable(),
})
export type CreationAnchoringOutcome = z.infer<typeof CreationAnchoringOutcomeSchema>

export const CreationAnchoringResultSchema = z.strictObject({
  version: z.literal(CREATION_ANCHORING_VERSION),
  kind: z.literal('resultado'),
  operation: IdentityUuidSchema,
  database: z.string().min(1),
  previewSha256: Sha256,
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  stoppedBy: z.string().nullable(),
  pauseMs: z.number().int().nonnegative(),
  lockTimeoutMs: z.number().int().positive(),
  outcomes: z.array(CreationAnchoringOutcomeSchema),
  stats: CreationAnchoringStatsSchema,
})
export type CreationAnchoringResult = z.infer<typeof CreationAnchoringResultSchema>

export function countBy<K extends string>(values: readonly K[]): Partial<Record<K, number>> {
  const counts: Partial<Record<K, number>> = {}
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1
  return counts
}

export function splitByKind(subjects: readonly LearningSubject[]): CreationAnchoringSplit {
  return {
    learnerProfile: subjects.filter((s) => s.kind === 'learner_profile').length,
    adultAccount: subjects.filter((s) => s.kind === 'adult_account').length,
  }
}

/** Mediana simples (ms), ou null sem amostras. */
export function median(values: readonly number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b),
    middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? (sorted[middle] ?? null)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
}
