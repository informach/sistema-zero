import type { CourseView } from './types'

/** O que o banco do members guarda para "fora da Jornada": sem posição e com o papel neutro. */
export const OFF_JOURNEY = { careerSlot: null, journeyRole: 'reward' } as const

/**
 * A Jornada do Criador saiu (trilhas por faixa etária, 12/2026) e o formulário do curso não
 * escolhe mais posição nem papel nela. O members ainda guarda `careerSlot` e `journeyRole`, com a
 * régua "ausente preserva" no PATCH, e confere os dois em toda gravação: num curso antigo com
 * posição (ou curso extra), o valor preservado faria o servidor recusar a troca de nível,
 * modalidade, "Para quem" ou comunidade com um recado da Jornada, e o curso de entrada ainda
 * cairia na trava do Mural ao publicar.
 *
 * Por isso o curso que ainda carrega a Jornada sai dela ao salvar (`OFF_JOURNEY`). Curso novo e
 * curso que já está fora não mandam os campos: o servidor cria fora da Jornada e preserva o que já
 * é neutro.
 */
export function legacyJourneyExit(
  course: Pick<CourseView, 'careerSlot' | 'journeyRole'> | null | undefined,
): typeof OFF_JOURNEY | Record<string, never> {
  if (!course) return {}
  const carriesJourney =
    course.careerSlot != null || (course.journeyRole != null && course.journeyRole !== 'reward')
  return carriesJourney ? OFF_JOURNEY : {}
}
