import { STANDALONE_COURSE_ACCESS } from '@sistemazero/core/course/standalone'
import { addUtcCalendarMonths } from '@sistemazero/core/time'
import { InvalidPurchasedAccessPolicyError } from './entitlement.errors'

/**
 * Só para o curso principal de uma compra avulsa paga. A vigência começa na liberação
 * ou no início diferido da recompra. Um prazo menor prevalece e um prazo vitalício
 * (null) recebe o teto. Assinaturas, presentes e outros itens seguem políticas próprias.
 */
export function paidCourseExpiry(startsAt: Date, promised: Date | null): Date {
  const limit = addUtcCalendarMonths(startsAt, STANDALONE_COURSE_ACCESS.accessDurationValue)
  return promised && promised < limit ? promised : limit
}

/**
 * Fim de uma compra única por prazo fixo. Dias são blocos exatos de 24h em UTC;
 * meses seguem o calendário e limitam o dia ao último dia do mês de destino.
 */
export function computeFixedExpiry(
  grantedAt: Date,
  durationValue: number,
  durationUnit: 'days' | 'months',
): Date {
  let expiresAt: Date
  if (durationUnit === 'days') {
    expiresAt = new Date(grantedAt.getTime() + durationValue * 86_400_000)
  } else {
    expiresAt = addUtcCalendarMonths(grantedAt, durationValue)
  }
  if (Number.isNaN(expiresAt.getTime())) {
    throw new InvalidPurchasedAccessPolicyError('Prazo fixo excede o calendário suportado')
  }
  return expiresAt
}
