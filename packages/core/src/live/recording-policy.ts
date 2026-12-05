import { z } from 'zod'
import type { LiveCohort, LiveEnrollment } from './contracts'
import { liveDeliveryModeOf, liveDeliveryUsesMedia } from './delivery'

/**
 * Gravação do encontro online (proposta Família, Etapa 4; decisão preservada 14): DESLIGADA por
 * padrão. Só grava a turma online com uma política (finalidade e prazo) escolhida pela equipe e
 * com a autorização de cada família, na versão atual do texto. O replay é privado da turma e
 * nunca vira catálogo.
 */
export const LIVE_RECORDING_PURPOSES = ['cohort_replay'] as const
export type LiveRecordingPurpose = (typeof LIVE_RECORDING_PURPOSES)[number]

export const LIVE_RECORDING_PURPOSE_LABELS: Readonly<Record<LiveRecordingPurpose, string>> =
  Object.freeze({ cohort_replay: 'Rever o encontro, só a turma' })

export const LIVE_RECORDING_RETENTION_DAYS_MIN = 1
export const LIVE_RECORDING_RETENTION_DAYS_MAX = 90

/** Mudou o texto da autorização? Suba a versão: as autorizações antigas deixam de valer. */
export const LIVE_RECORDING_TERMS_VERSION = 'gravacao-encontro-2026-12-v1'

export interface LiveRecordingPolicy {
  purpose: LiveRecordingPurpose
  retentionDays: number
}

export const LiveRecordingPolicySchema = z.strictObject({
  purpose: z.enum(LIVE_RECORDING_PURPOSES),
  retentionDays: z
    .number()
    .int()
    .min(LIVE_RECORDING_RETENTION_DAYS_MIN)
    .max(LIVE_RECORDING_RETENTION_DAYS_MAX),
})

/** Echo of the actual text/policy read. The server compares it; it never substitutes today's policy. */
export const LiveRecordingConsentDecisionSchema = z.strictObject({
  granted: z.boolean(),
  termsVersion: z.string().min(1).max(80),
  policy: LiveRecordingPolicySchema,
})
export type LiveRecordingConsentDecision = z.infer<typeof LiveRecordingConsentDecisionSchema>

/** A decisão de uma família sobre a gravação, num assento. */
export interface LiveRecordingConsent {
  granted: boolean
  termsVersion: string
  /** A política que a família leu: mudou a finalidade ou o prazo, a decisão deixa de valer. */
  policy: LiveRecordingPolicy
  decidedAt: string
  decidedBy: string
}

export function isLiveRecordingPurpose(value: unknown): value is LiveRecordingPurpose {
  return typeof value === 'string' && (LIVE_RECORDING_PURPOSES as readonly string[]).includes(value)
}

/** O motivo da recusa, ou `null` quando a política é válida. */
export function liveRecordingPolicyIssue(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return 'Escolha a finalidade e o prazo da gravação.'
  const policy = value as Record<string, unknown>
  if (Object.keys(policy).some((key) => key !== 'purpose' && key !== 'retentionDays'))
    return 'Escolha a finalidade e o prazo da gravação.'
  if (!isLiveRecordingPurpose(policy.purpose)) return 'Escolha a finalidade da gravação.'
  const days = policy.retentionDays
  if (
    typeof days !== 'number' ||
    !Number.isInteger(days) ||
    days < LIVE_RECORDING_RETENTION_DAYS_MIN ||
    days > LIVE_RECORDING_RETENTION_DAYS_MAX
  )
    return `A gravação fica guardada de ${LIVE_RECORDING_RETENTION_DAYS_MIN} a ${LIVE_RECORDING_RETENTION_DAYS_MAX} dias.`
  return null
}

export function sameLiveRecordingPolicy(
  left: LiveRecordingPolicy | null | undefined,
  right: LiveRecordingPolicy | null | undefined,
): boolean {
  if (!left || !right) return false
  return left.purpose === right.purpose && left.retentionDays === right.retentionDays
}

/** A política da turma, só na turma online (a presencial nunca grava). */
export function liveRecordingPolicyOf(
  cohort: Pick<LiveCohort, 'deliveryMode' | 'recordingPolicy'>,
): LiveRecordingPolicy | null {
  if (!liveDeliveryUsesMedia(liveDeliveryModeOf(cohort))) return null
  return cohort.recordingPolicy ?? null
}

/** A família autorizou esta política, na versão atual do texto. */
export function liveRecordingConsentValid(
  consent: LiveRecordingConsent | null | undefined,
  policy: LiveRecordingPolicy | null,
): boolean {
  return (
    !!consent &&
    consent.granted === true &&
    consent.termsVersion === LIVE_RECORDING_TERMS_VERSION &&
    sameLiveRecordingPolicy(consent.policy, policy)
  )
}

export type LiveRecordingGate =
  | { status: 'allowed' }
  | { status: 'off' }
  | { status: 'onsite' }
  | { status: 'missing-consent'; missing: number }

/**
 * Pode gravar agora? A turma online com política e TODOS os assentos ativos com a autorização
 * válida. Um assento sem decisão, com recusa ou com autorização de outra política tranca.
 */
export function liveRecordingGate(
  cohort: Pick<LiveCohort, 'deliveryMode' | 'recordingPolicy'>,
  enrollments: readonly Pick<LiveEnrollment, 'status' | 'recordingConsent'>[],
): LiveRecordingGate {
  if (!liveDeliveryUsesMedia(liveDeliveryModeOf(cohort))) return { status: 'onsite' }
  const policy = liveRecordingPolicyOf(cohort)
  if (!policy) return { status: 'off' }
  const missing = enrollments.filter(
    (item) => item.status === 'active' && !liveRecordingConsentValid(item.recordingConsent, policy),
  ).length
  return missing ? { status: 'missing-consent', missing } : { status: 'allowed' }
}

/** Até quando o replay fica disponível: o fim marcado do encontro + o prazo da política. */
export function liveRecordingRetainUntil(endsAt: string, policy: LiveRecordingPolicy): string {
  const end = Date.parse(endsAt)
  if (!Number.isFinite(end)) throw new RangeError('Fim do encontro inválido.')
  return new Date(end + policy.retentionDays * 86_400_000).toISOString()
}

/** O texto que a família lê e autoriza (gravado com a versão). */
export function liveRecordingConsentText(policy: LiveRecordingPolicy): string {
  return `Os encontros desta turma são gravados para ${LIVE_RECORDING_PURPOSE_LABELS[policy.purpose].toLowerCase()}. A gravação fica disponível por ${policy.retentionDays} ${policy.retentionDays === 1 ? 'dia' : 'dias'} depois de cada encontro e não vira curso nem aparece fora da turma. Você pode retirar a autorização antes de qualquer encontro.`
}
