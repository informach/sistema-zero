import { FAMILY_SUBSCRIPTION_RULES } from '@sistemazero/core/family-commerce'
import { ValidationError } from '../shared/errors'
import { isFamilyOrderSubscription } from './billing-audience'

export interface RecoveryPolicy {
  version: number
  windowDays: number
  reminderDays: readonly number[]
  /**
   * `family`: regularização da assinatura familiar (proposta Família). A família continua com
   * acesso durante a janela (o Members estende o acesso pela mesma carência) e os avisos são
   * os `recovery-family-*`. Ausente = regra das assinaturas de antes.
   */
  program?: 'family'
  /** Immutable end of the previous verified period. Absent on pre-cutover cases. */
  paidThrough?: string
}

export const INITIAL_RECOVERY_POLICY: RecoveryPolicy = Object.freeze({
  version: 1,
  windowDays: 7,
  reminderDays: Object.freeze([3, 6]),
})

export const DAY_MS = 86_400_000

export function snapshotRecoveryPolicy(policy: RecoveryPolicy): RecoveryPolicy {
  if (
    !Number.isSafeInteger(policy.version) ||
    policy.version < 1 ||
    !Number.isSafeInteger(policy.windowDays) ||
    policy.windowDays < 1 ||
    policy.windowDays > 30 ||
    policy.reminderDays.length > 3 ||
    policy.reminderDays.some(
      (day, index, all) =>
        !Number.isSafeInteger(day) ||
        day <= 0 ||
        day >= policy.windowDays ||
        (index > 0 && day <= all[index - 1]!),
    ) ||
    (policy.paidThrough !== undefined &&
      (policy.program !== 'family' ||
        policy.windowDays !== FAMILY_SUBSCRIPTION_RULES.graceDays ||
        typeof policy.paidThrough !== 'string' ||
        !Number.isFinite(Date.parse(policy.paidThrough)) ||
        new Date(policy.paidThrough).toISOString() !== policy.paidThrough)) ||
    (policy.program !== undefined && policy.program !== 'family')
  ) {
    throw new ValidationError('Política de regularização inválida')
  }
  const { program, ...rest } = policy
  return Object.freeze({
    ...rest,
    reminderDays: Object.freeze([...policy.reminderDays]),
    ...(program ? { program } : {}),
  })
}

/**
 * Janela da assinatura familiar, montada sobre a política operacional vigente (versão e
 * ativação continuam as dela). Tentativas nos dias 0, 3 e 7 da carência: o dia 0 é o aviso
 * inicial, com o caminho de regularizar; os dias intermediários são lembretes; o último dia é o
 * prazo, quando a regularização relê a operadora antes de qualquer cancelamento. Cada tentativa de
 * cobrança é a regularização que a família confirma (o cartão não fica guardado), só para
 * cobrança recusada; resultado desconhecido é conciliado antes (regras da regularização).
 */
export function familyRecoveryPolicy(base: RecoveryPolicy): RecoveryPolicy {
  const { graceDays, attemptDays } = FAMILY_SUBSCRIPTION_RULES
  if (attemptDays[0] !== 0 || attemptDays.at(-1) !== graceDays)
    throw new ValidationError('Tentativas da carência familiar fora da janela')
  return snapshotRecoveryPolicy({
    version: base.version,
    windowDays: graceDays,
    reminderDays: attemptDays.filter((day) => day > 0 && day < graceDays),
    program: 'family',
  })
}

/**
 * Política que um caso novo congela para esta assinatura: a da carência familiar quando a
 * assinatura leva a base do pedido familiar, a operacional nos outros casos. Única régua das duas
 * entradas na regularização (automática e revisada pela equipe).
 */
export function recoveryPolicyForSubscription(
  base: RecoveryPolicy,
  subscriptionMetadata: Record<string, unknown>,
): RecoveryPolicy {
  return isFamilyOrderSubscription(subscriptionMetadata) ? familyRecoveryPolicy(base) : base
}

/** Existing cases retain the terms already communicated when the first notice was accepted. */
export function recoveryDue(policy: RecoveryPolicy, acceptedAt: Date, day = policy.windowDays) {
  const start = policy.paidThrough ? Date.parse(policy.paidThrough) : acceptedAt.getTime()
  return new Date(start + day * DAY_MS)
}
