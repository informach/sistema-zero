import { MOMENTOS_FAISCA } from './aulas-faisca'
import type { AulaFaiscaMomento } from './explorador/aulas-tipos'
import { RR1_AULAS } from './explorador/rr1-aulas'
import { RR2_AULAS } from './explorador/rr2-aulas'
import { RR3_AULAS } from './explorador/rr3-aulas'
import { RR4_AULAS } from './explorador/rr4-aulas'
import { Y1_AULAS } from './explorador/y1-aulas'
import { Y2_AULAS } from './explorador/y2-aulas'
import { Y3_AULAS } from './explorador/y3-aulas'

/**
 * As experiências "Faça você" das 68 aulas do curso de matemática do Realizador ("Matemática
 * olímpica para retomar e avançar", canvas de 19/12/2026): dois momentos por aula. Nas aulas 1 a 47
 * a seção vem antes do vídeo 7; nas aulas 48 a 68, depois do vídeo 2. Cada momento tem o passo do
 * Realizador: prever antes de fazer (a previsão não é corrigida, volta no fim para comparar) e,
 * depois do acerto, a situação nova (tocar, num caso do dia a dia adulto, o caminho que usa a mesma
 * matemática da aula e escolher entre três cartões a razão da escolha). 59 aulas reaproveitam o
 * brinquedo do Visionário, do Arquiteto ou do Inventor (`rr1…rr4`); 9 usam as mecânicas novas
 * (`aula_rea_*`, `y1…y3`).
 */
export const AULAS_REALIZADOR: Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
> = {
  ...RR1_AULAS,
  ...RR2_AULAS,
  ...RR3_AULAS,
  ...RR4_AULAS,
  ...Y1_AULAS,
  ...Y2_AULAS,
  ...Y3_AULAS,
}

/** As chaves e os títulos dos dois momentos: os mesmos da Faísca. */
export const MOMENTOS_REALIZADOR = MOMENTOS_FAISCA
